export type ModuleContext = 'plantdoc' | 'compost' | 'research'
export type MaterialCategory = 'green' | 'brown'
export type PlantHealth = 'healthy' | 'needs-attention' | 'recovering'

export interface UserProfile {
  userId: string
  email: string
  displayName?: string
  createdAt: string
}

export interface GardenRecord {
  id: string
  userId: string
  name: string
  location?: string
  createdAt: string
}

export interface PlantRecord {
  id: string
  userId: string
  gardenId?: string
  name: string
  species: string
  plantedAt: string
  location?: string
  wateringFrequency?: string
  growingConditions?: string
  photoUrl?: string
  health?: PlantHealth
  createdAt: string
  updatedAt: string
}

export interface PlantObservation {
  id: string
  userId: string
  plantId: string
  observedAt: string
  leafColour: string
  symptoms: string
  notes?: string
  photoUrl?: string
  heightCm?: number
  createdAt: string
}

export interface CompostBatch {
  id: string
  userId: string
  name: string
  startedAt: string
  status: 'active' | 'curing' | 'finished'
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface FeedstockEntry {
  id: string
  userId: string
  batchId: string
  material: string
  category: MaterialCategory
  quantity: number
  unit: string
  loggedAt: string
  createdAt: string
}

export interface CompostObservation {
  id: string
  userId: string
  batchId: string
  observedAt: string
  temperatureC?: number
  moisture: 'dry' | 'balanced' | 'wet'
  odour: 'earthy' | 'neutral' | 'rotten'
  turned: boolean
  notes?: string
  createdAt: string
}

export interface CompostApplication {
  id: string
  userId: string
  batchId: string
  appliedTo: string
  appliedAt: string
  quantity?: number
  unit?: string
  createdAt: string
}

export interface Experiment {
  id: string
  userId: string
  title: string
  question: string
  hypothesis?: string
  startedAt: string
  status: 'planned' | 'active' | 'completed'
  createdAt: string
}

export interface Measurement {
  id: string
  userId: string
  experimentId: string
  measuredAt: string
  metric: string
  value: number
  unit: string
  notes?: string
  createdAt: string
}

export interface RagReference {
  title: string
  url?: string
  source?: string
}

export interface RagResponse {
  answer: string
  references?: RagReference[]
}

export interface RagRequest {
  message: string
  module: ModuleContext
  context?: Record<string, unknown>
}
