import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Leaf, Plus, Recycle } from 'lucide-react'
import { PageHeader } from '../../components/common/PageHeader'
import { EmptyState } from '../../components/common/EmptyState'
import { ErrorMessage } from '../../components/common/ErrorMessage'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { useAuth } from '../../hooks/useAuth'
import type { CompostBatch } from '../../types'
import { formatDate, getErrorMessage } from '../../utils/formatters'
import { createCompostBatch, getCompostBatches } from './compostService'
import { CompostForm, type CompostFormValues } from './CompostForm'
import { CompostDoctor } from './CompostDoctor'

export function Compost() {
  const { user } = useAuth()
  const [batches, setBatches] = useState<CompostBatch[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)

  async function refresh() {
    if (!user) return
    setLoading(true)
    try {
      setBatches(await getCompostBatches(user.uid))
      setError('')
    } catch (caught) {
      setError(getErrorMessage(caught, 'Unable to load compost batches.'))
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { void refresh() }, [user])

  async function save(values: CompostFormValues) {
    if (!user) return
    try {
      await createCompostBatch(user.uid, { ...values, status: 'active' })
      setShowForm(false)
      await refresh()
    } catch (caught) {
      setError(getErrorMessage(caught, 'Unable to create compost batch.'))
    }
  }

  const activeBatches = batches.filter((batch) => batch.status !== 'finished')
  return (
    <>
      <PageHeader eyebrow="ORGANIC MATTER → SOIL" title="Compost" description="Follow your materials as they transform into a resource for the garden." action={<button className="button button-primary" onClick={() => setShowForm(true)}><Plus size={17} /> New batch</button>} />
      {error && <ErrorMessage message={error} />}
      {showForm && <CompostForm onSave={save} onCancel={() => setShowForm(false)} />}
      {loading ? <LoadingSpinner label="Loading compost batches…" /> : batches.length === 0 ? (
        <EmptyState icon={<Recycle size={25} />} title="No compost batches yet" message="Create a batch, log the materials you add, and record how the pile changes." action={<button className="button button-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Start a batch</button>} />
      ) : (
        <div className="batch-grid">
          {batches.map((batch) => <Link className="batch-card" to={`/compost/${batch.id}`} key={batch.id}>
            <div className="batch-card-top"><span className={`batch-status ${batch.status}`}>{batch.status}</span><ArrowUpRight size={17} /></div>
            <div className="batch-symbol"><Leaf size={22} /></div>
            <h2>{batch.name}</h2><p>Started {formatDate(batch.startedAt)}</p>
            <div className="batch-progress"><div className="progress-label"><span>Time in process</span><span>{Math.max(1, Math.min(12, Math.floor((Date.now() - new Date(batch.startedAt).getTime()) / (1000 * 60 * 60 * 24 * 7))))} weeks</span></div><div className="progress-track"><span style={{ width: `${Math.min(92, Math.max(12, (Date.now() - new Date(batch.startedAt).getTime()) / (1000 * 60 * 60 * 24 * 28) * 100))}%` }} /></div></div>
          </Link>)}
        </div>
      )}
      {!loading && batches.length > 0 && <p className="muted batch-summary">{activeBatches.length} active or curing {activeBatches.length === 1 ? 'batch' : 'batches'}</p>}
      <CompostDoctor />
    </>
  )
}
