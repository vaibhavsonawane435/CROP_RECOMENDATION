import { useState, useEffect, useRef } from 'react'
import { RiBellLine, RiCheckDoubleLine, RiDeleteBinLine } from 'react-icons/ri'
import { notificationAPI } from '../../api/services'
import { fmt } from '../../utils/helpers'
import { Spinner } from '../ui'
import toast from 'react-hot-toast'

export default function NotificationPanel({ onClose }) {
  const [notifs, setNotifs]   = useState([])
  const [loading, setLoading] = useState(true)
  const [unread, setUnread]   = useState(0)
  const panelRef = useRef()

  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) onClose()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await notificationAPI.list({ limit: 20 })
        setNotifs(res.data.docs || [])
        setUnread(res.data.unreadCount || 0)
      } catch (_) {}
      finally { setLoading(false) }
    }
    fetch()
  }, [])

  const markRead = async (id) => {
    try {
      await notificationAPI.markRead(id)
      setNotifs((n) => n.map((x) => x._id === id ? { ...x, isRead: true } : x))
      setUnread((u) => Math.max(0, u - 1))
    } catch (_) {}
  }

  const markAllRead = async () => {
    try {
      await notificationAPI.markAllRead()
      setNotifs((n) => n.map((x) => ({ ...x, isRead: true })))
      setUnread(0)
      toast.success('All marked as read')
    } catch (_) {}
  }

  const deleteNotif = async (id) => {
    try {
      await notificationAPI.delete(id)
      setNotifs((n) => n.filter((x) => x._id !== id))
    } catch (_) {}
  }

  const TYPE_ICONS = {
    booking_request: '📋', booking_confirmed: '✅', booking_cancelled: '❌',
    payment_success: '💳', weather_alert: '⛈️', market_price_alert: '📈',
    loan_reminder: '🏦', community_like: '❤️', community_comment: '💬',
    land_sale_inquiry: '🏡', ai_insight: '🤖', system: '🔔',
  }

  return (
    <div
      ref={panelRef}
      className="absolute right-0 top-12 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 z-50 animate-slide-up overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <RiBellLine className="text-green-600" />
          <span className="font-semibold text-sm text-gray-900">Notifications</span>
          {unread > 0 && (
            <span className="badge-red text-xs px-2 py-0.5 rounded-full">{unread}</span>
          )}
        </div>
        {unread > 0 && (
          <button onClick={markAllRead} className="text-xs text-green-600 hover:underline flex items-center gap-1">
            <RiCheckDoubleLine size={13} /> All read
          </button>
        )}
      </div>

      {/* List */}
      <div className="max-h-96 overflow-y-auto scrollbar-hide">
        {loading ? (
          <div className="flex justify-center py-8"><Spinner /></div>
        ) : notifs.length === 0 ? (
          <div className="py-10 text-center text-sm text-gray-400">
            <RiBellLine size={32} className="mx-auto mb-2 text-gray-200" />
            No notifications yet
          </div>
        ) : (
          notifs.map((n) => (
            <div
              key={n._id}
              className={`px-4 py-3 border-b border-gray-50 hover:bg-gray-50 cursor-pointer flex gap-3 group ${!n.isRead ? 'bg-green-50/40' : ''}`}
              onClick={() => !n.isRead && markRead(n._id)}
            >
              <span className="text-lg flex-shrink-0 mt-0.5">{TYPE_ICONS[n.type] || '🔔'}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">{n.title}</p>
                <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                <p className="text-xs text-gray-400 mt-1">{fmt.timeAgo(n.createdAt)}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                {!n.isRead && <span className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0 mt-1" />}
                <button
                  className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 transition-all"
                  onClick={(e) => { e.stopPropagation(); deleteNotif(n._id) }}
                >
                  <RiDeleteBinLine size={13} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
