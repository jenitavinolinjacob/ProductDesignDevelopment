import type { RagReference, RagRequest, RagResponse } from '../types'

const endpoint = import.meta.env.VITE_BIOSENSE_API_URL?.trim()

export async function askBioSense(payload: RagRequest, idToken: string): Promise<RagResponse> {
  if (!endpoint) {
    throw new Error('BioSense API is not configured. Add VITE_BIOSENSE_API_URL after connecting your backend adapter.')
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error(`BioSense service returned ${response.status}. Please try again later.`)
  }

  const data: unknown = await response.json()
  if (typeof data !== 'object' || data === null || !('answer' in data) || typeof data.answer !== 'string') {
    throw new Error('BioSense service returned an invalid response.')
  }
  if ('references' in data && data.references !== undefined && !Array.isArray(data.references)) {
    throw new Error('BioSense service returned invalid references.')
  }
  const references = 'references' in data && Array.isArray(data.references)
    ? data.references.flatMap((reference): RagReference[] => {
      if (typeof reference !== 'object' || reference === null || !('title' in reference) || typeof reference.title !== 'string') {
        return []
      }
      const url = 'url' in reference && typeof reference.url === 'string' &&
        /^https?:\/\//i.test(reference.url) ? reference.url : undefined
      const source = 'source' in reference && typeof reference.source === 'string' ? reference.source : undefined
      return [{ title: reference.title, url, source }]
    })
    : undefined
  return { answer: data.answer, references }
}
