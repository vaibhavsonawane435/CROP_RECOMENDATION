import { useState, useEffect } from 'react'
import { RiPlantLine, RiSaveLine, RiAddLine, RiCloseLine } from 'react-icons/ri'
import { farmAPI } from '../api/services'
import { Spinner } from '../components/ui'
import { SOIL_TYPES, LAND_UNITS, getErrMsg } from '../utils/helpers'
import toast from 'react-hot-toast'

const IRRIGATION = ['rain_fed','canal','borewell','drip','sprinkler','none']

export default function FarmSetupPage() {
  const [farm,    setFarm]    = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving,  setSaving]  = useState(false)
  const [newCrop, setNewCrop] = useState('')
  const [form,    setForm]    = useState({
    farmName: '', landSize: { value: '', unit: 'acres' },
    soilType: 'alluvial', irrigationType: 'rain_fed', cropType: [],
    address: { village: '', taluka: '', district: '', state: '', pincode: '' },
  })

  const set     = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const setArea = (k) => (e) => setForm((f) => ({ ...f, landSize: { ...f.landSize, [k]: e.target.value } }))
  const setAddr = (k) => (e) => setForm((f) => ({ ...f, address: { ...f.address, [k]: e.target.value } }))

  useEffect(() => {
    farmAPI.getMyFarm().then((r) => {
      const f = r.data.farm
      setFarm(f)
      setForm({
        farmName: f.farmName || '',
        landSize: f.landSize || { value: '', unit: 'acres' },
        soilType: f.soilType || 'alluvial',
        irrigationType: f.irrigationType || 'rain_fed',
        cropType: f.cropType || [],
        address: f.address || { village: '', taluka: '', district: '', state: '', pincode: '' },
      })
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const addCrop = () => {
    const c = newCrop.trim().toLowerCase()
    if (!c || form.cropType.includes(c)) return
    setForm((f) => ({ ...f, cropType: [...f.cropType, c] }))
    setNewCrop('')
  }

  const removeCrop = (c) => setForm((f) => ({ ...f, cropType: f.cropType.filter((x) => x !== c) }))

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (farm) { await farmAPI.updateMyFarm(form); toast.success('Farm profile updated!') }
      else      { await farmAPI.createMyFarm(form); toast.success('Farm profile created!') }
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setSaving(false) }
  }

  if (loading) return (
    <div className="flex items-center justify-center min-h-[40vh]"><Spinner size={32} className="text-green-400" /></div>
  )

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in max-w-2xl">
      <div className="flex items-center gap-3">
        <div className="bg-green-600 p-2 rounded-xl shrink-0">
          <RiPlantLine className="text-white" size={22} />
        </div>
        <h1 className="app-page-title mb-0">Farm Profile</h1>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        <div className="app-panel space-y-4">
          <h3 className="app-section-title">Basic Information</h3>
          <div>
            <label className="label-app">Farm Name</label>
            <input className="input-app" value={form.farmName} onChange={set('farmName')} placeholder="My Farm" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label-app">Land Size *</label>
              <div className="flex gap-2">
                <input className="input-app flex-1" type="number" min="0" step="0.1" value={form.landSize.value} onChange={setArea('value')} placeholder="0" />
                <select className="select-app w-28 shrink-0" value={form.landSize.unit} onChange={setArea('unit')}>
                  {LAND_UNITS.map((u) => <option key={u}>{u}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label-app">Soil Type</label>
              <select className="select-app" value={form.soilType} onChange={set('soilType')}>
                {SOIL_TYPES.map((s) => <option key={s} value={s} className="capitalize">{s.replace(/_/g,' ')}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="label-app">Irrigation Type</label>
            <select className="select-app" value={form.irrigationType} onChange={set('irrigationType')}>
              {IRRIGATION.map((i) => <option key={i} value={i} className="capitalize">{i.replace(/_/g,' ')}</option>)}
            </select>
          </div>
        </div>

        <div className="app-panel space-y-4">
          <h3 className="app-section-title">Crops Grown</h3>
          <div className="flex flex-col sm:flex-row gap-2">
            <input className="input-app flex-1" value={newCrop} onChange={(e) => setNewCrop(e.target.value)}
              placeholder="e.g. wheat, rice, sugarcane"
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCrop())}
            />
            <button type="button" className="app-btn-outline px-4 shrink-0 justify-center sm:w-auto" onClick={addCrop}><RiAddLine size={18} /></button>
          </div>
          <div className="flex flex-wrap gap-2">
            {form.cropType.map((c) => (
              <span key={c} className="flex items-center gap-1.5 bg-green-500/15 text-green-400 border border-green-500/30 px-3 py-1 rounded-full text-sm">
                {c}
                <button type="button" onClick={() => removeCrop(c)} className="text-green-400 hover:text-red-400 transition-colors">
                  <RiCloseLine size={14} />
                </button>
              </span>
            ))}
            {form.cropType.length === 0 && <p className="text-sm text-zinc-500">No crops added yet</p>}
          </div>
        </div>

        <div className="app-panel space-y-4">
          <h3 className="app-section-title">Farm Location</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="label-app">Village</label><input className="input-app" value={form.address.village} onChange={setAddr('village')} placeholder="Village name" /></div>
            <div><label className="label-app">Taluka</label><input className="input-app" value={form.address.taluka} onChange={setAddr('taluka')} placeholder="Taluka" /></div>
            <div><label className="label-app">District</label><input className="input-app" value={form.address.district} onChange={setAddr('district')} placeholder="District" /></div>
            <div><label className="label-app">State</label><input className="input-app" value={form.address.state} onChange={setAddr('state')} placeholder="State" /></div>
          </div>
          <div><label className="label-app">Pincode</label><input className="input-app w-full sm:w-40" value={form.address.pincode} onChange={setAddr('pincode')} placeholder="411001" maxLength={6} /></div>
        </div>

        <button type="submit" className="btn-primary w-full" disabled={saving}>
          {saving ? <Spinner size={18} /> : <><RiSaveLine size={16} /> Save Farm Profile</>}
        </button>
      </form>
    </div>
  )
}
