import { useEffect, useState } from 'react'
import { Trash2 } from 'lucide-react'
import api, { extractErrorMessage } from '../../services/api'
import { useToast } from '../../context/ToastContext'
import Spinner from '../../components/common/Spinner'

export default function AdminSpecializations() {
  const { showToast } = useToast()
  const [specs, setSpecs] = useState([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  const load = () => {
    setLoading(true)
    api
      .get('/specializations?include_inactive=true')
      .then((res) => setSpecs(res.data))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const handleAdd = async (e) => {
    e.preventDefault()
    try {
      await api.post('/specializations', { name, description })
      showToast('Specialization added.', 'success')
      setName('')
      setDescription('')
      load()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleDelete = async (id) => {
    try {
      await api.delete(`/specializations/${id}`)
      showToast('Specialization deleted.', 'success')
      load()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  if (loading) return <Spinner label="Loading specializations..." />

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-extrabold text-navy-900">Specialization Management</h2>

      <form onSubmit={handleAdd} className="card grid gap-3 sm:grid-cols-3">
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New specialization name"
          className="input-field"
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description"
          className="input-field"
        />
        <button type="submit" className="btn-teal">
          Add Specialization
        </button>
      </form>

      <div className="card divide-y divide-slate-100">
        {specs.map((s) => (
          <div key={s.id} className="flex items-center justify-between py-3">
            <div>
              <p className="font-bold text-navy-900">
                {s.name}{' '}
                <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                  {s.doctor_count} doctors
                </span>
              </p>
              <p className="text-xs text-slate-500">{s.description}</p>
            </div>
            <button
              onClick={() => handleDelete(s.id)}
              className="text-rose-600 hover:text-rose-800"
              title="Delete when safe"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
