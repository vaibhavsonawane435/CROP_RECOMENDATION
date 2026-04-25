// LandPage.jsx
import { useState, useEffect } from 'react'
import { RiMapPinLine, RiAddLine, RiDeleteBinLine, RiCheckLine } from 'react-icons/ri'
import { landAPI } from '../api/services'
import { Modal, EmptyState, PageLoader, ConfirmDialog } from '../components/ui'
import { fmt, LAND_UNITS, SOIL_TYPES, getErrMsg } from '../utils/helpers'
import toast from 'react-hot-toast'

const EMPTY = { surveyNumber: '', khataNumber: '', area: { value: '', unit: 'acres' }, address: { village: '', taluka: '', district: '', state: '', pincode: '' }, landUse: 'agricultural', notes: '' }

export function LandPage() {
  const [lands,     setLands]     = useState([])
  const [loading,   setLoading]   = useState(true)
  const [modal,     setModal]     = useState(false)
  const [deleting,  setDeleting]  = useState(null)
  const [saving,    setSaving]    = useState(false)
  const [form,      setForm]      = useState(EMPTY)

  const set     = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const setAddr = (k) => (e) => setForm((f) => ({ ...f, address: { ...f.address, [k]: e.target.value } }))
  const setArea = (k) => (e) => setForm((f) => ({ ...f, area: { ...f.area, [k]: e.target.value } }))

  useEffect(() => { fetch() }, [])
  const fetch = async () => {
    setLoading(true)
    try { const r = await landAPI.getMyLands(); setLands(r.data.docs || []) }
    catch (err) { toast.error(getErrMsg(err)) }
    finally { setLoading(false) }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.surveyNumber || !form.area.value || !form.address.district || !form.address.state)
      return toast.error('Survey number, area, district and state are required')
    setSaving(true)
    try { await landAPI.createLand(form); toast.success('Land record added'); setModal(false); fetch() }
    catch (err) { toast.error(getErrMsg(err)) }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    try { await landAPI.deleteLand(deleting); toast.success('Deleted'); setDeleting(null); fetch() }
    catch (err) { toast.error(getErrMsg(err)) }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-[40vh]"><PageLoader /></div>
  )
  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in">
      <div className="app-toolbar">
        <h1 className="app-page-title">Land Records</h1>
        <button type="button" className="btn-primary w-full sm:w-auto justify-center shrink-0" onClick={() => { setForm(EMPTY); setModal(true) }}><RiAddLine size={16} /> Add Land</button>
      </div>
      {lands.length === 0 ? (
        <div className="app-panel">
          <EmptyState variant="dark" icon={RiMapPinLine} title="No land records" description="Add your land records to manage and sell land" action={<button type="button" className="btn-primary" onClick={() => setModal(true)}><RiAddLine size={16} /> Add Land</button>} />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {lands.map((land) => (
            <div key={land._id} className="app-panel">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="min-w-0">
                  <p className="font-semibold text-white">Survey: {land.surveyNumber}</p>
                  {land.khataNumber && <p className="text-xs text-zinc-500">Khata: {land.khataNumber}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {land.isVerified && <span className="badge-green flex items-center gap-1"><RiCheckLine size={11} /> Verified</span>}
                  <button type="button" className="text-zinc-500 hover:text-red-400 p-1 rounded-lg hover:bg-white/5" onClick={() => setDeleting(land._id)} aria-label="Delete"><RiDeleteBinLine size={15} /></button>
                </div>
              </div>
              <div className="space-y-1.5 text-sm text-zinc-300">
                <div className="flex justify-between gap-2"><span className="text-zinc-500">Area</span><span className="font-medium text-white text-right">{land.area?.value} {land.area?.unit}</span></div>
                <div className="flex justify-between gap-2"><span className="text-zinc-500 shrink-0">Location</span><span className="text-right text-zinc-200">{land.address?.village && `${land.address.village}, `}{land.address?.district}, {land.address?.state}</span></div>
                <div className="flex justify-between gap-2"><span className="text-zinc-500">Soil</span><span className="capitalize text-white">{land.soilType?.replace(/_/g,' ')}</span></div>
                <div className="flex justify-between gap-2"><span className="text-zinc-500">Land use</span><span className="capitalize text-white">{land.landUse?.replace(/_/g,' ')}</span></div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="Add Land Record" size="md">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label-app">Survey Number *</label><input className="input-app" value={form.surveyNumber} onChange={set('surveyNumber')} placeholder="Survey no." required /></div>
            <div><label className="label-app">Khata Number</label><input className="input-app" value={form.khataNumber} onChange={set('khataNumber')} placeholder="Khata no." /></div>
          </div>
          <div>
            <label className="label-app">Area *</label>
            <div className="flex gap-2">
              <input className="input-app flex-1" type="number" min="0" step="0.01" value={form.area.value} onChange={setArea('value')} placeholder="0" />
              <select className="select-app w-28" value={form.area.unit} onChange={setArea('unit')}>{LAND_UNITS.map((u) => <option key={u}>{u}</option>)}</select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label-app">Village</label><input className="input-app" value={form.address.village} onChange={setAddr('village')} placeholder="Village" /></div>
            <div><label className="label-app">Taluka</label><input className="input-app" value={form.address.taluka} onChange={setAddr('taluka')} placeholder="Taluka" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label-app">District *</label><input className="input-app" value={form.address.district} onChange={setAddr('district')} placeholder="District" required /></div>
            <div><label className="label-app">State *</label><input className="input-app" value={form.address.state} onChange={setAddr('state')} placeholder="State" required /></div>
          </div>
          <div className="flex gap-3">
            <button type="button" className="app-btn-ghost flex-1" onClick={() => setModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>{saving ? '...' : 'Save Record'}</button>
          </div>
        </form>
      </Modal>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={handleDelete} title="Delete Land Record" message="Delete this land record permanently?" confirmLabel="Delete" />
    </div>
  )
}
export default LandPage
