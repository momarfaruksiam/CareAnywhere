import { MdInsertDriveFile } from 'react-icons/md'
import Link from './Link'

export default function File({ data }) {
    if (typeof data?.name !== 'string' || typeof data.src !== 'string' || !data.src.startsWith('data:')) {
        return <Link data={data} />
    }

    return (
        <div className='flex items-center gap-2 rounded-lg border border-border bg-card p-2'>
            <MdInsertDriveFile aria-hidden='true' className='shrink-0 text-xl text-subtext' />
            <span className='min-w-0 wrap-anywhere text-sm'>{data.name}</span>
        </div>
    )
}
