import { IoClose } from 'react-icons/io5'
import { MdInsertDriveFile } from 'react-icons/md'

export default function Attachments({
    attachments,
    removeAttachment,
    disabled
}) {

    if (!attachments.length) return null

    return (
        <div className='flex gap-3 overflow-x-auto p-2'>

            {attachments.map(attachment => (

                <div
                    key={attachment.id}
                    className='relative shrink-0'
                >

                    {attachment.preview ? (
                        <img
                            src={attachment.preview}
                            alt={attachment.file.name}
                            className='size-24 md:size-28 object-cover rounded-lg border border-border'
                        />
                    ) : (
                        <div className='grid size-24 place-items-center rounded-lg border border-border bg-bg text-3xl text-subtext md:size-28'>
                            <MdInsertDriveFile aria-hidden='true' />
                        </div>
                    )}

                    <button
                        type='button'
                        onClick={() => removeAttachment(attachment.id)}
                        aria-label={`Remove ${attachment.file.name}`}
                        disabled={disabled}
                        className='absolute top-1 right-1 bg-black/70 text-white rounded-full p-1 cursor-pointer disabled:opacity-40'
                    >
                        <IoClose />
                    </button>

                    <p title={attachment.file.name} className='text-xs text-subtext truncate w-24 mt-1'>
                        {attachment.file.name}
                    </p>

                </div>

            ))}

        </div>
    )
}
