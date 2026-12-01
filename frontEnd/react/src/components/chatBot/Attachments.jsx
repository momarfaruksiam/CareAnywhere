import { IoClose } from 'react-icons/io5'

export default function Attachments({
    attachments,
    removeAttachment
}) {

    if (!attachments.length) return null

    return (
        <div className='flex gap-3 overflow-x-auto p-2'>

            {attachments.map(attachment => (

                <div
                    key={attachment.id}
                    className='relative shrink-0'
                >

                    <img
                        src={attachment.preview}
                        alt={attachment.file.name}
                        className='size-24 md:size-28 object-cover rounded-lg border border-border'
                    />

                    <button
                        type='button'
                        onClick={() => removeAttachment(attachment.id)}
                        aria-label='Remove attachment'
                        className='absolute top-1 right-1 bg-black/70 text-white rounded-full p-1 cursor-pointer'
                    >
                        <IoClose />
                    </button>

                    <p className='text-xs text-subtext truncate w-24 mt-1'>
                        {attachment.file.name}
                    </p>

                </div>

            ))}

        </div>
    )
}