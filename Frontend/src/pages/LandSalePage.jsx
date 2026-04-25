// LandSalePage.jsx
import { useState, useEffect } from 'react'
import { RiAuctionLine, RiAddLine } from 'react-icons/ri'
import { landSaleAPI, landAPI } from '../api/services'
import { Modal, EmptyState, PageLoader, Tabs } from '../components/ui'
import { fmt, getErrMsg } from '../utils/helpers'
import toast from 'react-hot-toast'

export function LandSalePage() {
  const [tab,      setTab]      = useState('browse')
  const [listings, setListings] = useState([])
  const [myLands,  setMyLands]  = useState([])
  const [loading,  setLoading]  = useState(true)
  const [modal,    setModal]    = useState(false)
  const [saving,   setSaving]   = useState(false)
  const [form,     setForm]     = useState({
    taluka: '',
    contactNo: '',
    acres: '',
    askingPrice: '',
    description: '',
    imageData: '',
    imageName: '',
    imagePreview: '',
  })
  const [negotiate, setNegotiate] = useState({ open: false, listingId: null, message: '', offeredPrice: '' })

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const handleLandChange = (e) => {
    const landId = e.target.value
    const selected = myLands.find((l) => l._id === landId)
    setForm((f) => ({
      ...f,
      landId,
      taluka: selected?.address?.taluka || '',
      acres: selected?.area?.value ? String(selected.area.value) : '',
    }))
  }

  const handleImage = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const value = String(ev.target?.result || '')
      setForm((f) => ({
        ...f,
        imageData: value,
        imageName: file.name,
        imagePreview: value,
      }))
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  useEffect(() => {
    Promise.all([landSaleAPI.getListings({ limit: 20 }), landAPI.getMyLands()])
      .then(([l, ml]) => { setListings(l.data.docs || []); setMyLands(ml.data.docs || []) })
      .catch(() => {}).finally(() => setLoading(false))
  }, [])

  const handleList = async (e) => {
    e.preventDefault()
    if (!form.landId || !form.taluka || !form.contactNo || !form.acres || !form.askingPrice) {
      return toast.error('Land, taluka, contact number, acres and price are required')
    }
    setSaving(true)
    try {
      const composedDescription = [
        `Taluka: ${form.taluka}`,
        `Contact: ${form.contactNo}`,
        `Area: ${form.acres} acres`,
        form.description ? `Notes: ${form.description}` : '',
      ]
        .filter(Boolean)
        .join('\n')

      await landSaleAPI.createListing({
        landId: form.landId,
        askingPrice: Number(form.askingPrice),
        priceUnit: 'total',
        description: composedDescription,
        images: form.imageData ? [form.imageData] : [],
      })
      toast.success('Land listed for sale!')
      setModal(false)
      setForm({
        landId: '',
        taluka: '',
        contactNo: '',
        acres: '',
        askingPrice: '',
        description: '',
        imageData: '',
        imageName: '',
        imagePreview: '',
      })
      const r = await landSaleAPI.getListings({ limit: 20 })
      setListings(r.data.docs || [])
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setSaving(false) }
  }

  const handleNegotiate = async () => {
    try {
      await landSaleAPI.negotiate(negotiate.listingId, { message: negotiate.message, offeredPrice: Number(negotiate.offeredPrice) })
      toast.success('Offer sent to seller!')
      setNegotiate({ open: false, listingId: null, message: '', offeredPrice: '' })
    } catch (err) { toast.error(getErrMsg(err)) }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-[40vh]"><PageLoader /></div>
  )
  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in">
      <div className="app-toolbar">
        <h1 className="app-page-title">Land Sale</h1>
        <button type="button" className="btn-primary w-full sm:w-auto justify-center shrink-0" onClick={() => setModal(true)}><RiAddLine size={16} /> List My Land</button>
      </div>
      <div className="overflow-x-auto scrollbar-hide -mx-1 px-1">
        <Tabs tabs={[{key:'browse',label:'Browse'},{key:'my',label:'My Listings'}]} active={tab} onChange={setTab} variant="dark" />
      </div>

      {tab === 'browse' && (
        listings.length === 0 ? (
          <div className="app-panel"><EmptyState variant="dark" icon={RiAuctionLine} title="No listings" description="No land available for sale right now" /></div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {listings.map((l) => (
            <div key={l._id} className="app-panel">
              <div className="flex justify-between gap-2 mb-2">
                <p className="font-semibold text-white">Survey {l.land?.surveyNumber}</p>
                <span className={`badge capitalize shrink-0 ${l.status === 'listed' ? 'badge-green' : l.status === 'sold' ? 'badge-gray' : 'badge-yellow'}`}>{l.status}</span>
              </div>
              <p className="text-xs text-zinc-500 mb-3">{l.land?.address?.district}, {l.land?.address?.state} • {l.land?.area?.value} {l.land?.area?.unit}</p>
              <p className="text-xl font-display font-bold text-green-400 mb-3">{fmt.currency(l.askingPrice)} <span className="text-sm text-zinc-500 font-normal">/{l.priceUnit?.replace(/_/g,' ')}</span></p>
              {l.description && <p className="text-sm text-zinc-300 mb-3">{l.description}</p>}
              <p className="text-xs text-zinc-500 mb-3">Seller: {l.seller?.name} • {fmt.timeAgo(l.createdAt)}</p>
              {l.status === 'listed' && (
                <button type="button" className="app-btn-outline w-full text-sm" onClick={() => setNegotiate({ open: true, listingId: l._id, message: '', offeredPrice: '' })}>
                  Make an offer
                </button>
              )}
            </div>
          ))}
        </div>
        )
      )}

      {tab === 'my' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {listings.filter((l) => l.seller?._id).length === 0
            ? <div className="col-span-2 app-panel"><EmptyState variant="dark" icon={RiAuctionLine} title="No active listings" description="List your land to find buyers" /></div>
            : listings.map((l) => (
              <div key={l._id} className="app-panel">
                <p className="font-semibold text-white text-lg">{fmt.currency(l.askingPrice)}</p>
                <p className="text-sm text-zinc-500">Survey: {l.land?.surveyNumber}</p>
                <span className={`badge mt-2 capitalize ${l.status === 'sold' ? 'badge-gray' : 'badge-green'}`}>{l.status}</span>
                {l.negotiationMessages?.length > 0 && <p className="text-xs text-orange-400 mt-2">Offers: {l.negotiationMessages.length}</p>}
              </div>
          ))}
        </div>
      )}

      {/* List modal */}
      <Modal open={modal} onClose={() => setModal(false)} title="List Land for Sale" size="md">
        <form onSubmit={handleList} className="space-y-4">
          <div>
            <label className="label">Select Land *</label>
            <select className="select" value={form.landId} onChange={handleLandChange} required>
              <option value="">Choose your land...</option>
              {myLands.map((l) => <option key={l._id} value={l._id}>Survey {l.surveyNumber} • {l.area?.value} {l.area?.unit}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Taluka *</label>
              <input className="input" value={form.taluka} onChange={set('taluka')} placeholder="Enter taluka" required />
            </div>
            <div>
              <label className="label">Contact No *</label>
              <input className="input" value={form.contactNo} onChange={set('contactNo')} placeholder="10-digit mobile number" required />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Area (Acres) *</label>
              <input className="input" type="number" min="0" step="0.01" value={form.acres} onChange={set('acres')} placeholder="0" required />
            </div>
            <div>
              <label className="label">Price (₹) *</label>
              <input className="input" type="number" min="0" value={form.askingPrice} onChange={set('askingPrice')} placeholder="0" required />
            </div>
          </div>

          <div>
            <label className="label">Image (Optional)</label>
            <input className="input" type="file" accept="image/*" onChange={handleImage} />
            {form.imageName && <p className="text-xs text-zinc-500 mt-1">Selected: {form.imageName}</p>}
            {form.imagePreview && (
              <img
                src={form.imagePreview}
                alt="Land preview"
                className="mt-2 w-full max-h-40 object-cover rounded-xl border border-white/10"
              />
            )}
          </div>

          <div>
            <label className="label">Additional Notes</label>
            <textarea className="input resize-none min-h-[80px]" value={form.description} onChange={set('description')} placeholder="Road access, water source, nearby market, etc." />
          </div>

          <div className="flex gap-3">
            <button type="button" className="btn-ghost flex-1" onClick={() => setModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? '...' : 'List for Sale'}</button>
          </div>
        </form>
      </Modal>

      {/* Negotiate modal */}
      <Modal open={negotiate.open} onClose={() => setNegotiate((n) => ({ ...n, open: false }))} title="Make an Offer" size="sm">
        <div className="space-y-4">
          <div><label className="label">Your Offer (₹)</label><input className="input" type="number" min="0" value={negotiate.offeredPrice} onChange={(e) => setNegotiate((n) => ({ ...n, offeredPrice: e.target.value }))} /></div>
          <div><label className="label">Message to Seller</label><textarea className="input resize-none min-h-[80px]" value={negotiate.message} onChange={(e) => setNegotiate((n) => ({ ...n, message: e.target.value }))} placeholder="Introduce yourself..." /></div>
          <div className="flex gap-3">
            <button className="btn-ghost flex-1" onClick={() => setNegotiate((n) => ({ ...n, open: false }))}>Cancel</button>
            <button className="btn-primary flex-1" onClick={handleNegotiate}>Send Offer</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
export default LandSalePage
