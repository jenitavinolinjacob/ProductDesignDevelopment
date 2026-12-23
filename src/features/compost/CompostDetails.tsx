import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Thermometer, Wind } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '../../components/common/PageHeader'
import { ErrorMessage } from '../../components/common/ErrorMessage'
import { EmptyState } from '../../components/common/EmptyState'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { TemperatureChart } from '../../components/charts/TemperatureChart'
import { useAuth } from '../../hooks/useAuth'
import type { CompostBatch, CompostObservation, FeedstockEntry } from '../../types'
import { formatDate, getErrorMessage, shortDate } from '../../utils/formatters'
import { addCompostObservation, addFeedstock, getCompostBatches, getCompostObservations, getFeedstock } from './compostService'
import { FeedstockLogger, type FeedstockFormValues } from './FeedstockLogger'

export function CompostDetails() {
  const { batchId = '' } = useParams()
  const { user } = useAuth()
  const [batch, setBatch] = useState<CompostBatch>()
  const [entries, setEntries] = useState<FeedstockEntry[]>([])
  const [observations, setObservations] = useState<CompostObservation[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function refresh(showLoading = true) {
    if (!user) return
    if (showLoading) setLoading(true)
    try {
      const [batches, allEntries, allObservations] = await Promise.all([
        getCompostBatches(user.uid), getFeedstock(user.uid), getCompostObservations(user.uid),
      ])
      setBatch(batches.find((item) => item.id === batchId))
      setEntries(allEntries.filter((entry) => entry.batchId === batchId))
      setObservations(allObservations.filter((item) => item.batchId === batchId))
    } catch (caught) {
      setError(getErrorMessage(caught, 'Unable to load batch details.'))
    } finally {
      if (showLoading) setLoading(false)
    }
  }
  useEffect(() => { void refresh() }, [batchId, user])

  async function logFeedstock(values: FeedstockFormValues): Promise<boolean> {
    if (!user) return false
    try {
      await addFeedstock(user.uid, { ...values, batchId, loggedAt: new Date().toISOString().slice(0, 10) })
      await refresh(false)
      return true
    } catch (caught) {
      setError(getErrorMessage(caught, 'Unable to log ingredient.'))
      return false
    }
  }

  async function recordCondition() {
    if (!user) return
    const moisture = window.prompt('Moisture: dry, balanced, or wet', 'balanced')
    if (moisture === null) return
    if (!['dry', 'balanced', 'wet'].includes(moisture)) {
      setError('Choose dry, balanced, or wet for moisture.')
      return
    }
    const odour = window.prompt('Odour: earthy, neutral, or rotten', 'earthy')
    if (odour === null) return
    if (!['earthy', 'neutral', 'rotten'].includes(odour)) {
      setError('Choose earthy, neutral, or rotten for odour.')
      return
    }
    const rawTemperature = window.prompt('Temperature °C (optional)', '')
    if (rawTemperature === null) return
    const temperatureC = rawTemperature.trim() ? Number(rawTemperature) : undefined
    if (temperatureC !== undefined && !Number.isFinite(temperatureC)) {
      setError('Temperature must be a number.')
      return
    }
    const turned = window.confirm('Did you turn or aerate the pile today?')
    try {
      await addCompostObservation(user.uid, {
        batchId,
        observedAt: new Date().toISOString().slice(0, 10),
        moisture: moisture as CompostObservation['moisture'],
        odour: odour as CompostObservation['odour'],
        temperatureC,
        turned,
      })
      await refresh(false)
    } catch (caught) {
      setError(getErrorMessage(caught, 'Unable to record compost observation.'))
    }
  }

  const chartData = useMemo(() => observations
    .filter((item) => item.temperatureC !== undefined)
    .sort((a, b) => a.observedAt.localeCompare(b.observedAt))
    .map((item) => ({ date: shortDate(item.observedAt), temperature: item.temperatureC ?? 0 })),
  [observations])

  if (loading) return <LoadingSpinner label="Loading compost batch…" />
  if (error) return <ErrorMessage message={error} />
  if (!batch) return <div className="empty-page"><Link to="/compost" className="back-link"><ArrowLeft size={16} /> Back to compost</Link><p>Compost batch not found.</p></div>
  return (
    <>
      <Link to="/compost" className="back-link"><ArrowLeft size={16} /> Compost</Link>
      <PageHeader eyebrow={`${batch.status.toUpperCase()} BATCH`} title={batch.name} description={`Started ${formatDate(batch.startedAt)}${batch.notes ? ` · ${batch.notes}` : ''}`} action={<button className="button button-secondary" onClick={recordCondition}><Thermometer size={16} /> Record conditions</button>} />
      <div className="detail-grid">
        <section className="surface-card">
          <div className="section-title"><h2>Temperature history</h2><Thermometer size={18} /></div>
          <TemperatureChart data={chartData} />
          <p className="chart-caption">Observed temperatures only; no sample values are shown.</p>
        </section>
        <section className="surface-card">
          <div className="section-title"><h2>Conditions & aeration</h2><Wind size={18} /></div>
          {observations.length === 0 ? <EmptyState icon={<Thermometer size={21} />} title="No observations yet" message="Record temperature, moisture, odour, and turning to build the history." /> : (
            <div className="timeline">
              {observations.map((observation) => <article className="timeline-item" key={observation.id}><span className="timeline-dot" /><small>{formatDate(observation.observedAt)}</small><b>{observation.temperatureC === undefined ? 'Temperature not recorded' : `${observation.temperatureC}°C`} · {observation.moisture} · {observation.odour} odour</b><p>{observation.turned ? 'Turned / aerated' : 'Not turned'}</p></article>)}
            </div>
          )}
        </section>
      </div>
      <div className="surface-card feedstock-section">
        <FeedstockLogger onSave={logFeedstock} />
        <div className="section-title"><h2>Material log</h2><span className="muted">{entries.length} entries</span></div>
        {entries.length === 0 ? <p className="muted">No materials logged for this batch yet.</p> : <div className="record-list">{entries.map((entry) => <div className="record-row" key={entry.id}><span className={`category-icon ${entry.category}`}>{entry.category === 'green' ? 'G' : 'B'}</span><div><b>{entry.material}</b><small>{entry.category} material · {formatDate(entry.loggedAt)}</small></div><strong>{entry.quantity} {entry.unit}</strong></div>)}</div>}
      </div>
    </>
  )
}
