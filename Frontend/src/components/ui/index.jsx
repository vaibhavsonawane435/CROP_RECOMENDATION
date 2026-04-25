// src/components/ui/index.jsx — all small reusable UI components

import { cn } from '../../utils/helpers'
import { RiLoader4Line } from 'react-icons/ri'

// ─── Spinner ──────────────────────────────────────────────────────────────
export const Spinner = ({ size = 20, className = '' }) => (
  <RiLoader4Line size={size} className={cn('animate-spin text-green-600', className)} />
)

// ─── Loading page ─────────────────────────────────────────────────────────
export const PageLoader = () => (
  <div className="flex items-center justify-center h-48">
    <Spinner size={32} />
  </div>
)

// ─── Empty state ──────────────────────────────────────────────────────────
export const EmptyState = ({ icon: Icon, title, description, action, variant = 'light' }) => (
  <div className="flex flex-col items-center justify-center py-12 sm:py-16 text-center px-4">
    {Icon && (
      <Icon
        size={48}
        className={variant === 'dark' ? 'text-zinc-600 mb-4' : 'text-gray-300 mb-4'}
      />
    )}
    <h3
      className={cn(
        'font-semibold text-lg mb-1',
        variant === 'dark' ? 'text-white' : 'text-gray-700'
      )}
    >
      {title}
    </h3>
    {description && (
      <p
        className={cn(
          'text-sm mb-5 max-w-xs',
          variant === 'dark' ? 'text-zinc-400' : 'text-gray-500'
        )}
      >
        {description}
      </p>
    )}
    {action}
  </div>
)

// ─── Modal ────────────────────────────────────────────────────────────────
export const Modal = ({ open, onClose, title, children, size = 'md' }) => {
  if (!open) return null
  const sizes = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
      <div
        className={cn('bg-zinc-900 border border-white/10 rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.35)] w-full animate-slide-up', sizes[size])}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700">
            <h2 className="font-display font-semibold text-lg text-white">{title}</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-300 text-xl leading-none">×</button>
          </div>
        )}
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

// ─── Confirm dialog ───────────────────────────────────────────────────────
export const ConfirmDialog = ({ open, onClose, onConfirm, title, message, confirmLabel = 'Confirm', loading }) => (
  <Modal open={open} onClose={onClose} title={title} size="sm">
    <p className="text-gray-300 text-sm mb-5">{message}</p>
    <div className="flex gap-3 justify-end">
      <button className="app-btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn-danger" onClick={onConfirm} disabled={loading}>
        {loading ? <Spinner size={16} /> : confirmLabel}
      </button>
    </div>
  </Modal>
)

// ─── Tab bar ──────────────────────────────────────────────────────────────
export const Tabs = ({ tabs, active, onChange, variant = 'light' }) => (
  <div
    className={cn(
      'flex gap-1 p-1 rounded-xl w-fit max-w-full overflow-x-auto scrollbar-hide',
      variant === 'dark' ? 'bg-black/40 border border-white/10' : 'bg-gray-100'
    )}
  >
    {tabs.map((t) => (
      <button
        key={t.key}
        type="button"
        onClick={() => onChange(t.key)}
        className={cn(
          'px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-all shrink-0 whitespace-nowrap',
          active === t.key
            ? variant === 'dark'
              ? 'bg-green-600 text-white shadow-green'
              : 'bg-white text-gray-900 shadow-sm'
            : variant === 'dark'
              ? 'text-zinc-400 hover:text-white'
              : 'text-gray-500 hover:text-gray-700'
        )}
      >
        {t.label}
      </button>
    ))}
  </div>
)

// ─── Stats card ───────────────────────────────────────────────────────────
export const StatCard = ({ label, value, sub, icon: Icon, color = 'green', trend, variant = 'light', className }) => {
  const colors = {
    green:  'bg-green-50 text-green-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    blue:   'bg-blue-50 text-blue-600',
    red:    'bg-red-50 text-red-600',
    earth:  'bg-earth-50 text-earth-600',
  }
  const colorsDark = {
    green:  'bg-green-500/15 text-green-400',
    yellow: 'bg-yellow-500/15 text-yellow-400',
    blue:   'bg-blue-500/15 text-blue-400',
    red:    'bg-red-500/15 text-red-400',
    earth:  'bg-earth-500/15 text-earth-400',
  }
  const isDark = variant === 'dark'
  return (
    <div
      className={cn(
        'rounded-2xl border p-5 flex flex-col gap-1',
        isDark
          ? 'bg-zinc-900/70 border-white/10 backdrop-blur-sm'
          : 'stat-card border-gray-100 shadow-card bg-white',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={cn(
              'text-xs font-medium uppercase tracking-wide',
              isDark ? 'text-zinc-500' : 'text-gray-500'
            )}
          >
            {label}
          </p>
          <p
            className={cn(
              'text-2xl font-display font-bold mt-1 break-words',
              isDark ? 'text-white' : 'text-gray-900'
            )}
          >
            {value}
          </p>
          {sub && (
            <p className={cn('text-xs mt-0.5', isDark ? 'text-zinc-400' : 'text-gray-400')}>{sub}</p>
          )}
        </div>
        {Icon && (
          <div
            className={cn(
              'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
              isDark ? colorsDark[color] : colors[color]
            )}
          >
            <Icon size={20} />
          </div>
        )}
      </div>
      {trend !== undefined && (
        <p
          className={cn(
            'text-xs font-medium mt-2',
            trend >= 0 ? (isDark ? 'text-green-400' : 'text-green-600') : 'text-red-500'
          )}
        >
          {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}% vs last month
        </p>
      )}
    </div>
  )
}

// ─── Search input ─────────────────────────────────────────────────────────
export const SearchInput = ({ value, onChange, placeholder = 'Search...' }) => (
  <div className="relative">
    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
    <input
      className="input pl-9"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
    />
  </div>
)

// ─── Pagination ───────────────────────────────────────────────────────────
export const Pagination = ({ page, pages, onChange }) => (
  <div className="flex items-center justify-center gap-2 mt-6">
    <button
      className="btn-ghost text-sm py-1.5"
      onClick={() => onChange(page - 1)}
      disabled={page <= 1}
    >
      ← Prev
    </button>
    <span className="text-sm text-gray-600 px-2">
      Page {page} of {pages}
    </span>
    <button
      className="btn-ghost text-sm py-1.5"
      onClick={() => onChange(page + 1)}
      disabled={page >= pages}
    >
      Next →
    </button>
  </div>
)

// ─── Form field wrapper ───────────────────────────────────────────────────
export const Field = ({ label, error, required, children }) => (
  <div>
    {label && (
      <label className="label">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
    )}
    {children}
    {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
  </div>
)

// ─── Skeleton loader ──────────────────────────────────────────────────────
export const SkeletonCard = () => (
  <div className="card space-y-3">
    <div className="skeleton h-4 w-2/3" />
    <div className="skeleton h-3 w-full" />
    <div className="skeleton h-3 w-4/5" />
  </div>
)
