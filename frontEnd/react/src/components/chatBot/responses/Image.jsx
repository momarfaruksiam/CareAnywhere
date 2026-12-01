export default function Image({ data }) {

    const src = data?.src

    if (typeof src !== 'string') return null

    const validSource =
        src.startsWith('https://') ||
        /^data:image\/(jpeg|png|webp);base64,/.test(src)

    if (!validSource) return null

    return (
        <figure className='flex flex-col gap-2'>

            <img
                src={src}
                alt={data.alt || 'Image attachment'}
                className='max-w-full max-h-96 object-contain rounded-lg'
                loading='lazy'
                referrerPolicy='no-referrer'
            />

            {data.caption && (

                <figcaption className='text-xs text-subtext'>
                    {data.caption}
                </figcaption>

            )}

        </figure>
    )
}