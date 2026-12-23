import { useCallback, useEffect, useState } from 'react'
import {
  addDoc,
  collection,
  getDocs,
  query,
  serverTimestamp,
  where,
  type DocumentData,
} from 'firebase/firestore'
import { useAuth } from './useAuth'
import { requireFirestore } from '../lib/firebase'

export function useFirestore<T extends { id: string } & DocumentData>(collectionName: string) {
  const { user } = useAuth()
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!user) {
      setData([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const records = await getDocs(
        query(collection(requireFirestore(), collectionName), where('userId', '==', user.uid)),
      )
      setData(records.docs.map((record) => ({ id: record.id, ...record.data() }) as T))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load records.')
    } finally {
      setLoading(false)
    }
  }, [collectionName, user])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const create = useCallback(
    async (values: Omit<T, 'id' | 'userId' | 'createdAt'>) => {
      if (!user) throw new Error('You must be signed in to create a record.')
      const ref = await addDoc(collection(requireFirestore(), collectionName), {
        ...values,
        userId: user.uid,
        createdAt: serverTimestamp(),
      })
      await refresh()
      return ref.id
    },
    [collectionName, refresh, user],
  )

  return { data, loading, error, refresh, create }
}
