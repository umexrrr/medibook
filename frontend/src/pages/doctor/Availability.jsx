import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import api, { extractErrorMessage } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import Spinner from '../../components/common/Spinner'
import { DAY_NAMES } from '../../utils/formatters'

const DEFAULT_RULES = DAY_NAMES.map((_, idx) => ({
  day_of_week: idx,
  is_active: idx < 6,
  start_time: '09:00',
  end_time: '17:00',
  slot_duration_minutes: 30,
  break_start_time: '13:00',
  break_end_time: '14:00',
}))

export default function DoctorAvailability() {
  const { showToast } = useToast()
  const [rules, setRules] = useState(DEFAULT_RULES)
  const [blockedDates, setBlockedDates] = useState([])
  const [newBlockedDate, setNewBlockedDate] = useState('')
  const [newBlockedReason, setNewBlockedReason] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([api.get('/availability/me'), api.get('/availability/me/blocked-dates')])
      .then(([rRes, bRes]) => {
        if (rRes.data.length > 0) {
          const map = {}
          rRes.data.forEach((r) => {
            map[r.day_of_week] = {
              day_of_week: r.day_of_week,
              is_active: r.is_active,
              start_time: r.start_time.slice(0, 5),
              end_time: r.end_time.slice(0, 5),
              slot_duration_minutes: r.slot_duration_minutes,
              break_start_time: r.break_start_time ? r.break_start_time.slice(0, 5) : '',
              break_end_time: r.break_end_time ? r.break_end_time.slice(0, 5) : '',
            }
          })
          setRules(DAY_NAMES.map((_, idx) => map[idx] || DEFAULT_RULES[idx]))
        }
        setBlockedDates(bRes.data)
      })
      .finally(() => setLoading(false))
  }, [])

  const updateRule = (idx, field, val) => {
    setRules((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: val } : r)))
  }

  const saveAvailability = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        rules: rules.map((r) => ({
          day_of_week: r.day_of_week,
          is_active: r.is_active,
          start_time: `${r.start_time}:00`,
          end_time: `${r.end_time}:00`,
          slot_duration_minutes: Number(r.slot_duration_minutes),
          break_start_time: r.break_start_time ? `${r.break_start_time}:00` : null,
          break_end_time: r.break_end_time ? `${r.break_end_time}:00` : null,
        })),
      }
      await api.put('/availability/me', payload)
      showToast('Weekly availability updated!', 'success')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  const addBlockedDate = async (e) => {
    e.preventDefault()
    if (!newBlockedDate) return
    try {
      const res = await api.post('/availability/me/blocked-dates', {
        blocked_date: newBlockedDate,
        reason: newBlockedReason || undefined,
      })
      setBlockedDates((prev) => [...prev, res.data])
      setNewBlockedDate('')
      setNewBlockedReason('')
      showToast('Date blocked.', 'success')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const removeBlockedDate = async (id) => {
    await api.delete(`/availability/me/blocked-dates/${id}`)
    setBlockedDates((prev) => prev.filter((b) => b.id !== id))
    showToast('Blocked date removed.', 'success')
  }

  if (loading) return <Spinner label="Loading schedule..." />

  return (
    <div className="space-y-8">
      <form onSubmit={saveAvailability} className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-navy-900">Weekly Working Schedule</h2>
            <p className="text-xs text-slate-500">
              Configure working days, start/end hours, slot duration, and daily break times.
            </p>
          </div>
          <button type="submit" disabled={saving} className="btn-teal">
            {saving ? 'Saving...' : 'Save Schedule'}
          </button>
        </div>

        <div className="space-y-3">
          {rules.map((r, idx) => (
            <div
              key={r.day_of_week}
              className="grid items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 md:grid-cols-7"
            >
              <label className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <input
                  type="checkbox"
                  checked={r.is_active}
                  onChange={(e) => updateRule(idx, 'is_active', e.target.checked)}
                  className="h-4 w-4 accent-teal-600"
                />
                {DAY_NAMES[r.day_of_week]}
              </label>
              <div>
                <span className="block text-[10px] font-semibold text-slate-500">Start</span>
                <input
                  type="time"
                  value={r.start_time}
                  onChange={(e) => updateRule(idx, 'start_time', e.target.value)}
                  className="input-field py-1.5 text-xs"
                />
              </div>
              <div>
                <span className="block text-[10px] font-semibold text-slate-500">End</span>
                <input
                  type="time"
                  value={r.end_time}
                  onChange={(e) => updateRule(idx, 'end_time', e.target.value)}
                  className="input-field py-1.5 text-xs"
                />
              </div>
              <div>
                <span className="block text-[10px] font-semibold text-slate-500">Slot (min)</span>
                <select
                  value={r.slot_duration_minutes}
                  onChange={(e) => updateRule(idx, 'slot_duration_minutes', e.target.value)}
                  className="input-field py-1.5 text-xs"
                >
                  {[15, 20, 30, 45, 60].map((m) => (
                    <option key={m} value={m}>
                      {m} min
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="block text-[10px] font-semibold text-slate-500">Break Start</span>
                <input
                  type="time"
                  value={r.break_start_time}
                  onChange={(e) => updateRule(idx, 'break_start_time', e.target.value)}
                  className="input-field py-1.5 text-xs"
                />
              </div>
              <div>
                <span className="block text-[10px] font-semibold text-slate-500">Break End</span>
                <input
                  type="time"
                  value={r.break_end_time}
                  onChange={(e) => updateRule(idx, 'break_end_time', e.target.value)}
                  className="input-field py-1.5 text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </form>

      {/* Blocked Dates */}
      <div className="card space-y-4">
        <h3 className="text-lg font-bold text-navy-900">Block Unavailable Dates</h3>
        <form onSubmit={addBlockedDate} className="flex flex-wrap gap-3">
          <input
            type="date"
            required
            min={new Date().toISOString().split('T')[0]}
            value={newBlockedDate}
            onChange={(e) => setNewBlockedDate(e.target.value)}
            className="input-field w-48"
          />
          <input
            type="text"
            value={newBlockedReason}
            onChange={(e) => setNewBlockedReason(e.target.value)}
            placeholder="Reason (e.g. Medical Conference)"
            className="input-field flex-1"
          />
          <button type="submit" className="btn-primary">
            Block Date
          </button>
        </form>

        <div className="divide-y divide-slate-100">
          {blockedDates.map((b) => (
            <div key={b.id} className="flex items-center justify-between py-2.5 text-sm">
              <div>
                <span className="font-bold text-navy-900">{b.blocked_date}</span>
                {b.reason && <span className="ml-2 text-xs text-slate-500">({b.reason})</span>}
              </div>
              <button
                type="button"
                onClick={() => removeBlockedDate(b.id)}
                className="text-rose-600 hover:text-rose-800"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
