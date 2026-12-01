import Card from './Card'

export default function Statistics({ data }) {
    return <Card data={data?.items ?? data} />
}
