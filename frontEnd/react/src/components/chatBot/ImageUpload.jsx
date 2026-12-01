import { useRef } from 'react'
import { CiImageOn } from 'react-icons/ci'

export default function ImageUpload({
    onSelect,
    disabled
}) {

    const fileRef = useRef(null)

    return (
        <>

            <input
                ref={fileRef}
                type='file'
                accept='image/jpeg,image/png,image/webp'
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
                title='Upload image'
                className='hover:bg-subtext/20 p-2 rounded flex items-center gap-1 cursor-pointer disabled:opacity-40'
            >

                <CiImageOn className='text-xl' />

                <span className='hidden sm:inline'>
                    Image
                </span>

            </button>

        </>
    )
}