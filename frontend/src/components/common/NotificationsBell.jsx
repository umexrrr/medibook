import { useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import api from '../../services/api'

export default function NotificationsBell() {
  const [items, setItems] = useState([])
  const [open, setOpen] = useState(false)

  const loadNotifications = () => {
    api
      .get('/notifications')
      .then((res) => setItems(res.data))
      .catch(() => {})
  }

  useEffect(() => {
    loadNotifications()
  }, [])

  const unreadCount = items.filter((i) => !i.is_read).length

  const markAllRead = async () => {
    await api.post('/notifications/read-all')
    setItems((prev) => prev.map((i) => ({ ...i, is_read: true })))
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen(!open)
          if (!open) loadNotifications()
        }}
        className="relative rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-navy-900"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-teal-600 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
          <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-sm font-bold text-navy-900">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-72 space-y-2 overflow-y-auto">
            {items.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No notifications yet.</p>
            ) : (
              items.slice(0, 10).map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl p-2.5 text-xs ${
                    n.is_read ? 'bg-slate-50 text-slate-600' : 'bg-teal-50/70 text-navy-900'
                  }`}
                >
                  <p className="font-semibold">{n.title}</p>
                  <p className="mt-0.5 leading-relaxed">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
