import { useState, useEffect } from 'react'
import { RiPlantLine, RiAddLine, RiEditLine, RiDeleteBinLine } from 'react-icons/ri'
import { cropAPI, farmAPI } from '../api/services'
import { Modal, EmptyState, PageLoader, Tabs, ConfirmDialog } from '../components/ui'
import { fmt, SEASONS, CROP_STATUS_COLORS } from '../utils/helpers'
import toast from 'react-hot-toast'
import { getErrMsg } from '../utils/helpers'

const STATUS_OPTS = ['planned', 'sowing', 'growing', 'harvesting', 'harvested', 'failed']

const EMPTY_FORM = {
  cropName: '', variety: '', season: 'kharif',
  sowingDate: '', expectedHarvestDate: '',
  areaUnderCrop: { value: '', unit: 'acres' },
  expectedYield: { value: '', unit: 'kg' },
  status: 'planned', notes: '', farm: '',
}

export default function CropsPage() {
  const [crops,      setCrops]      = useState([])
  const [farms,      setFarms]      = useState([])
  const [loading,    setLoading]    = useState(true)
  const [modalOpen,  setModalOpen]  = useState(false)
  const [editing,    setEditing]    = useState(null)
  const [deleting,   setDeleting]   = useState(null)
  const [saving,     setSaving]     = useState(false)
  const [filter,     setFilter]     = useState('all')
  const [form,       setForm]       = useState(EMPTY_FORM)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const setNested = (k, sub) => (e) => setForm((f) => ({ ...f, [k]: { ...f[k], [sub]: e.target.value } }))

  useEffect(() => {
    fetchCrops()
    farmAPI.getMyFarm().then((r) => setFarms([r.data.farm])).catch(() => {})
  }, [])

  const fetchCrops = async () => {
    setLoading(true)
    try {
      const res = await cropAPI.list({ limit: 50 })
      setCrops(res.data.docs || [])
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setLoading(false) }
  }

  const openAdd = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, farm: farms[0]?._id || '' })
    setModalOpen(true)
  }

  const openEdit = (crop) => {
    setEditing(crop._id)
    setForm({
      cropName: crop.cropName, variety: crop.variety || '',
      season: crop.season, status: crop.status,
      sowingDate: crop.sowingDate ? crop.sowingDate.split('T')[0] : '',
      expectedHarvestDate: crop.expectedHarvestDate ? crop.expectedHarvestDate.split('T')[0] : '',
      areaUnderCrop: crop.areaUnderCrop || { value: '', unit: 'acres' },
      expectedYield: crop.expectedYield || { value: '', unit: 'kg' },
      notes: crop.notes || '', farm: crop.farm?._id || crop.farm || '',
    })
    setModalOpen(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.cropName) return toast.error('Crop name is required')
    if (!form.areaUnderCrop.value) return toast.error('Area under crop is required')
    setSaving(true)
    try {
      if (editing) {
        await cropAPI.update(editing, form)
        toast.success('Crop updated')
      } else {
        await cropAPI.create(form)
        toast.success('Crop added!')
      }
      setModalOpen(false)
      fetchCrops()
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setSaving(false) }
  }

  const handleDelete = async () => {
    try {
      await cropAPI.delete(deleting)
      toast.success('Crop deleted')
      setDeleting(null)
      fetchCrops()
    } catch (err) { toast.error(getErrMsg(err)) }
  }

  const filtered = filter === 'all' ? crops : crops.filter((c) => c.status === filter)

  const TABS = [
    { key: 'all',        label: `All (${crops.length})` },
    { key: 'growing',    label: 'Growing' },
    { key: 'planned',    label: 'Planned' },
    { key: 'harvested',  label: 'Harvested' },
    { key: 'failed',     label: 'Failed' },
  ]

  if (loading) return (
    <div className="flex items-center justify-center min-h-[40vh]">
      <PageLoader />
    </div>
  )

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in">
      <div className="app-toolbar">
        <h1 className="app-page-title">My Crops</h1>
        <button type="button" className="btn-primary w-full sm:w-auto justify-center shrink-0" onClick={openAdd}>
          <RiAddLine size={18} /> Add Crop
        </button>
      </div>

      <div className="overflow-x-auto scrollbar-hide -mx-1 px-1">
        <Tabs tabs={TABS} active={filter} onChange={setFilter} variant="dark" />
      </div>

      {filtered.length === 0 ? (
        <div className="app-panel">
          <EmptyState
            variant="dark"
            icon={RiPlantLine}
            title="No crops found"
            description={filter === 'all' ? 'Start tracking your crops for better farm management' : `No ${filter} crops`}
            action={filter === 'all' && (
              <button type="button" className="btn-primary" onClick={openAdd}>
                <RiAddLine size={16} /> Add your first crop
              </button>
            )}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
          {filtered.map((crop) => (
            <div
              key={crop._id}
              className="app-panel hover:border-green-500/25 transition-colors"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="min-w-0">
                  <h3 className="font-semibold text-white truncate">{crop.cropName}</h3>
                  {crop.variety && <p className="text-xs text-zinc-500 truncate">{crop.variety}</p>}
                </div>
                <span className={`badge shrink-0 ${CROP_STATUS_COLORS[crop.status] || 'badge-gray'} capitalize`}>
                  {crop.status}
                </span>
              </div>

              <div className="space-y-1.5 text-sm text-zinc-300 mb-4">
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-500">Season</span>
                  <span className="capitalize font-medium text-white text-right">{crop.season}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-zinc-500">Area</span>
                  <span className="font-medium text-white text-right">{crop.areaUnderCrop?.value} {crop.areaUnderCrop?.unit}</span>
                </div>
                {crop.sowingDate && (
                  <div className="flex justify-between gap-2">
                    <span className="text-zinc-500">Sown</span>
                    <span className="font-medium text-white text-right">{fmt.date(crop.sowingDate)}</span>
                  </div>
                )}
                {crop.expectedHarvestDate && (
                  <div className="flex justify-between gap-2">
                    <span className="text-zinc-500">Harvest</span>
                    <span className="font-medium text-white text-right">{fmt.date(crop.expectedHarvestDate)}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <button type="button" className="app-btn-ghost flex-1" onClick={() => openEdit(crop)}>
                  <RiEditLine size={14} /> Edit
                </button>
                <button type="button" className="app-btn-ghost-danger flex-1" onClick={() => setDeleting(crop._id)}>
                  <RiDeleteBinLine size={14} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Crop' : 'Add New Crop'} size="md">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Crop Name *</label>
              <input className="input" value={form.cropName} onChange={set('cropName')} placeholder="e.g. Wheat" required />
            </div>
            <div>
              <label className="label">Variety</label>
              <input className="input" value={form.variety} onChange={set('variety')} placeholder="e.g. HD-2967" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Season *</label>
              <select className="select" value={form.season} onChange={set('season')}>
                {SEASONS.map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select className="select" value={form.status} onChange={set('status')}>
                {STATUS_OPTS.map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Area *</label>
              <div className="flex gap-2">
                <input className="input flex-1" type="number" min="0" step="0.1"
                  value={form.areaUnderCrop.value} onChange={setNested('areaUnderCrop', 'value')} placeholder="0" />
                <select className="select w-28 shrink-0" value={form.areaUnderCrop.unit} onChange={setNested('areaUnderCrop', 'unit')}>
                  {['acres','hectares','bigha'].map((u) => <option key={u}>{u}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label">Expected Yield</label>
              <div className="flex gap-2">
                <input className="input flex-1" type="number" min="0"
                  value={form.expectedYield.value} onChange={setNested('expectedYield', 'value')} placeholder="0" />
                <span className="flex items-center px-3 bg-gray-100 border border-gray-200 rounded-xl text-sm text-gray-500 shrink-0">kg</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Sowing Date</label>
              <input className="input" type="date" value={form.sowingDate} onChange={set('sowingDate')} />
            </div>
            <div>
              <label className="label">Expected Harvest</label>
              <input className="input" type="date" value={form.expectedHarvestDate} onChange={set('expectedHarvestDate')} />
            </div>
          </div>

          <div>
            <label className="label">Notes</label>
            <textarea className="input min-h-[80px] resize-none" value={form.notes} onChange={set('notes')} placeholder="Any observations..." />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" className="btn-ghost flex-1" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>
              {saving ? '...' : editing ? 'Update Crop' : 'Add Crop'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        title="Delete Crop"
        message="Are you sure you want to delete this crop? This action cannot be undone."
        confirmLabel="Delete"
      />
    </div>
  )
}
