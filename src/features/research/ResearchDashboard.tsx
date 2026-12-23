import { useEffect, useMemo, useState } from 'react'
import { Download, FlaskConical, Plus } from 'lucide-react'
import { PageHeader } from '../../components/common/PageHeader'
import { EmptyState } from '../../components/common/EmptyState'
import { ErrorMessage } from '../../components/common/ErrorMessage'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { PlantGrowthChart } from '../../components/charts/PlantGrowthChart'
import { TemperatureChart } from '../../components/charts/TemperatureChart'
import { useAuth } from '../../hooks/useAuth'
import type { CompostObservation, Experiment, PlantObservation } from '../../types'
import { formatDate, getErrorMessage, shortDate } from '../../utils/formatters'
import { getCompostObservations } from '../compost/compostService'
import { getPlantObservations } from '../garden/plantService'
import { createExperiment, getExperiments } from './researchService'
import { ExperimentBuilder, type ExperimentFormValues } from './ExperimentBuilder'

export function ResearchDashboard() {
  const { user } = useAuth()
  const [experiments, setExperiments] = useState<Experiment[]>([])
  const [plantObservations, setPlantObservations] = useState<PlantObservation[]>([])
  const [compostObservations, setCompostObservations] = useState<CompostObservation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showBuilder, setShowBuilder] = useState(false)

  async function refresh(showLoading = true) {
    if (!user) return
    if (showLoading) setLoading(true)
    try {
      const [savedExperiments, plantRecords, compostRecords] = await Promise.all([
        getExperiments(user.uid), getPlantObservations(user.uid), getCompostObservations(user.uid),
      ])
      setExperiments(savedExperiments)
      setPlantObservations(plantRecords)
      setCompostObservations(compostRecords)
      setError('')
    } catch (caught) {
      setError(getErrorMessage(caught, 'Unable to load research data.'))
    } finally {
      if (showLoading) setLoading(false)
    }
  }
  useEffect(() => { void refresh() }, [user])

  async function saveExperiment(values: ExperimentFormValues): Promise<boolean> {
    if (!user) return false
    try {
      await createExperiment(user.uid, { ...values, status: 'planned' })
      setShowBuilder(false)
      await refresh(false)
      return true
    } catch (caught) {
      setError(getErrorMessage(caught, 'Unable to create experiment.'))
      return false
    }
  }

  const temperatureData = useMemo(() => compostObservations
    .filter((record) => record.temperatureC !== undefined)
    .sort((a, b) => a.observedAt.localeCompare(b.observedAt))
    .map((record) => ({ date: shortDate(record.observedAt), temperature: record.temperatureC ?? 0 })),
  [compostObservations])
  const growthData = useMemo(() => plantObservations
    .filter((record) => record.heightCm !== undefined)
    .sort((a, b) => a.observedAt.localeCompare(b.observedAt))
    .map((record) => ({ date: shortDate(record.observedAt), height: record.heightCm ?? 0 })),
  [plantObservations])

  function exportData() {
    const data = [
      ...plantObservations.map((record) => ({ type: 'plant-observation', date: record.observedAt, subjectId: record.plantId, measure: record.heightCm ?? '', unit: record.heightCm === undefined ? '' : 'cm', notes: `${record.leafColour}; ${record.symptoms}` })),
      ...compostObservations.map((record) => ({ type: 'compost-observation', date: record.observedAt, subjectId: record.batchId, measure: record.temperatureC ?? '', unit: record.temperatureC === undefined ? '' : '°C', notes: `${record.moisture}; ${record.odour}; turned=${record.turned}` })),
    ]
    const columns = ['type', 'date', 'subjectId', 'measure', 'unit', 'notes'] as const
    const csv = [columns.join(','), ...data.map((row) => columns.map((column) => `"${String(row[column]).replaceAll('"', '""')}"`).join(','))].join('\r\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    link.download = 'neuroflow-observations.csv'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }

  return (
    <>
      <PageHeader eyebrow="CITIZEN SCIENCE" title="Research lab" description="Turn careful garden notes into structured observations you can review and export." action={<><button className="button button-secondary" onClick={exportData}><Download size={16} /> Export observations</button><button className="button button-primary" onClick={() => setShowBuilder(!showBuilder)}><Plus size={16} /> New experiment</button></>} />
      {error && <ErrorMessage message={error} />}
      {showBuilder && <ExperimentBuilder onSave={saveExperiment} />}
      {loading ? <LoadingSpinner label="Loading your research data…" /> : (
        <>
          <div className="research-charts">
            <section className="surface-card"><div className="section-title"><h2>Compost temperature</h2><span className="chart-unit">°C</span></div><TemperatureChart data={temperatureData} /></section>
            <section className="surface-card"><div className="section-title"><h2>Plant growth history</h2><span className="chart-unit">cm</span></div><PlantGrowthChart data={growthData} /></section>
          </div>
          <section className="surface-card research-list">
            <div className="section-title"><h2>Your experiments</h2><span className="muted">{experiments.length} total</span></div>
            {experiments.length === 0 ? <EmptyState icon={<FlaskConical size={22} />} title="Start with a question" message="Create a small observation plan. Keep variables and limitations in mind as you collect data." action={<button className="button button-secondary" onClick={() => setShowBuilder(true)}>Create an experiment</button>} /> : <div className="record-list">{experiments.map((experiment) => <article className="record-row" key={experiment.id}><span className="experiment-icon"><FlaskConical size={17} /></span><div><b>{experiment.title}</b><small>{formatDate(experiment.startedAt)} · {experiment.status}</small><p>{experiment.question}</p>{experiment.hypothesis && <small>Hypothesis: {experiment.hypothesis}</small>}</div></article>)}</div>}
          </section>
          <section className="surface-card research-list">
            <div className="section-title"><h2>Observation history</h2><span className="muted">{plantObservations.length + compostObservations.length} records</span></div>
            {[...plantObservations.map((record) => ({ id: record.id, date: record.observedAt, label: 'Plant observation', note: `${record.leafColour} · ${record.symptoms}` })), ...compostObservations.map((record) => ({ id: record.id, date: record.observedAt, label: 'Compost observation', note: `${record.temperatureC ?? 'No temperature'} · ${record.moisture} · ${record.odour}` }))].length === 0 ? <p className="muted">Your observations will appear here as you record them.</p> : (
              <div className="record-list">{[...plantObservations.map((record) => ({ id: record.id, date: record.observedAt, label: 'Plant observation', note: `${record.leafColour} · ${record.symptoms}` })), ...compostObservations.map((record) => ({ id: record.id, date: record.observedAt, label: 'Compost observation', note: `${record.temperatureC ?? 'No temperature'} · ${record.moisture} · ${record.odour}` }))].sort((a, b) => b.date.localeCompare(a.date)).map((item) => <div className="record-row" key={item.id}><span className="timeline-dot" /><div><b>{item.label}</b><small>{formatDate(item.date)}</small><p>{item.note}</p></div></div>)}</div>
            )}
          </section>
          <p className="research-caveat">These records can help you notice patterns. Correlation does not establish causation.</p>
        </>
      )}
    </>
  )
}
