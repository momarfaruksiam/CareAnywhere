import Card from './Card'

export default function Comparison({ data }) {
    return <Card data={data?.items ?? data} />
}
