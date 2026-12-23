import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore'
import { requireFirestore } from './firebase'

type CachedRecord = DocumentData & { id: string }

interface RecordsCacheEntry {
  records: CachedRecord[]
  expiresAt: number
}

const RECORD_CACHE_TTL_MS = 60_000
const recordsCache = new Map<string, RecordsCacheEntry>()
const pendingReads = new Map<string, Promise<CachedRecord[]>>()
const cacheVersions = new Map<string, number>()

function cacheKey(collectionName: string, userId: string) {
  return JSON.stringify([collectionName, userId])
}

function getCachedRecords(key: string) {
  const cached = recordsCache.get(key)
  if (cached && cached.expiresAt > Date.now()) return cached.records
  if (cached) recordsCache.delete(key)
  return undefined
}

function updateCachedRecords(
  collectionName: string,
  userId: string,
  update: (records: CachedRecord[]) => CachedRecord[],
) {
  const key = cacheKey(collectionName, userId)
  cacheVersions.set(key, (cacheVersions.get(key) ?? 0) + 1)

  const cached = getCachedRecords(key)
  if (!cached) return

  recordsCache.set(key, {
    records: update(cached),
    expiresAt: Date.now() + RECORD_CACHE_TTL_MS,
  })
}

function withoutUndefined(values: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined))
}

export async function listUserRecords<T extends { id: string } & DocumentData>(collectionName: string, userId: string): Promise<T[]> {
  const key = cacheKey(collectionName, userId)
  const cached = getCachedRecords(key)
  if (cached) return cached as T[]

  const pending = pendingReads.get(key)
  if (pending) {
    const version = cacheVersions.get(key) ?? 0
    const records = await pending
    if ((cacheVersions.get(key) ?? 0) !== version) {
      const latest = getCachedRecords(key)
      return latest ? latest as T[] : listUserRecords<T>(collectionName, userId)
    }
    return records as T[]
  }

  const version = cacheVersions.get(key) ?? 0
  let request: Promise<CachedRecord[]>
  request = getDocs(
    query(collection(requireFirestore(), collectionName), where('userId', '==', userId)),
  ).then((snapshot) => {
    const records = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }))
    if ((cacheVersions.get(key) ?? 0) === version) {
      recordsCache.set(key, { records, expiresAt: Date.now() + RECORD_CACHE_TTL_MS })
      return records
    }

    return getCachedRecords(key) ?? records
  }).finally(() => {
    if (pendingReads.get(key) === request) pendingReads.delete(key)
  })
  pendingReads.set(key, request)
  const records = await request
  if ((cacheVersions.get(key) ?? 0) !== version) {
    const latest = getCachedRecords(key)
    return latest ? latest as T[] : listUserRecords<T>(collectionName, userId)
  }
  return records as T[]
}

export async function createUserRecord<T extends DocumentData>(
  collectionName: string,
  userId: string,
  values: Omit<T, 'id' | 'userId' | 'createdAt'>,
): Promise<string> {
  const result = await addDoc(collection(requireFirestore(), collectionName), {
    ...withoutUndefined(values),
    userId,
    createdAt: serverTimestamp(),
  })
  updateCachedRecords(collectionName, userId, (records) => [
    ...records,
    {
      ...withoutUndefined(values),
      id: result.id,
      userId,
      createdAt: new Date().toISOString(),
    },
  ])
  return result.id
}

export async function updateUserRecord(
  collectionName: string,
  recordId: string,
  userId: string,
  values: Record<string, unknown>,
): Promise<void> {
  const reference = doc(requireFirestore(), collectionName, recordId)
  const snapshot = await getDoc(reference)
  if (!snapshot.exists() || snapshot.data().userId !== userId) {
    throw new Error('Record not found or access denied.')
  }
  await updateDoc(reference, { ...withoutUndefined(values), updatedAt: serverTimestamp() })
  updateCachedRecords(collectionName, userId, (records) => records.map((record) => (
    record.id === recordId
      ? { ...record, ...withoutUndefined(values), updatedAt: new Date().toISOString() }
      : record
  )))
}

export async function deleteUserRecord(collectionName: string, recordId: string, userId: string): Promise<void> {
  const reference = doc(requireFirestore(), collectionName, recordId)
  const snapshot = await getDoc(reference)
  if (!snapshot.exists() || snapshot.data().userId !== userId) {
    throw new Error('Record not found or access denied.')
  }
  await deleteDoc(reference)
  updateCachedRecords(collectionName, userId, (records) => records.filter((record) => record.id !== recordId))
}
