import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GiWheat } from 'react-icons/gi'
import { RiEyeLine, RiEyeOffLine, RiCheckLine } from 'react-icons/ri'
import useAuthStore from '../store/authStore'
import { Spinner } from '../components/ui'
import { LANGUAGES } from '../utils/helpers'
import toast from 'react-hot-toast'
import { getErrMsg } from '../utils/helpers'

const STEPS = ['Verify Phone', 'Enter OTP', 'Complete Profile']

export default function RegisterPage() {
  const [step, setStep]                     = useState(0)
  const [phone, setPhone]                   = useState('')
  const [otp, setOtp]                       = useState('')
  const [verificationToken, setVerToken]    = useState('')
  const [showPw, setShowPw]                 = useState(false)
  const [loading, setLoading]               = useState(false)
  const [form, setForm] = useState({
    name: '', password: '', confirmPassword: '',
    role: 'farmer', district: '', state: '', lang: 'en', email: '',
  })

  const { sendOTP, verifyOTP, register } = useAuthStore()
  const navigate = useNavigate()

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  // Step 0 — send OTP
  const handleSendOTP = async (e) => {
    e.preventDefault()
    if (phone.length !== 10) return toast.error('Enter a valid 10-digit mobile number')
    setLoading(true)
    try {
      await sendOTP(phone, 'phone_verification')
      setStep(1)
      toast.success('OTP sent to your phone!')
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setLoading(false) }
  }

  // Step 1 — verify OTP
  const handleVerifyOTP = async (e) => {
    e.preventDefault()
    if (otp.length !== 6) return toast.error('Enter the 6-digit OTP')
    setLoading(true)
    try {
      const res = await verifyOTP(phone, otp, 'phone_verification')
      setVerToken(res.verificationToken)
      setStep(2)
      toast.success('Phone verified!')
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setLoading(false) }
  }

  // Step 2 — register
  const handleRegister = async (e) => {
    e.preventDefault()
    if (!form.name || !form.password) return toast.error('Name and password are required')
    if (form.password !== form.confirmPassword) return toast.error('Passwords do not match')
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters')
    setLoading(true)
    try {
      await register({
        verificationToken,
        name: form.name,
        password: form.password,
        role: form.role,
        district: form.district,
        state: form.state,
        lang: form.lang,
        email: form.email || undefined,
      })
      toast.success('Welcome to Farmer Connect! 🌾')
      navigate('/dashboard')
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-black via-zinc-950 to-green-950/30" />
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_top_left,rgba(34,197,94,0.15),transparent_38%),radial-gradient(circle_at_bottom_right,rgba(34,197,94,0.1),transparent_35%)]" />

      <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md animate-slide-up">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="bg-green-600 p-2.5 rounded-xl">
              <GiWheat className="text-xl text-white" />
            </div>
            <span className="font-display font-bold text-xl text-white">Farmer Connect</span>
          </div>

          <div className="flex items-center justify-center gap-1.5 mb-6 overflow-x-auto scrollbar-hide">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center gap-1.5 shrink-0">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  i < step ? 'bg-green-600 text-white' :
                  i === step ? 'bg-green-600 text-white ring-2 ring-green-500/30' :
                  'bg-zinc-800 text-zinc-500 border border-white/10'
                }`}>
                  {i < step ? <RiCheckLine size={14} /> : i + 1}
                </div>
                <span className={`text-[11px] font-medium hidden sm:block ${i === step ? 'text-green-400' : 'text-zinc-500'}`}>
                  {s}
                </span>
                {i < STEPS.length - 1 && (
                  <div className={`w-6 h-0.5 ${i < step ? 'bg-green-500' : 'bg-zinc-700'}`} />
                )}
              </div>
            ))}
          </div>

          <div className="app-panel">
            {step === 0 && (
              <form onSubmit={handleSendOTP} className="space-y-5">
                <div>
                  <h2 className="font-display font-bold text-xl text-white mb-1">Create your account</h2>
                  <p className="text-sm text-zinc-400">Start with your mobile number</p>
                </div>
                <div>
                  <label className="label-app">Mobile Number *</label>
                  <div className="flex">
                    <span className="flex items-center px-3 bg-zinc-900/90 border border-r-0 border-white/15 rounded-l-xl text-sm text-zinc-400">+91</span>
                    <input
                      className="input-app rounded-l-none"
                      type="tel"
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="9876543210"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="label-app">I am a</label>
                  <div className="grid grid-cols-2 gap-3">
                    {['farmer', 'buyer'].map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, role: r }))}
                        className={`p-3 rounded-xl border text-sm font-medium capitalize transition-all ${
                          form.role === r
                            ? 'border-green-500 bg-green-500/10 text-green-300'
                            : 'border-white/15 text-zinc-300 hover:border-zinc-500'
                        }`}
                      >
                        {r === 'farmer' ? 'Farmer' : 'Buyer'}
                      </button>
                    ))}
                  </div>
                </div>
                <button type="submit" className="btn-primary w-full" disabled={loading}>
                  {loading ? <Spinner size={18} /> : 'Send OTP'}
                </button>
                <p className="text-center text-sm text-zinc-400">
                  Already have an account?{' '}
                  <Link to="/login" className="text-green-400 font-medium hover:underline">Sign in</Link>
                </p>
              </form>
            )}

            {step === 1 && (
              <form onSubmit={handleVerifyOTP} className="space-y-5">
                <div>
                  <h2 className="font-display font-bold text-xl text-white mb-1">Verify your phone</h2>
                  <p className="text-sm text-zinc-400">
                    Enter the 6-digit OTP sent to <strong className="text-zinc-200">+91 {phone}</strong>
                  </p>
                </div>
                <div>
                  <label className="label-app">OTP</label>
                  <input
                    className="input-app text-center text-2xl font-mono tracking-[0.5em] h-14"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="------"
                    autoFocus
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button type="button" className="app-btn-outline flex-1" onClick={() => { setStep(0); setOtp('') }}>
                    Back
                  </button>
                  <button type="submit" className="btn-primary flex-1" disabled={loading || otp.length < 6}>
                    {loading ? <Spinner size={18} /> : 'Verify OTP'}
                  </button>
                </div>
                <button type="button" className="text-xs text-green-400 hover:underline w-full text-center" onClick={handleSendOTP}>
                  Didn't receive OTP? Resend
                </button>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <h2 className="font-display font-bold text-xl text-white mb-1">Complete your profile</h2>
                  <p className="text-sm text-zinc-400">Tell us about yourself</p>
                </div>

                <div>
                  <label className="label-app">Full Name *</label>
                  <input className="input-app" value={form.name} onChange={set('name')} placeholder="Ravi Kumar" required />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="label-app">State</label>
                    <input className="input-app" value={form.state} onChange={set('state')} placeholder="Maharashtra" />
                  </div>
                  <div>
                    <label className="label-app">District</label>
                    <input className="input-app" value={form.district} onChange={set('district')} placeholder="Pune" />
                  </div>
                </div>

                <div>
                  <label className="label-app">Preferred Language</label>
                  <select className="select-app" value={form.lang} onChange={set('lang')}>
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>{l.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="label-app">Email (optional)</label>
                  <input className="input-app" type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" />
                </div>

                <div>
                  <label className="label-app">Password *</label>
                  <div className="relative">
                    <input
                      className="input-app pr-10"
                      type={showPw ? 'text' : 'password'}
                      value={form.password}
                      onChange={set('password')}
                      placeholder="Min. 6 characters"
                      required
                    />
                    <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white" onClick={() => setShowPw(!showPw)}>
                      {showPw ? <RiEyeOffLine /> : <RiEyeLine />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="label-app">Confirm Password *</label>
                  <input
                    className="input-app"
                    type="password"
                    value={form.confirmPassword}
                    onChange={set('confirmPassword')}
                    placeholder="Re-enter password"
                    required
                  />
                </div>

                <button type="submit" className="btn-primary w-full mt-2" disabled={loading}>
                  {loading ? <Spinner size={18} /> : 'Create Account'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
