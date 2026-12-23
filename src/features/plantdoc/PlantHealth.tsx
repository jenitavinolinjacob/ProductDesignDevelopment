import { useEffect, useState } from 'react'
import { Activity, Camera, Leaf } from 'lucide-react'
import { PageHeader } from '../../components/common/PageHeader'
import { EmptyState } from '../../components/common/EmptyState'
import { ErrorMessage } from '../../components/common/ErrorMessage'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { useAuth } from '../../hooks/useAuth'
import { addPlantObservation, getPlantObservations, getPlants, updatePlantObservation } from '../garden/plantService'
import { PlantObservationForm } from './PlantObservationForm'
import type { PlantObservation, PlantRecord } from '../../types'
import { formatDate, getErrorMessage } from '../../utils/formatters'
import { storage } from '../../lib/firebase'
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'

export function PlantHealth() {
  const { user } = useAuth()
  const [plants, setPlants] = useState<PlantRecord[]>([])
  const [observations, setObservations] = useState<PlantObservation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function refresh() {
    if (!user) return
    setLoading(true)
    try {
      const [plantRecords, observationRecords] = await Promise.all([getPlants(user.uid), getPlantObservations(user.uid)])
      setPlants(plantRecords)
      setObservations(observationRecords.sort((a, b) => b.observedAt.localeCompare(a.observedAt)))
      setError('')
    } catch (caught) {
      setError(getErrorMessage(caught, 'Unable to load observations.'))
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { void refresh() }, [user])

  async function save(values: {
    plantId: string
    observedAt: string
    leafColour: string
    symptoms: string
    heightCm?: number | ''
    notes?: string
  }, photo?: File) {
    if (!user) return
    try {
      const id = await addPlantObservation(user.uid, {
        ...values,
        heightCm: values.heightCm === '' ? undefined : values.heightCm,
        photoUrl: undefined,
      })
      if (photo && storage) {
        const safeName = photo.name.replace(/[^\w.-]/g, '_')
        const photoRef = ref(storage, `users/${user.uid}/observations/${id}/${Date.now()}-${safeName}`)
        await uploadBytes(photoRef, photo)
        const photoUrl = await getDownloadURL(photoRef)
        await updatePlantObservation(id, user.uid, { photoUrl })
      }
      await refresh()
    } catch (caught) {
      setError(getErrorMessage(caught, 'Unable to save observation.'))
    }
  }

  return (
    <>
      <PageHeader eyebrow="PLANTDOC · FIELD NOTES" title="Plant observations" description="Capture what you see over time: leaf colour, symptoms, height, and growing conditions." />
      {error && <ErrorMessage message={error} />}
      {loading ? <LoadingSpinner label="Loading observations…" /> : plants.length === 0 ? (
        <EmptyState icon={<Leaf size={24} />} title="Add a plant before observing" message="Create a plant record in My garden, then you can attach observations to its history." />
      ) : <PlantObservationForm plants={plants.map(({ id, name }) => ({ id, name }))} onSave={save} />}
      <section className="surface-card observation-history">
        <div className="section-title"><h2>Recent observations</h2><span className="pill"><Activity size={13} /> {observations.length} recorded</span></div>
        {loading ? <LoadingSpinner /> : observations.length === 0 ? <EmptyState icon={<Camera size={22} />} title="Your timeline is waiting" message="Saved plant observations will appear here." /> : (
          <div className="record-list">
            {observations.map((observation) => <article className="record-row observation-row" key={observation.id}>
              {observation.photoUrl ? <img className="observation-thumb" src={observation.photoUrl} alt="Plant observation" /> : <span className="category-icon green"><Leaf size={15} /></span>}
              <div><b>{plants.find((plant) => plant.id === observation.plantId)?.name || 'Plant'}</b><small>{formatDate(observation.observedAt)} · leaf colour: {observation.leafColour}</small><p>{observation.symptoms}</p></div>
              {observation.heightCm && <strong>{observation.heightCm} cm</strong>}
            </article>)}
          </div>
        )}
      </section>
    </>
  )
}
