export type AddressSuggestion = {
  line1: string
  postalCode: string
  city: string
  state: string
  country: string
}

// Photon is a free, no-key geocoder built for autocomplete, backed by
// OpenStreetMap data. Usage policy: https://photon.komoot.io/
// OSM data is ODbL-licensed and requires attribution (shown in the dropdown).
const PHOTON_ENDPOINT = 'https://photon.komoot.io/api/'

type PhotonProperties = {
  name?: string
  street?: string
  housenumber?: string
  postcode?: string
  city?: string
  town?: string
  village?: string
  district?: string
  county?: string
  state?: string
  countrycode?: string
}

type PhotonResponse = {
  features?: Array<{ properties?: PhotonProperties }>
}

function toSuggestion(props: PhotonProperties): AddressSuggestion | null {
  const street = props.street?.trim() ?? ''
  const houseNumber = props.housenumber?.trim() ?? ''
  // Prefer "<street> <number>"; fall back to the feature name (e.g. a POI).
  const line1 = [street, houseNumber].filter(Boolean).join(' ') || props.name?.trim() || ''
  if (!line1) return null

  return {
    line1,
    postalCode: props.postcode?.trim() ?? '',
    city: (
      props.city ||
      props.town ||
      props.village ||
      props.district ||
      props.county ||
      ''
    ).trim(),
    state: props.state?.trim() ?? '',
    country: (props.countrycode ?? '').toUpperCase(),
  }
}

/**
 * Look up address suggestions from the Photon geocoder.
 *
 * @param query   The free-text address fragment.
 * @param limit   Max number of suggestions to return.
 * @param signal  Optional AbortSignal to cancel a stale request.
 */
export async function searchAddresses(
  query: string,
  limit = 6,
  signal?: AbortSignal
): Promise<AddressSuggestion[]> {
  const q = query.trim()
  if (q.length < 3) return []

  const url = new URL(PHOTON_ENDPOINT)
  url.searchParams.set('q', q)
  url.searchParams.set('limit', String(limit))
  url.searchParams.set('lang', 'en')

  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`Address lookup failed: ${res.status}`)

  const data = (await res.json()) as PhotonResponse

  const seen = new Set<string>()
  const out: AddressSuggestion[] = []
  for (const feature of data.features ?? []) {
    const suggestion = feature.properties ? toSuggestion(feature.properties) : null
    if (!suggestion) continue
    // Photon can return the same address as both a "house" and a "street".
    const key = `${suggestion.line1}|${suggestion.postalCode}|${suggestion.city}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(suggestion)
  }
  return out
}
