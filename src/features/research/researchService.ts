import type { Experiment, Measurement } from '../../types'
import { createUserRecord, listUserRecords } from '../../lib/records'

export const getExperiments = (userId: string) => listUserRecords<Experiment>('experiments', userId)
export const createExperiment = (
  userId: string,
  values: Omit<Experiment, 'id' | 'userId' | 'createdAt'>,
) => createUserRecord<Experiment>('experiments', userId, values)
export const getMeasurements = (userId: string) => listUserRecords<Measurement>('measurements', userId)
export const addMeasurement = (
  userId: string,
  values: Omit<Measurement, 'id' | 'userId' | 'createdAt'>,
) => createUserRecord<Measurement>('measurements', userId, values)
