import type { CompostBatch, CompostObservation, FeedstockEntry } from '../../types'
import { createUserRecord, deleteUserRecord, listUserRecords, updateUserRecord } from '../../lib/records'

const batches = 'compostBatches'
const feedstock = 'feedstockEntries'
const observations = 'compostObservations'

export const getCompostBatches = (userId: string) => listUserRecords<CompostBatch>(batches, userId)
export const createCompostBatch = (userId: string, values: Omit<CompostBatch, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) =>
  createUserRecord<CompostBatch>(batches, userId, { ...values, updatedAt: new Date().toISOString() })
export const updateCompostBatch = (id: string, userId: string, values: Partial<CompostBatch>) =>
  updateUserRecord(batches, id, userId, values)
export const deleteCompostBatch = (id: string, userId: string) => deleteUserRecord(batches, id, userId)
export const addFeedstock = (userId: string, values: Omit<FeedstockEntry, 'id' | 'userId' | 'createdAt'>) =>
  createUserRecord<FeedstockEntry>(feedstock, userId, values)
export const getFeedstock = (userId: string) => listUserRecords<FeedstockEntry>(feedstock, userId)
export const addCompostObservation = (userId: string, values: Omit<CompostObservation, 'id' | 'userId' | 'createdAt'>) =>
  createUserRecord<CompostObservation>(observations, userId, values)
export const getCompostObservations = (userId: string) =>
  listUserRecords<CompostObservation>(observations, userId)
