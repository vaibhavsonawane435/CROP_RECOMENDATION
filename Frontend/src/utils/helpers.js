import { format, formatDistanceToNow } from 'date-fns'
import { clsx } from 'clsx'

export const cn = (...args) => clsx(...args)

export const fmt = {
  currency: (n) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n || 0),
  number: (n) =>
    new Intl.NumberFormat('en-IN').format(n || 0),
  date: (d) => d ? format(new Date(d), 'dd MMM yyyy') : '—',
  dateTime: (d) => d ? format(new Date(d), 'dd MMM yyyy, hh:mm a') : '—',
  timeAgo: (d) => d ? formatDistanceToNow(new Date(d), { addSuffix: true }) : '—',
  percent: (n, total) => total ? `${((n / total) * 100).toFixed(1)}%` : '0%',
}

export const getErrMsg = (err) =>
  err?.response?.data?.message || err?.message || 'Something went wrong'

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export const CROP_STATUS_COLORS = {
  planned:    'badge-gray',
  sowing:     'badge-blue',
  growing:    'badge-green',
  harvesting: 'badge-yellow',
  harvested:  'badge-green',
  failed:     'badge-red',
}

export const BOOKING_STATUS_COLORS = {
  pending:    'badge-yellow',
  confirmed:  'badge-blue',
  in_use:     'badge-green',
  completed:  'badge-gray',
  cancelled:  'badge-red',
  rejected:   'badge-red',
}

export const LOAN_STATUS_COLORS = {
  active:        'badge-green',
  closed:        'badge-gray',
  overdue:       'badge-red',
  restructured:  'badge-yellow',
}

export const SOIL_TYPES = [
  'alluvial', 'black_cotton', 'red_laterite',
  'arid_desert', 'mountain', 'saline', 'peaty', 'forest', 'other',
]

export const LAND_UNITS = ['acres', 'hectares', 'bigha', 'guntha']
export const SEASONS = ['kharif', 'rabi', 'zaid', 'perennial']
export const LANGUAGES = [
  { code: 'en', name: 'English' }, { code: 'hi', name: 'हिन्दी' },
  { code: 'mr', name: 'मराठी' },  { code: 'pa', name: 'ਪੰਜਾਬੀ' },
  { code: 'gu', name: 'ગુજરાતી' }, { code: 'te', name: 'తెలుగు' },
  { code: 'ta', name: 'தமிழ்' },  { code: 'kn', name: 'ಕನ್ನಡ' },
  { code: 'bn', name: 'বাংলা' },  { code: 'or', name: 'ଓଡ଼ିଆ' },
]
