import { useRef } from 'react'
import { MdAttachFile } from 'react-icons/md'

export default function FileUpload({
    onSelect,
    disabled
}) {

    const fileRef = useRef(null)

    return (
        <>

            <input
                ref={fileRef}
                type='file'
                accept='.jpg,.jpeg,.png,.webp,.pdf,.docx,.xlsx,.pptx,.txt,.md,.csv,.tsv,.json'
                multiple
                hidden
                disabled={disabled}
                onChange={e => {

                    onSelect(Array.from(e.target.files))

                    e.target.value = ''

                }}
            />

            <button
                type='button'
                disabled={disabled}
                onClick={() => fileRef.current?.click()}
                title='Attach files'
                aria-label='Attach files'
                className='hover:bg-subtext/20 p-2 rounded flex items-center gap-1 cursor-pointer disabled:opacity-40'
            >

                <MdAttachFile className='text-xl' />

                <span className='hidden sm:inline'>
                    Attach
                </span>

            </button>

        </>
    )
}
