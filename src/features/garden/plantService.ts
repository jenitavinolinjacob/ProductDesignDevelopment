import type { PlantObservation, PlantRecord } from '../../types'
import { createUserRecord, deleteUserRecord, listUserRecords, updateUserRecord } from '../../lib/records'

const plants = 'plants'
const observations = 'observations'

export const getPlants = (userId: string) => listUserRecords<PlantRecord>(plants, userId)
export const createPlant = (userId: string, values: Omit<PlantRecord, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) =>
  createUserRecord<PlantRecord>(plants, userId, { ...values, updatedAt: new Date().toISOString() })
export const updatePlant = (id: string, userId: string, values: Partial<PlantRecord>) =>
  updateUserRecord(plants, id, userId, values)
export const deletePlant = (id: string, userId: string) => deleteUserRecord(plants, id, userId)
export const addPlantObservation = (userId: string, values: Omit<PlantObservation, 'id' | 'userId' | 'createdAt'>) =>
  createUserRecord<PlantObservation>(observations, userId, values)
export const getPlantObservations = (userId: string) =>
  listUserRecords<PlantObservation>(observations, userId)
export const updatePlantObservation = (id: string, userId: string, values: Partial<PlantObservation>) =>
  updateUserRecord(observations, id, userId, values)
