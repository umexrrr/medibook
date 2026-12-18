export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0))
}

export function formatTimeShort(timeStr) {
  if (!timeStr) return ''
  const [h, m] = timeStr.split(':')
  const hour = parseInt(h, 10)
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const hour12 = hour % 12 === 0 ? 12 : hour % 12
  return `${hour12}:${m} ${suffix}`
}

export function formatDateReadable(dateStr) {
  if (!dateStr) return ''
  const d = new Date(`${dateStr}T00:00:00`)
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export function getStatusBadgeClass(status) {
  switch (status) {
    case 'Confirmed':
    case 'approved':
    case 'Success':
      return 'bg-teal-50 text-teal-800 border border-teal-200'
    case 'Pending':
    case 'pending':
      return 'bg-amber-50 text-amber-800 border border-amber-200'
    case 'Completed':
      return 'bg-navy-50 text-navy-800 border border-navy-200'
    case 'Cancelled':
    case 'Rejected':
    case 'rejected':
    case 'Failed':
      return 'bg-rose-50 text-rose-800 border border-rose-200'
    default:
      return 'bg-slate-100 text-slate-700 border border-slate-200'
  }
}
