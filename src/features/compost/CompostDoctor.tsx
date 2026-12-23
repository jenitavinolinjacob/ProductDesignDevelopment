import { useState } from 'react'
import { AlertTriangle, Sparkles } from 'lucide-react'
import { getCompostGuidance } from '../../utils/compostRules'
import type { CompostObservation } from '../../types'

export function CompostDoctor() {
  const [moisture, setMoisture] = useState<CompostObservation['moisture']>('balanced')
  const [odour, setOdour] = useState<CompostObservation['odour']>('earthy')
  const [temperature, setTemperature] = useState('')
  const [decomposition, setDecomposition] = useState<'normal' | 'slow'>('normal')
  const [guidance, setGuidance] = useState<string[]>()

  function check() {
    const parsedTemperature = temperature === '' ? undefined : Number(temperature)
    setGuidance(getCompostGuidance({ moisture, odour, temperatureC: parsedTemperature, slowDecomposition: decomposition === 'slow' }))
  }

  return (
    <section className="surface-card doctor-card">
      <div className="section-title"><div><p className="eyebrow">RULE-BASED CHECK-IN</p><h2>Compost Doctor</h2></div><span className="doctor-icon"><Sparkles size={18} /></span></div>
      <p className="muted">Share what you notice for practical next steps based on simple composting guidance.</p>
      <div className="form-grid">
        <label className="field"><span>Moisture</span><select value={moisture} onChange={(event) => setMoisture(event.target.value as CompostObservation['moisture'])}><option value="dry">Dry</option><option value="balanced">Balanced</option><option value="wet">Wet</option></select></label>
        <label className="field"><span>Odour</span><select value={odour} onChange={(event) => setOdour(event.target.value as CompostObservation['odour'])}><option value="earthy">Earthy</option><option value="neutral">Neutral</option><option value="rotten">Rotten</option></select></label>
        <label className="field"><span>Temperature °C (optional)</span><input type="number" value={temperature} onChange={(event) => setTemperature(event.target.value)} placeholder="e.g. 24" /></label>
        <label className="field"><span>Decomposition pace</span><select value={decomposition} onChange={(event) => setDecomposition(event.target.value as 'normal' | 'slow')}><option value="normal">As expected</option><option value="slow">Seems slow</option></select></label>
      </div>
      <button className="button button-secondary" onClick={check}><Sparkles size={16} /> Get guidance</button>
      {guidance && <div className="guidance-box"><div className="guidance-title"><AlertTriangle size={16} /> Educational guidance · not a laboratory-confirmed diagnosis</div><ul>{guidance.map((item) => <li key={item}>{item}</li>)}</ul></div>}
    </section>
  )
}
