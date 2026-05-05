import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase1, supabase2 } from './lib/supabase'
import Dashboard from './components/Dashboard'

const GROUP_NUMS = [1, 2, 3, 4]

// Helper to get the correct client for a group
const getClient = (n) => (n === 1 || n === 4 ? supabase1 : supabase2)

export default function App() {
  const [groups, setGroups] = useState(
    Object.fromEntries(GROUP_NUMS.map((n) => [n, { data: [], error: null }]))
  )
  const [loading, setLoading]     = useState(true)
  const [lastUpdate, setLastUpdate] = useState(null)
  const [dateFrom, setDateFrom]   = useState('')
  const [dateTo, setDateTo]       = useState('')

  const fromRef = useRef('')
  const toRef   = useRef('')

  const fetchAll = useCallback(async () => {
    const from = fromRef.current
    const to   = toRef.current

    const results = await Promise.all(
      GROUP_NUMS.map((n) => {
        const client = getClient(n)
        const tableName = (n === 2 || n === 3) ? `grupo_${n}_air_quality` : `grupo${n}_air_quality`
        
        let q = client
          .from(tableName)
          .select('*')
          .order('created_at', { ascending: true })
          .limit(1000)
        
        if (from) q = q.gte('created_at', new Date(from).toISOString())
        if (to)   q = q.lte('created_at', new Date(to).toISOString())
        
        return q
      })
    )

    const next = {}
    GROUP_NUMS.forEach((n, i) => {
      const { data, error } = results[i]
      next[n] = { data: error ? [] : (data ?? []), error: error?.message ?? null }
    })

    setGroups(next)
    setLastUpdate(new Date())
    setLoading(false)
  }, [])

  const handleDateChange = useCallback(
    ({ from, to }) => {
      setDateFrom(from)
      setDateTo(to)
      fromRef.current = from
      toRef.current   = to
      fetchAll()
    },
    [fetchAll]
  )

  useEffect(() => {
    fetchAll()

    const channels = GROUP_NUMS.map((n) => {
      const client = getClient(n)
      const tableName = (n === 2 || n === 3) ? `grupo_${n}_air_quality` : `grupo${n}_air_quality`
      
      return client
        .channel(`group_${n}_rt`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: tableName },
          (payload) => {
            const row = payload.new
            const from = fromRef.current
            const to   = toRef.current
            const t = new Date(row.created_at)
            
            if (from && t < new Date(from)) return
            if (to   && t > new Date(to))   return

            setGroups((prev) => ({
              ...prev,
              [n]: {
                ...prev[n],
                data: [...prev[n].data, row].sort(
                  (a, b) => new Date(a.created_at) - new Date(b.created_at)
                ),
              },
            }))
            setLastUpdate(new Date())
          }
        )
        .subscribe()
    })

    return () => {
      GROUP_NUMS.forEach((n, i) => {
        const client = getClient(n)
        client.removeChannel(channels[i])
      })
    }
  }, [fetchAll])

  return (
    <Dashboard
      groups={groups}
      loading={loading}
      lastUpdate={lastUpdate}
      onRefresh={fetchAll}
      dateFrom={dateFrom}
      dateTo={dateTo}
      onDateChange={handleDateChange}
    />
  )
}
