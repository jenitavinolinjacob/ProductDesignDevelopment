import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Leaf, Plus, Sprout } from 'lucide-react'
import { PageHeader } from '../../components/common/PageHeader'
import { EmptyState } from '../../components/common/EmptyState'
import { ErrorMessage } from '../../components/common/ErrorMessage'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { useAuth } from '../../hooks/useAuth'
import { getPlants, createPlant, updatePlant } from './plantService'
import { PlantForm, type PlantFormValues } from './PlantForm'
import type { PlantRecord } from '../../types'
import { formatDate, getErrorMessage } from '../../utils/formatters'
import { storage } from '../../lib/firebase'
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage'

export function Garden() {
  const { user } = useAuth()
  const [plants, setPlants] = useState<PlantRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)

  async function refresh() {
    if (!user) return
    setLoading(true)
    try {
      setPlants(await getPlants(user.uid))
      setError('')
    } catch (caught) {
      setError(getErrorMessage(caught, 'Unable to load garden plants.'))
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { void refresh() }, [user])

  async function save(values: PlantFormValues, photo?: File) {
    if (!user) return
    const plantStorage = storage
    if (photo && !plantStorage) {
      setError('Firebase Storage is unavailable. Check the Firebase Storage configuration before uploading a photo.')
      return
    }
    if (photo && photo.size >= 5 * 1024 * 1024) {
      setError('Choose a plant photo smaller than 5 MB. Firebase Storage rejects files at or above that limit.')
      return
    }
    if (photo && !photo.type.startsWith('image/')) {
      setError('Choose a valid image file for the plant photo.')
      return
    }

    let plantId: string | undefined
    try {
      plantId = await createPlant(user.uid, { ...values, health: 'healthy' })
      let photoUrl: string | undefined
      if (photo && plantStorage) {
        const safeName = photo.name.replace(/[^\w.-]/g, '_')
        const photoRef = ref(plantStorage, `users/${user.uid}/plants/${plantId}/${Date.now()}-${safeName}`)
        await uploadBytes(photoRef, photo, { contentType: photo.type })
        photoUrl = await getDownloadURL(photoRef)
        await updatePlant(plantId, user.uid, { photoUrl })
      }

      const savedAt = new Date().toISOString()
      const savedPlant: PlantRecord = {
        ...values,
        id: plantId,
        userId: user.uid,
        health: 'healthy',
        photoUrl,
        createdAt: savedAt,
        updatedAt: savedAt,
      }
      setPlants((items) => [savedPlant, ...items.filter((plant) => plant.id !== plantId)])
      setShowForm(false)
      setError('')
    } catch (caught) {
      const message = getErrorMessage(caught, 'Unable to save this plant.')
      if (photo && plantId) {
        setShowForm(false)
        await refresh()
        setError(`Plant saved, but its photo was not saved: ${message} Check that Firebase Storage is enabled and its rules are deployed.`)
        return
      }
      setError(message)
    }
  }

  return (
    <>
      <PageHeader eyebrow="YOUR GROWING SPACE" title="My garden" description="Keep an eye on the plants and small changes that make your garden yours." action={<button className="button button-primary" onClick={() => setShowForm(true)}><Plus size={17} /> Add a plant</button>} />
      {error && <ErrorMessage message={error} />}
      {showForm && <PlantForm onSave={save} onCancel={() => setShowForm(false)} />}
      {loading ? <LoadingSpinner label="Loading your garden…" /> : plants.length === 0 ? (
        <EmptyState icon={<Sprout size={24} />} title="Your garden starts here" message="Add your first plant to begin tracking planting dates, growing conditions, and observations." action={<button className="button button-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Add a plant</button>} />
      ) : (
        <div className="plant-grid">
          {plants.map((plant) => (
            <Link to={`/garden/${plant.id}`} className="plant-card" key={plant.id}>
              <div className="plant-image">{plant.photoUrl ? <img src={plant.photoUrl} alt={plant.name} /> : <Leaf size={27} />}</div>
              <div className="plant-card-body">
                <div className="card-title-row"><h2>{plant.name}</h2><span className={`health-dot ${plant.health ?? 'healthy'}`} /></div>
                <p className="plant-species">{plant.species}</p>
                <div className="plant-meta"><span><Sprout size={14} /> Planted {formatDate(plant.plantedAt)}</span><span>{plant.location || 'Garden'}</span></div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  )
}
