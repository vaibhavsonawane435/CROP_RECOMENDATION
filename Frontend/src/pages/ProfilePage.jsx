// ProfilePage.jsx
import { useState } from 'react'
import { RiUserLine, RiSaveLine, RiLockLine } from 'react-icons/ri'
import { userAPI, authAPI } from '../api/services'
import useAuthStore from '../store/authStore'
import { Spinner } from '../components/ui'
import { LANGUAGES, getErrMsg } from '../utils/helpers'
import toast from 'react-hot-toast'

export function ProfilePage() {
  const { user, setUser } = useAuthStore()
  const [saving,   setSaving]   = useState(false)
  const [changePw, setChangePw] = useState(false)
  const [pwForm,   setPwForm]   = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [form, setForm] = useState({
    name: user?.name || '', email: user?.email || '',
    district: user?.district || '', state: user?.state || '', lang: user?.lang || 'en',
  })

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const setPw = (k) => (e) => setPwForm((f) => ({ ...f, [k]: e.target.value }))

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await userAPI.updateMe(form)
      setUser(res.data.user)
      toast.success('Profile updated!')
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setSaving(false) }
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    if (pwForm.newPassword !== pwForm.confirmPassword) return toast.error('Passwords do not match')
    if (pwForm.newPassword.length < 6) return toast.error('Password must be at least 6 characters')
    setSaving(true)
    try {
      await authAPI.changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword })
      toast.success('Password changed!')
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setChangePw(false)
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setSaving(false) }
  }

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in max-w-xl">
      <h1 className="app-page-title">My Profile</h1>

      <div className="app-panel flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-green-600/25 border-2 border-green-500/40 flex items-center justify-center shrink-0">
          <span className="text-green-400 font-display font-bold text-2xl">{user?.name?.[0]?.toUpperCase()}</span>
        </div>
        <div className="min-w-0">
          <p className="font-display font-bold text-lg text-white truncate">{user?.name}</p>
          <p className="text-sm text-zinc-500 capitalize truncate">{user?.role} • {user?.phone}</p>
          <div className="flex flex-wrap gap-2 mt-2">
            {user?.isPhoneVerified && <span className="badge-green text-xs">✓ Phone verified</span>}
            {user?.isEmailVerified && <span className="badge-blue text-xs">✓ Email verified</span>}
          </div>
        </div>
      </div>

      <div className="app-panel">
        <h3 className="app-section-title flex items-center gap-2"><RiUserLine className="text-green-400 shrink-0" /> Personal Information</h3>
        <form onSubmit={handleSave} className="space-y-4">
          <div><label className="label text-zinc-300">Full Name</label><input className="w-full px-4 py-2.5 border border-white/15 rounded-xl text-sm bg-zinc-900/90 text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-green-500" value={form.name} onChange={set('name')} /></div>
          <div><label className="label text-zinc-300">Email</label><input className="w-full px-4 py-2.5 border border-white/15 rounded-xl text-sm bg-zinc-900/90 text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-green-500" type="email" value={form.email} onChange={set('email')} placeholder="your@email.com" /></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="label text-zinc-300">State</label><input className="w-full px-4 py-2.5 border border-white/15 rounded-xl text-sm bg-zinc-900/90 text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-green-500" value={form.state} onChange={set('state')} placeholder="Maharashtra" /></div>
            <div><label className="label text-zinc-300">District</label><input className="w-full px-4 py-2.5 border border-white/15 rounded-xl text-sm bg-zinc-900/90 text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-green-500" value={form.district} onChange={set('district')} placeholder="Pune" /></div>
          </div>
          <div><label className="label text-zinc-300">Preferred Language</label>
            <select className="app-select w-full" value={form.lang} onChange={set('lang')}>
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
          </div>
          <button type="submit" className="btn-primary w-full" disabled={saving}>
            {saving ? <Spinner size={16} /> : <><RiSaveLine size={16} /> Save Changes</>}
          </button>
        </form>
      </div>

      <div className="app-panel">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h3 className="app-section-title flex items-center gap-2 mb-0"><RiLockLine className="text-green-400 shrink-0" /> Password</h3>
          <button type="button" className="app-btn-ghost text-sm self-start sm:self-center" onClick={() => setChangePw(!changePw)}>
            {changePw ? 'Cancel' : 'Change'}
          </button>
        </div>
        {changePw && (
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div><label className="label text-zinc-300">Current Password</label><input className="w-full px-4 py-2.5 border border-white/15 rounded-xl text-sm bg-zinc-900/90 text-white focus:outline-none focus:ring-2 focus:ring-green-500" type="password" value={pwForm.currentPassword} onChange={setPw('currentPassword')} required /></div>
            <div><label className="label text-zinc-300">New Password</label><input className="w-full px-4 py-2.5 border border-white/15 rounded-xl text-sm bg-zinc-900/90 text-white focus:outline-none focus:ring-2 focus:ring-green-500" type="password" value={pwForm.newPassword} onChange={setPw('newPassword')} placeholder="Min. 6 characters" required /></div>
            <div><label className="label text-zinc-300">Confirm New Password</label><input className="w-full px-4 py-2.5 border border-white/15 rounded-xl text-sm bg-zinc-900/90 text-white focus:outline-none focus:ring-2 focus:ring-green-500" type="password" value={pwForm.confirmPassword} onChange={setPw('confirmPassword')} required /></div>
            <button type="submit" className="btn-primary w-full" disabled={saving}>{saving ? <Spinner size={16} /> : 'Update Password'}</button>
          </form>
        )}
      </div>
    </div>
  )
}
export default ProfilePage
