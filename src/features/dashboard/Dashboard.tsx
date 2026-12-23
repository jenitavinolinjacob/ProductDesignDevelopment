import { useEffect, useState } from 'react'
import { ArrowRight, Droplets, Leaf, Plus, Recycle, Sprout, Thermometer } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../../components/common/PageHeader'
import { ErrorMessage } from '../../components/common/ErrorMessage'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { PlantGrowthChart } from '../../components/charts/PlantGrowthChart'
import { TemperatureChart } from '../../components/charts/TemperatureChart'
import { useAuth } from '../../hooks/useAuth'
import type { CompostBatch, CompostObservation, FeedstockEntry, PlantObservation, PlantRecord } from '../../types'
import { formatDate, getErrorMessage, shortDate } from '../../utils/formatters'
import { getCompostBatches, getCompostObservations, getFeedstock } from '../compost/compostService'
import { getPlantObservations, getPlants } from '../garden/plantService'

export function Dashboard() {
  const { user } = useAuth()
  const [plants, setPlants] = useState<PlantRecord[]>([])
  const [batches, setBatches] = useState<CompostBatch[]>([])
  const [plantNotes, setPlantNotes] = useState<PlantObservation[]>([])
  const [compostNotes, setCompostNotes] = useState<CompostObservation[]>([])
  const [feedstock, setFeedstock] = useState<FeedstockEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    Promise.all([
      getPlants(user.uid), getCompostBatches(user.uid), getPlantObservations(user.uid),
      getCompostObservations(user.uid), getFeedstock(user.uid),
    ]).then(([plantRecords, batchRecords, observations, compostObservations, entries]) => {
      setPlants(plantRecords)
      setBatches(batchRecords)
      setPlantNotes(observations)
      setCompostNotes(compostObservations)
      setFeedstock(entries)
    }).catch((caught: unknown) => setError(getErrorMessage(caught, 'Unable to load your dashboard.')))
      .finally(() => setLoading(false))
  }, [user])

  const activeBatches = batches.filter((batch) => batch.status !== 'finished')
  const recentObservations = [...plantNotes.map((record) => ({ id: record.id, date: record.observedAt, title: plants.find((plant) => plant.id === record.plantId)?.name || 'Plant note', detail: `${record.leafColour} · ${record.symptoms}`, type: 'plant' })), ...compostNotes.map((record) => ({ id: record.id, date: record.observedAt, title: 'Compost check-in', detail: `${record.moisture} · ${record.odour} odour`, type: 'compost' }))].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)
  const temperatureData = [...compostNotes]
    .filter((note) => note.temperatureC !== undefined)
    .sort((a, b) => a.observedAt.localeCompare(b.observedAt))
    .map((note) => ({ date: shortDate(note.observedAt), temperature: note.temperatureC ?? 0 }))
  const growthData = [...plantNotes]
    .filter((note) => note.heightCm !== undefined)
    .sort((a, b) => a.observedAt.localeCompare(b.observedAt))
    .map((note) => ({ date: shortDate(note.observedAt), height: note.heightCm ?? 0 }))

  return (
    <>
      <PageHeader eyebrow="YOUR LIVING SYSTEM" title={`Good day${user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}`} description="A little snapshot of the life growing in your care." />
      {error && <ErrorMessage message={error} />}
      {loading ? <LoadingSpinner label="Gathering your garden data…" /> : <>
        <div className="stat-grid">
          <article className="stat-card"><span className="stat-icon green"><Sprout size={19} /></span><span className="stat-label">Plants in your garden</span><strong>{plants.length}</strong><Link to="/garden">View garden <ArrowRight size={14} /></Link></article>
          <article className="stat-card"><span className="stat-icon earth"><Recycle size={19} /></span><span className="stat-label">Active compost batches</span><strong>{activeBatches.length}</strong><Link to="/compost">View compost <ArrowRight size={14} /></Link></article>
          <article className="stat-card"><span className="stat-icon pale"><ActivityIcon /></span><span className="stat-label">Plant observations</span><strong>{plantNotes.length}</strong><Link to="/plant-health">View notes <ArrowRight size={14} /></Link></article>
          <article className="stat-card"><span className="stat-icon yellow"><Leaf size={19} /></span><span className="stat-label">Waste entries</span><strong>{feedstock.length}</strong><Link to="/compost">Log materials <ArrowRight size={14} /></Link></article>
        </div>
        <div className="dashboard-grid">
          <section className="surface-card dashboard-chart"><div className="section-title"><div><p className="eyebrow">RECENT READINGS</p><h2>Compost temperature</h2></div><Thermometer size={18} /></div><TemperatureChart data={temperatureData} /></section>
          <section className="surface-card dashboard-chart"><div className="section-title"><div><p className="eyebrow">GROWTH NOTES</p><h2>Plant growth overview</h2></div><Sprout size={18} /></div><PlantGrowthChart data={growthData} /></section>
          <section className="surface-card dashboard-progress"><div className="section-title"><div><p className="eyebrow">COMPOST IN MOTION</p><h2>Batch progress</h2></div><Link to="/compost" className="text-link">All batches <ArrowRight size={14} /></Link></div>
            {activeBatches.length === 0 ? <p className="muted">Start a compost batch to follow its progress.</p> : activeBatches.slice(0, 3).map((batch) => <div className="progress-item" key={batch.id}><div className="progress-label"><span>{batch.name}</span><span>{batch.status}</span></div><div className="progress-track"><span style={{ width: `${Math.min(90, Math.max(12, (Date.now() - new Date(batch.startedAt).getTime()) / (1000 * 60 * 60 * 24 * 42) * 100))}%` }} /></div><small>Started {formatDate(batch.startedAt)}</small></div>)}
          </section>
          <section className="surface-card dashboard-observations"><div className="section-title"><div><p className="eyebrow">FIELD JOURNAL</p><h2>Recent observations</h2></div><Link to="/plant-health" className="text-link">View all <ArrowRight size={14} /></Link></div>
            {recentObservations.length === 0 ? <p className="muted">Your recent field notes will appear here.</p> : <div className="record-list">{recentObservations.map((item) => <article className="record-row" key={item.id}><span className={`category-icon ${item.type === 'plant' ? 'green' : 'brown'}`}>{item.type === 'plant' ? <Sprout size={15} /> : <Recycle size={15} />}</span><div><b>{item.title}</b><small>{formatDate(item.date)}</small><p>{item.detail}</p></div></article>)}</div>}
          </section>
          <section className="surface-card dashboard-waste"><div className="section-title"><div><p className="eyebrow">MATERIALS RETURNING TO SOIL</p><h2>Recent waste entries</h2></div><Link to="/compost" className="text-link">View batches <ArrowRight size={14} /></Link></div>
            {feedstock.length === 0 ? <p className="muted">Ingredients added to compost batches will show up here.</p> : <div className="record-list">{[...feedstock].sort((a, b) => b.loggedAt.localeCompare(a.loggedAt)).slice(0, 4).map((entry) => <article className="record-row" key={entry.id}><span className={`category-icon ${entry.category === 'green' ? 'green' : 'brown'}`}>{entry.category === 'green' ? 'G' : 'B'}</span><div><b>{entry.material}</b><small>{entry.category} material · {formatDate(entry.loggedAt)}</small></div><strong>{entry.quantity} {entry.unit}</strong></article>)}</div>}
          </section>
        </div>
        <section className="quick-actions"><div><p className="eyebrow">KEEP THE MOMENTUM</p><h2>What would you like to do?</h2></div><div className="quick-action-links"><Link to="/garden" className="button button-secondary"><Plus size={16} /> Add a plant</Link><Link to="/compost" className="button button-secondary"><Droplets size={16} /> Start composting</Link><Link to="/plant-health" className="button button-secondary"><Leaf size={16} /> Record an observation</Link></div></section>
      </>}
    </>
  )
}

function ActivityIcon() {
  return <Leaf size={19} />
}
