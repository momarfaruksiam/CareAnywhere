const { readFile, readdir, stat } = require('node:fs/promises')
const { dirname, join } = require('node:path')

const booksFolder = join(__dirname, 'books')
const whoGuidelineUrl = 'https://iris.who.int/server/api/core/bitstreams/f062769d-f075-4a00-87af-0a2106e0bd04/content'

function getPassages(items, page) {
    const text = items.map(item => {
        if (!('str' in item)) return ''
        return item.hasEOL ? item.str + '\n' : item.str
    }).join('')
    const words = text.split(/\r\n?|\n/).flatMap((line, index) =>
        (line.match(/\S+/g) ?? []).map(text => ({ text, line: index + 1 }))
    )
    const passages = []

    // Keep an overlap so sentences near a chunk boundary can still be retrieved.
    for (let start = 0; start < words.length; start += 150) {
        const chunk = words.slice(start, start + 190)
        if (chunk.length < 20) break

        let excerpt = chunk[0].text
        for (let index = 1; index < chunk.length; index++) {
            const word = chunk[index]
            const separator = chunk[index - 1].line === word.line ? ' ' : '\n'
            excerpt += separator + word.text
        }
        passages.push({
            page,
            startLine: chunk[0].line,
            endLine: chunk.at(-1).line,
            text: excerpt.replace(/(?<=\w)-\n(?=[a-z])/g, '').replace(/\s+/g, ' ')
        })
        if (start + 190 >= words.length) break
    }
    return passages
}

async function extractPassages(data) {
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
    const pdfjsFolder = dirname(require.resolve('pdfjs-dist/package.json'))
    const standardFontDataUrl = join(pdfjsFolder, 'standard_fonts').replaceAll('\\', '/') + '/'
    const task = getDocument({ data, standardFontDataUrl })

    try {
        const book = await task.promise
        const passages = []
        for (let pageNumber = 1; pageNumber <= book.numPages; pageNumber++) {
            const page = await book.getPage(pageNumber)
            const { items } = await page.getTextContent()
            passages.push(...getPassages(items, pageNumber))
            page.cleanup()
        }
        if (!passages.length) throw new Error('PDF has no extractable text.')

        return passages
    } finally {
        await task.destroy()
    }
}

const stopWords = new Set([
    'about', 'also', 'and', 'are', 'book', 'can', 'could', 'does', 'find', 'for',
    'from', 'had', 'has', 'have', 'help', 'here', 'how', 'its', 'know', 'like',
    'medical', 'more', 'need', 'please', 'problem', 'should', 'show', 'tell',
    'than', 'that', 'the', 'their', 'then', 'there', 'these', 'they', 'this',
    'those', 'use', 'want', 'was', 'were', 'what', 'when', 'where', 'which',
    'who', 'why', 'will', 'with', 'would', 'you', 'your'
])

const localBooks = new Map()
let localIndex
let refreshPromise

function terms(text) {
    const words = text.toLowerCase().match(/[a-z0-9]{3,}/g) || []
    return words
        .map(word => word.length > 4 && /[^s]s$/.test(word) ? word.slice(0, -1) : word)
        .filter(word => !stopWords.has(word))
}

function buildIndex(passages) {
    const postings = new Map()
    let totalLength = 0

    for (const passage of passages) {
        const words = terms(passage.text)
        passage.length = words.length
        totalLength += words.length

        const counts = new Map()
        for (const word of words) counts.set(word, (counts.get(word) || 0) + 1)
        for (const [word, count] of counts) {
            if (!postings.has(word)) postings.set(word, [])
            postings.get(word).push({ passage, count })
        }
    }

    return { postings, size: passages.length, averageLength: totalLength / passages.length }
}

function searchIndex(book, queryTerms) {
    const scores = new Map()
    for (const word of queryTerms) {
        const matches = book.postings.get(word)
        if (!matches || matches.length > book.size / 3) continue

        // Rare terms count more. Normalize for passage length and repeated words.
        const weight = Math.log(1 + (book.size - matches.length + 0.5) / (matches.length + 0.5))
        for (const { passage, count } of matches) {
            const lengthWeight = 0.3 + 0.9 * passage.length / book.averageLength
            const score = weight * (count * 2.2) / (count + lengthWeight)
            scores.set(passage, (scores.get(passage) || 0) + score)
        }
    }

    const ranked = [...scores].filter(([, score]) => score >= 2).sort((a, b) => b[1] - a[1])
    const matches = []
    const pages = new Set()
    for (const [passage] of ranked) {
        const { sourceFile, page, startLine, endLine, text } = passage
        const pageKey = `${sourceFile ?? ''}:${page}`
        if (pages.has(pageKey)) continue
        pages.add(pageKey)
        const match = { page, startLine, endLine, text }
        if (sourceFile) match.sourceFile = sourceFile
        matches.push(match)
        if (matches.length === 3) break
    }

    return { available: true, passages: matches }
}

async function refreshLocalIndex() {
    const entries = await readdir(booksFolder, { withFileTypes: true })
    const filenames = entries.filter(entry => entry.isFile() && /\.pdf$/i.test(entry.name))
        .map(entry => entry.name).sort()
    let changed = false

    for (const name of localBooks.keys()) {
        if (!filenames.includes(name)) {
            localBooks.delete(name)
            changed = true
        }
    }

    for (const name of filenames) {
        const path = join(booksFolder, name)
        let version
        try {
            const { size, mtimeMs, ctimeMs } = await stat(path)
            version = `${size}:${mtimeMs}:${ctimeMs}`
            if (localBooks.get(name)?.version === version) continue

            const data = new Uint8Array(await readFile(path))
            const passages = await extractPassages(data)
            for (const passage of passages) passage.sourceFile = name
            localBooks.set(name, { version, passages })
        } catch (error) {
            console.warn(`Could not prepare ${name}:`, error.message)
            if (version) localBooks.set(name, { version, passages: [] })
            else localBooks.delete(name)
        }
        changed = true
    }

    if (changed) {
        const passages = filenames.flatMap(name => localBooks.get(name)?.passages ?? [])
        localIndex = passages.length ? buildIndex(passages) : null
    }
    return localIndex
}

async function searchMedicalBook(query) {
    const queryTerms = new Set(terms(query).slice(0, 40))
    if (!queryTerms.size) return { available: true, passages: [] }

    // Share one folder scan across concurrent requests and reuse unchanged PDFs.
    refreshPromise ??= refreshLocalIndex()
        .catch(error => {
            console.warn('Could not scan local reference PDFs:', error.message)
            return null
        })
        .finally(() => { refreshPromise = null })
    const book = await refreshPromise
    if (!book) return { available: false, passages: [] }
    return searchIndex(book, queryTerms)
}

async function searchWhoGuideline(query, signal) {
    const queryTerms = new Set(terms(query).slice(0, 40))
    if (!/\b(hypertension|high blood pressure|antihypertensive\w*)\b/i.test(query)) {
        return { requested: false, passages: [] }
    }

    try {
        // Only the fixed publication URL is sent to WHO. Search the PDF locally.
        const downloadSignal = AbortSignal.any([signal, AbortSignal.timeout(8000)])
        const response = await fetch(whoGuidelineUrl, { signal: downloadSignal, redirect: 'error' })
        if (response.status !== 200 || !response.headers.get('content-type')?.includes('application/pdf')) {
            await response.body?.cancel()
            throw new Error('WHO guideline PDF is unavailable.')
        }
        const chunks = []
        let size = 0
        for await (const chunk of response.body) {
            size += chunk.length
            if (size > 2 * 1024 * 1024) throw new Error('WHO guideline PDF exceeds the download limit.')
            chunks.push(chunk)
        }
        const data = new Uint8Array(Buffer.concat(chunks, size))
        const index = buildIndex(await extractPassages(data))
        return { requested: true, ...searchIndex(index, queryTerms) }
    } catch {
        return { requested: true, available: false, passages: [] }
    }
}

module.exports = searchMedicalBook
module.exports.searchWhoGuideline = searchWhoGuideline
module.exports.whoGuidelineUrl = whoGuidelineUrl
