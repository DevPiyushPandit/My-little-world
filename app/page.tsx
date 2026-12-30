import { GardenApp } from '@/components/garden-app'

function cleanRoomKey(raw: string | string[] | undefined) {
  const value = Array.isArray(raw) ? raw[0] : raw
  const cleaned = (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 40)
  return cleaned || 'somewhere-with-anvi'
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ room?: string | string[] }>
}) {
  const params = await searchParams
  return <GardenApp roomKey={cleanRoomKey(params.room)} />
}
