import type { CompostObservation } from '../types'

export function getCompostGuidance(
  observation: Pick<CompostObservation, 'moisture' | 'odour' | 'temperatureC'> & { slowDecomposition?: boolean },
) {
  const guidance: string[] = []
  if (observation.odour === 'rotten') {
    guidance.push('A rotten smell can occur when a pile is too wet or lacks oxygen. Check moisture and consider gently turning the material for airflow.')
  }
  if (observation.moisture === 'dry') {
    guidance.push('The material is recorded as dry. Add water gradually while mixing; aim for evenly damp material rather than waterlogged.')
  }
  if (observation.moisture === 'wet') {
    guidance.push('The material is recorded as wet. Add dry, carbon-rich material such as dry leaves or shredded cardboard and improve airflow.')
  }
  if (observation.temperatureC !== undefined && observation.temperatureC < 20) {
    guidance.push('A cool reading may be normal for a small, new, or cool-weather pile. Review pile size, moisture, aeration, and green/brown balance over time.')
  }
  if (observation.slowDecomposition) {
    guidance.push('If decomposition seems slow, review moisture, aeration, temperature, and the balance of green and brown feedstocks. Change one condition at a time and keep notes.')
  }
  if (guidance.length === 0) {
    guidance.push('No specific flag from these notes. Continue recording changes in moisture, odour, temperature, and feedstock mix.')
  }
  return guidance
}
