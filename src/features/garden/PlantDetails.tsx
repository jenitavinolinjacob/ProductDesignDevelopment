import { useEffect, useState } from 'react'
import { ArrowLeft, CalendarDays, Droplets, Pencil, Plus, Sprout } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { PageHeader } from '../../components/common/PageHeader'
import { ErrorMessage } from '../../components/common/ErrorMessage'
import { EmptyState } from '../../components/common/EmptyState'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { useAuth } from '../../hooks/useAuth'
import { addPlantObservation, deletePlant, getPlantObservations, getPlants, updatePlant } from './plantService'
import { PlantForm, type PlantFormValues } from './PlantForm'
import type { PlantObservation, PlantRecord } from '../../types'
import { formatDate, getErrorMessage } from '../../utils/formatters'
import { storage } from '../../lib/firebase'
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'

export function PlantDetails() {
  const { plantId = '' } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [plant, setPlant] = useState<PlantRecord>()
  const [observations, setObservations] = useState<PlantObservation[]>([])
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    Promise.all([getPlants(user.uid), getPlantObservations(user.uid)]).then(([plants, records]) => {
      setPlant(plants.find((item) => item.id === plantId))
      setObservations(records.filter((record) => record.plantId === plantId))
    }).catch((caught: unknown) => setError(getErrorMessage(caught, 'Unable to load plant details.')))
      .finally(() => setLoading(false))
  }, [plantId, user])

  async function save(values: PlantFormValues, photo?: File) {
    if (!user || !plant) return
    try {
      await updatePlant(plant.id, user.uid, values)
      let photoUrl = plant.photoUrl
      if (photo && storage) {
        const safeName = photo.name.replace(/[^\w.-]/g, '_')
        const photoRef = ref(storage, `users/${user.uid}/plants/${plant.id}/${Date.now()}-${safeName}`)
        await uploadBytes(photoRef, photo)
        photoUrl = await getDownloadURL(photoRef)
        await updatePlant(plant.id, user.uid, { photoUrl })
      }
      setPlant({ ...plant, ...values, photoUrl })
      setEditing(false)
    } catch (caught) {
      setError(getErrorMessage(caught, 'Unable to update plant.'))
    }
  }

  async function remove() {
    if (!user || !plant || !window.confirm(`Remove ${plant.name} from your garden?`)) return
    try {
      await deletePlant(plant.id, user.uid)
      navigate('/garden')
    } catch (caught) {
      setError(getErrorMessage(caught, 'Unable to remove plant.'))
    }
  }

  async function addObservation() {
    if (!user || !plant) return
    const symptoms = window.prompt('What visible symptoms or changes did you notice?')
    if (symptoms === null) return
    const leafColour = window.prompt('What colour are the leaves?', 'Green')
    if (leafColour === null) return
    try {
      const id = await addPlantObservation(user.uid, {
        plantId: plant.id,
        observedAt: new Date().toISOString().slice(0, 10),
        symptoms,
        leafColour,
      })
      setObservations((items) => [...items, { id, userId: user.uid, plantId: plant.id, observedAt: new Date().toISOString().slice(0, 10), symptoms, leafColour, createdAt: new Date().toISOString() }])
    } catch (caught) {
      setError(getErrorMessage(caught, 'Unable to add observation.'))
    }
  }

  if (error) return <ErrorMessage message={error} />
  if (loading) return <LoadingSpinner label="Loading plant details…" />
  if (!plant) return <div className="empty-page"><Link to="/garden" className="back-link"><ArrowLeft size={16} /> Back to garden</Link><p>Plant not found in your garden.</p></div>
  return (
    <>
      <Link to="/garden" className="back-link"><ArrowLeft size={16} /> My garden</Link>
      <PageHeader eyebrow={plant.species} title={plant.name} description={`${plant.location || 'Garden'} · planted ${formatDate(plant.plantedAt)}`} action={<button className="button button-secondary" onClick={() => setEditing(!editing)}><Pencil size={16} /> Edit plant</button>} />
      {editing && <PlantForm initialValues={plant} onSave={save} onCancel={() => setEditing(false)} />}
      <div className="detail-grid">
        <section className="surface-card">
          {plant.photoUrl && <img className="plant-detail-photo" src={plant.photoUrl} alt={plant.name} />}
          <div className="section-title"><h2>Growing notes</h2><span className="pill"><Sprout size={13} /> {plant.health || 'healthy'}</span></div>
          <div className="detail-line"><CalendarDays size={17} /><div><small>Planted</small><span>{formatDate(plant.plantedAt)}</span></div></div>
          <div className="detail-line"><Droplets size={17} /><div><small>Watering routine</small><span>{plant.wateringFrequency || 'Not recorded'}</span></div></div>
          <p className="notes-text">{plant.growingConditions || 'Add light, soil, and other growing condition notes when you edit this plant.'}</p>
          <button className="button button-danger-quiet" onClick={remove}>Remove plant</button>
        </section>
        <section className="surface-card">
          <div className="section-title"><h2>Observation history</h2><button className="button button-secondary button-small" onClick={addObservation}><Plus size={15} /> Add note</button></div>
          {observations.length === 0 ? <EmptyState icon={<Sprout size={22} />} title="No observations yet" message="Record a leaf colour or visible change to start a timeline." /> : (
            <div className="timeline">
              {observations.map((observation) => <article className="timeline-item" key={observation.id}><span className="timeline-dot" /><small>{formatDate(observation.observedAt)}</small><b>Leaf colour: {observation.leafColour}</b><p>{observation.symptoms || 'No visible symptoms recorded.'}</p>{observation.heightCm && <span>{observation.heightCm} cm</span>}</article>)}
            </div>
          )}
        </section>
      </div>
    </>
  )
}
