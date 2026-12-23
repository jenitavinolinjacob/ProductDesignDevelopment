import { useEffect, useState } from 'react'
import { Bot, FlaskConical, Leaf } from 'lucide-react'
import { PageHeader } from '../../components/common/PageHeader'
import { ErrorMessage } from '../../components/common/ErrorMessage'
import { useAuth } from '../../hooks/useAuth'
import { getPlants, getPlantObservations } from '../garden/plantService'
import { getCompostBatches, getCompostObservations } from '../compost/compostService'
import { ChatInterface } from './ChatInterface'
import type { ModuleContext } from '../../types'

export function BioSenseAssistant() {
  const { user } = useAuth()
  const [module, setModule] = useState<ModuleContext>('plantdoc')
  const [context, setContext] = useState<Record<string, unknown>>({})
  const [contextError, setContextError] = useState('')

  useEffect(() => {
    if (!user) return
    const userId = user.uid
    async function loadContext() {
      setContext({})
      setContextError('')
      if (module === 'plantdoc') {
        const [plants, observations] = await Promise.all([getPlants(userId), getPlantObservations(userId)])
        setContext({
          plants: plants.map(({ id, name, species, growingConditions }) => ({ id, name, species, growingConditions })),
          recentObservations: observations
            .sort((a, b) => b.observedAt.localeCompare(a.observedAt))
            .slice(0, 5)
            .map(({ plantId, observedAt, leafColour, symptoms, heightCm, notes }) => ({
              plantId, observedAt, leafColour, symptoms, heightCm, notes,
            })),
        })
      } else if (module === 'compost') {
        const [batches, observations] = await Promise.all([getCompostBatches(userId), getCompostObservations(userId)])
        setContext({
          batches: batches.map(({ id, name, startedAt, status }) => ({ id, name, startedAt, status })),
          recentCompostObservations: observations
            .sort((a, b) => b.observedAt.localeCompare(a.observedAt))
            .slice(0, 5)
            .map(({ batchId, observedAt, temperatureC, moisture, odour, turned, notes }) => ({
              batchId, observedAt, temperatureC, moisture, odour, turned, notes,
            })),
        })
      } else {
        setContext({ note: 'The user is asking from the citizen-science research module.' })
      }
    }
    void loadContext().catch((error: unknown) => setContextError(error instanceof Error ? error.message : 'Unable to prepare BioSense context.'))
  }, [module, user])

  return (
    <>
      <PageHeader eyebrow="YOUR BIOLOGY KNOWLEDGE COMPANION" title="BioSense assistant" description="Ask questions grounded in your connected knowledge base and the notes you choose to share." />
      <div className="module-tabs" role="tablist" aria-label="Assistant context">
        <button role="tab" aria-selected={module === 'plantdoc'} className={module === 'plantdoc' ? 'selected' : ''} onClick={() => setModule('plantdoc')}><Leaf size={16} /> PlantDoc</button>
        <button role="tab" aria-selected={module === 'compost'} className={module === 'compost' ? 'selected' : ''} onClick={() => setModule('compost')}><Bot size={16} /> Compost</button>
        <button role="tab" aria-selected={module === 'research'} className={module === 'research' ? 'selected' : ''} onClick={() => setModule('research')}><FlaskConical size={16} /> Research</button>
      </div>
      {contextError && <ErrorMessage message={`Unable to load your private observation context: ${contextError}`} />}
      <ChatInterface module={module} context={context} />
    </>
  )
}
