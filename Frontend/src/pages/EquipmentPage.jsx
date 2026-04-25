import { useState, useEffect } from 'react'
import { RiAddLine, RiStarFill, RiCalendarLine } from 'react-icons/ri'
import { MdAgriculture } from 'react-icons/md'
import { equipmentAPI } from '../api/services'
import { Modal, EmptyState, PageLoader, Tabs } from '../components/ui'
import { fmt, getErrMsg } from '../utils/helpers'
import useAuthStore from '../store/authStore'
import toast from 'react-hot-toast'

const EQUIP_TYPES = ['tractor','harvester','plough','seeder','sprayer','thresher','pump','drone','other']

export default function EquipmentPage() {
  const { user } = useAuthStore()
  const [tab,        setTab]        = useState('browse')
  const [equipment,  setEquipment]  = useState([])
  const [myBookings, setMyBookings] = useState([])
  const [received,   setReceived]   = useState([])
  const [loading,    setLoading]    = useState(true)
  const [listModal,  setListModal]  = useState(false)
  const [bookModal,  setBookModal]  = useState(null) // equipment doc
  const [saving,     setSaving]     = useState(false)
  const [listForm,   setListForm]   = useState({ name: '', type: 'tractor', brand: '', pricePerDay: '', description: '', requiresOperator: false, operatorChargePerDay: '' })
  const [bookForm,   setBookForm]   = useState({ fromDate: '', toDate: '', includesOperator: false })

  const setLF = (k) => (e) => setListForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const setBF = (k) => (e) => setBookForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  useEffect(() => { fetchAll() }, [tab])

  const fetchAll = async () => {
    setLoading(true)
    try {
      const [eqRes, bkRes, rcRes] = await Promise.allSettled([
        equipmentAPI.list({ limit: 30 }),
        equipmentAPI.getMyBookings({ limit: 20 }),
        equipmentAPI.getReceived({ limit: 20 }),
      ])
      if (eqRes.status === 'fulfilled') setEquipment(eqRes.value.data.docs || [])
      if (bkRes.status === 'fulfilled') setMyBookings(bkRes.value.data.docs || [])
      if (rcRes.status === 'fulfilled') setReceived(rcRes.value.data.docs || [])
    } catch (_) {}
    finally { setLoading(false) }
  }

  const handleList = async (e) => {
    e.preventDefault()
    if (!listForm.name || !listForm.pricePerDay) return toast.error('Name and daily price required')
    setSaving(true)
    try {
      await equipmentAPI.create({ ...listForm, pricePerDay: Number(listForm.pricePerDay), operatorChargePerDay: Number(listForm.operatorChargePerDay || 0) })
      toast.success('Equipment listed!')
      setListModal(false)
      fetchAll()
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setSaving(false) }
  }

  const handleBook = async (e) => {
    e.preventDefault()
    if (!bookForm.fromDate || !bookForm.toDate) return toast.error('Both dates are required')
    setSaving(true)
    try {
      await equipmentAPI.book(bookModal._id, { ...bookForm })
      toast.success('Booking request sent!')
      setBookModal(null)
      fetchAll()
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setSaving(false) }
  }

  const handleConfirm = async (id) => {
    try { await equipmentAPI.confirm(id); toast.success('Booking confirmed!'); fetchAll() }
    catch (err) { toast.error(getErrMsg(err)) }
  }

  const handleCancel = async (id) => {
    try { await equipmentAPI.cancel(id, { reason: 'Cancelled by user' }); toast.success('Booking cancelled'); fetchAll() }
    catch (err) { toast.error(getErrMsg(err)) }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-[40vh]"><PageLoader /></div>
  )

  const TABS = [
    { key: 'browse',   label: 'Browse' },
    { key: 'bookings', label: `My Bookings (${myBookings.length})` },
    { key: 'received', label: `Requests (${received.length})` },
  ]

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in">
      <div className="app-toolbar">
        <h1 className="app-page-title">Equipment Sharing</h1>
        <button type="button" className="btn-primary w-full sm:w-auto justify-center shrink-0" onClick={() => setListModal(true)}><RiAddLine size={16} /> List Equipment</button>
      </div>
      <div className="overflow-x-auto scrollbar-hide -mx-1 px-1">
        <Tabs tabs={TABS} active={tab} onChange={setTab} variant="dark" />
      </div>

      {/* Browse */}
      {tab === 'browse' && (
        equipment.length === 0
          ? <div className="app-panel"><EmptyState variant="dark" icon={MdAgriculture} title="No equipment available" description="Be the first to list your equipment for sharing" /></div>
          : <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
              {equipment.map((eq) => (
                <div key={eq._id} className="app-panel hover:border-green-500/25 transition-colors">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-white truncate">{eq.name}</h3>
                      <p className="text-xs text-zinc-500 capitalize truncate">{eq.type} {eq.brand && `• ${eq.brand}`}</p>
                    </div>
                    {eq.rating > 0 && (
                      <span className="flex items-center gap-1 text-xs text-yellow-400 font-medium shrink-0">
                        <RiStarFill size={12} />{eq.rating.toFixed(1)}
                      </span>
                    )}
                  </div>
                  {eq.description && <p className="text-xs text-zinc-400 mb-3 line-clamp-2">{eq.description}</p>}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-lg font-display font-bold text-green-400">{fmt.currency(eq.pricePerDay)}<span className="text-xs text-zinc-500 font-normal">/day</span></span>
                    <span className={`badge shrink-0 ${eq.isAvailable ? 'badge-green' : 'badge-red'}`}>{eq.isAvailable ? 'Available' : 'Booked'}</span>
                  </div>
                  <p className="text-xs text-zinc-500 mb-3">Owner: {eq.owner?.name} • {eq.owner?.district}</p>
                  {eq.isAvailable && eq.owner?._id !== user?._id && (
                    <button type="button" className="btn-primary w-full text-sm justify-center" onClick={() => { setBookModal(eq); setBookForm({ fromDate: '', toDate: '', includesOperator: false }) }}>
                      <RiCalendarLine size={15} /> Book Now
                    </button>
                  )}
                </div>
              ))}
            </div>
      )}

      {/* My bookings */}
      {tab === 'bookings' && (
        myBookings.length === 0
          ? <div className="app-panel"><EmptyState variant="dark" icon={RiCalendarLine} title="No bookings yet" description="Book equipment from the Browse tab" /></div>
          : <div className="space-y-3">
              {myBookings.map((b) => (
                <div key={b._id} className="app-panel flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-semibold text-white">{b.equipment?.name}</p>
                    <p className="text-sm text-zinc-500">{fmt.date(b.fromDate)} → {fmt.date(b.toDate)} • {b.days} day(s)</p>
                    <p className="text-xs text-zinc-600">Owner: {b.owner?.name}</p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <p className="font-bold text-green-400">{fmt.currency(b.totalCost)}</p>
                    <span className={`badge capitalize text-xs ${b.status === 'confirmed' ? 'badge-green' : b.status === 'cancelled' ? 'badge-red' : 'badge-yellow'}`}>{b.status}</span>
                    {['pending','confirmed'].includes(b.status) && (
                      <button type="button" className="text-xs text-red-400 hover:underline mt-1 block" onClick={() => handleCancel(b._id)}>Cancel</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
      )}

      {/* Received bookings */}
      {tab === 'received' && (
        received.length === 0
          ? <div className="app-panel"><EmptyState variant="dark" icon={RiCalendarLine} title="No booking requests" description="You'll see requests for your listed equipment here" /></div>
          : <div className="space-y-3">
              {received.map((b) => (
                <div key={b._id} className="app-panel flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-semibold text-white">{b.equipment?.name}</p>
                    <p className="text-sm text-zinc-500">{fmt.date(b.fromDate)} → {fmt.date(b.toDate)}</p>
                    <p className="text-xs text-zinc-600">From: {b.renter?.name} • {b.renter?.district}</p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <p className="font-bold text-green-400">{fmt.currency(b.totalCost)}</p>
                    <span className={`badge capitalize text-xs ${b.status === 'confirmed' ? 'badge-green' : b.status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>{b.status}</span>
                    {b.status === 'pending' && (
                      <div className="flex flex-wrap gap-2 mt-2 justify-start sm:justify-end">
                        <button type="button" className="btn-primary text-xs py-1.5 px-3" onClick={() => handleConfirm(b._id)}>Confirm</button>
                        <button type="button" className="btn-danger text-xs py-1.5 px-3" onClick={() => handleCancel(b._id)}>Reject</button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
      )}

      {/* List Equipment Modal */}
      <Modal open={listModal} onClose={() => setListModal(false)} title="List Your Equipment" size="md">
        <form onSubmit={handleList} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Name *</label><input className="input" value={listForm.name} onChange={setLF('name')} placeholder="e.g. John Deere 5050" required /></div>
            <div><label className="label">Type *</label>
              <select className="select" value={listForm.type} onChange={setLF('type')}>
                {EQUIP_TYPES.map((t) => <option key={t} value={t} className="capitalize">{t}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Brand</label><input className="input" value={listForm.brand} onChange={setLF('brand')} placeholder="Brand" /></div>
            <div><label className="label">Price/Day (₹) *</label><input className="input" type="number" min="0" value={listForm.pricePerDay} onChange={setLF('pricePerDay')} placeholder="0" required /></div>
          </div>
          <div><label className="label">Description</label><textarea className="input resize-none min-h-[70px]" value={listForm.description} onChange={setLF('description')} placeholder="Condition, features..." /></div>
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
            <input type="checkbox" id="reqOp" checked={listForm.requiresOperator} onChange={setLF('requiresOperator')} className="w-4 h-4 accent-green-600" />
            <label htmlFor="reqOp" className="text-sm text-gray-700 flex-1">Comes with operator</label>
            {listForm.requiresOperator && <div className="flex items-center gap-2"><span className="text-xs text-gray-500">Operator ₹</span><input className="input w-28" type="number" min="0" value={listForm.operatorChargePerDay} onChange={setLF('operatorChargePerDay')} placeholder="0/day" /></div>}
          </div>
          <div className="flex gap-3">
            <button type="button" className="btn-ghost flex-1" onClick={() => setListModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? '...' : 'List Equipment'}</button>
          </div>
        </form>
      </Modal>

      {/* Book Modal */}
      <Modal open={!!bookModal} onClose={() => setBookModal(null)} title={`Book ${bookModal?.name}`} size="sm">
        <form onSubmit={handleBook} className="space-y-4">
          <p className="text-sm text-gray-600 bg-green-50 p-3 rounded-xl">₹{bookModal?.pricePerDay}/day {bookModal?.requiresOperator ? `+ ₹${bookModal?.operatorChargePerDay}/day (operator)` : ''}</p>
          <div><label className="label">From Date *</label><input className="input" type="date" value={bookForm.fromDate} onChange={setBF('fromDate')} min={new Date().toISOString().split('T')[0]} required /></div>
          <div><label className="label">To Date *</label><input className="input" type="date" value={bookForm.toDate} onChange={setBF('toDate')} min={bookForm.fromDate} required /></div>
          {bookModal?.requiresOperator && (
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
              <input type="checkbox" id="incOp" checked={bookForm.includesOperator} onChange={setBF('includesOperator')} className="w-4 h-4 accent-green-600" />
              <label htmlFor="incOp" className="text-sm text-gray-700">Include operator</label>
            </div>
          )}
          <div className="flex gap-3">
            <button type="button" className="btn-ghost flex-1" onClick={() => setBookModal(null)}>Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? '...' : 'Send Request'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
