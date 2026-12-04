export type ArchiveTrack = {
  identifier: string
  title: string
  creator: string
  duration: number
  streamUrl: string
  detailUrl: string
  licenseUrl: string
  licenseName: string
}

type SearchRecord = { identifier: string; title?: string; creator?: string | string[] }
type ArchiveMetadata = {
  metadata?: { title?: string; creator?: string | string[]; licenseurl?: string; rights?: string; year?: string }
  files?: Array<{ name: string; format?: string; size?: string; length?: string; source?: string }>
}

const SEARCH_ENDPOINT = 'https://archive.org/advancedsearch.php'
const SEARCH_COLLECTION = 'collection:netlabels AND mediatype:audio'

function creatorLabel(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value.filter(Boolean).slice(0, 2).join(', ')
  return value || 'Unknown artist'
}

function allowedLicense(value: string) {
  const lower = value.toLowerCase()
  return lower.includes('creativecommons.org/licenses/') || lower.includes('creativecommons.org/publicdomain/') || lower.includes('public domain')
}

function licenseLabel(value: string) {
  const lower = value.toLowerCase()
  if (lower.includes('publicdomain/zero') || lower.includes('creativecommons.org/publicdomain/zero')) return 'CC0'
  if (lower.includes('publicdomain/mark')) return 'Public Domain'
  const match = lower.match(/licenses\/([a-z-]+)\/(\d(?:\.\d)?)/)
  if (match) return `CC ${match[1].toUpperCase()} ${match[2]}`
  return 'Open license'
}

function playableFile(files: ArchiveMetadata['files'] = []) {
  const candidates = files.filter((file) => /\.(mp3|ogg|opus|flac)$/i.test(file.name))
  candidates.sort((a, b) => {
    const ext = (name: string) => /\.mp3$/i.test(name) ? 0 : /\.ogg$/i.test(name) ? 1 : /\.opus$/i.test(name) ? 2 : 3
    const notSample = (name: string) => /sample|preview|thumb/i.test(name) ? 1 : 0
    return notSample(a.name) - notSample(b.name) || ext(a.name) - ext(b.name) || Number(b.size || 0) - Number(a.size || 0)
  })
  return candidates[0]
}

function archiveFileUrl(identifier: string, fileName: string) {
  const path = fileName.split('/').map((part) => encodeURIComponent(part)).join('/')
  return `https://archive.org/download/${encodeURIComponent(identifier)}/${path}`
}

async function hydrateRecord(record: SearchRecord): Promise<ArchiveTrack | null> {
  const response = await fetch(`https://archive.org/metadata/${encodeURIComponent(record.identifier)}`)
  if (!response.ok) return null
  const data = await response.json() as ArchiveMetadata
  const metadata = data.metadata ?? {}
  const licenseUrl = metadata.licenseurl || metadata.rights || ''
  if (!licenseUrl || !allowedLicense(licenseUrl)) return null
  const file = playableFile(data.files)
  if (!file) return null
  const duration = Number(file.length || 0)
  return {
    identifier: record.identifier,
    title: metadata.title || record.title || record.identifier,
    creator: creatorLabel(metadata.creator || record.creator),
    duration,
    streamUrl: archiveFileUrl(record.identifier, file.name),
    detailUrl: `https://archive.org/details/${encodeURIComponent(record.identifier)}`,
    licenseUrl,
    licenseName: licenseLabel(licenseUrl),
  }
}

export async function searchArchiveTracks(query: string, signal?: AbortSignal): Promise<ArchiveTrack[]> {
  const cleanQuery = query.trim().replace(/[\\":()[\]{}]/g, ' ').replace(/\s+/g, ' ').slice(0, 80)
  const q = cleanQuery
    ? `${SEARCH_COLLECTION} AND (title:"${cleanQuery}" OR creator:"${cleanQuery}" OR subject:"${cleanQuery}")`
    : SEARCH_COLLECTION
  const url = new URL(SEARCH_ENDPOINT)
  url.searchParams.set('q', q)
  url.searchParams.append('fl[]', 'identifier')
  url.searchParams.append('fl[]', 'title')
  url.searchParams.append('fl[]', 'creator')
  url.searchParams.set('sort[]', 'downloads desc')
  url.searchParams.set('rows', '20')
  url.searchParams.set('page', '1')
  url.searchParams.set('output', 'json')
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`Open music search failed (${response.status}).`)
  const payload = await response.json() as { response?: { docs?: SearchRecord[] } }
  const records = payload.response?.docs ?? []
  const hydrated = await Promise.allSettled(records.map((record) => hydrateRecord(record)))
  return hydrated.flatMap((result) => result.status === 'fulfilled' && result.value ? [result.value] : []).slice(0, 8)
}
