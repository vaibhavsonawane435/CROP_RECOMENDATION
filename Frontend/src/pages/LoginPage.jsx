import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { GiWheat } from 'react-icons/gi'
import { RiEyeLine, RiEyeOffLine } from 'react-icons/ri'
import useAuthStore from '../store/authStore'
import { Spinner } from '../components/ui'
import toast from 'react-hot-toast'
import { getErrMsg } from '../utils/helpers'

export default function LoginPage() {
  const [mode, setMode]         = useState('password') // 'password' | 'otp'
  const [step, setStep]         = useState(1)          // OTP: 1=phone, 2=enter otp
  const [phone, setPhone]       = useState('')
  const [password, setPassword] = useState('')
  const [otp, setOtp]           = useState('')
  const [showPw, setShowPw]     = useState(false)
  const [loading, setLoading]   = useState(false)

  const { login, loginOTP, sendOTP } = useAuthStore()
  const navigate = useNavigate()

  const handlePasswordLogin = async (e) => {
    e.preventDefault()
    if (!phone || !password) return toast.error('Enter phone and password')
    setLoading(true)
    try {
      await login(phone, password)
      toast.success('Welcome back!')
      navigate('/dashboard')
    } catch (err) {
      toast.error(getErrMsg(err))
    } finally {
      setLoading(false)
    }
  }

  const handleSendOTP = async (e) => {
    e.preventDefault()
    if (!phone) return toast.error('Enter your phone number')
    setLoading(true)
    try {
      await sendOTP(phone, 'login')
      setStep(2)
      toast.success('OTP sent!')
    } catch (err) {
      toast.error(getErrMsg(err))
    } finally {
      setLoading(false)
    }
  }

  const handleOTPLogin = async (e) => {
    e.preventDefault()
    if (!otp) return toast.error('Enter the OTP')
    setLoading(true)
    try {
      await loginOTP(phone, otp)
      toast.success('Welcome back!')
      navigate('/dashboard')
    } catch (err) {
      toast.error(getErrMsg(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-black via-zinc-950 to-green-950/30" />
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_top_right,rgba(34,197,94,0.15),transparent_38%),radial-gradient(circle_at_bottom_left,rgba(34,197,94,0.1),transparent_35%)]" />

      <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md animate-slide-up">
          <div className="flex items-center justify-center gap-3 mb-7">
            <div className="bg-green-600 p-2.5 rounded-xl">
              <GiWheat className="text-2xl text-white" />
            </div>
            <div>
              <h1 className="font-display font-bold text-2xl text-white">Farmer Connect</h1>
              <p className="text-xs text-zinc-500">Smart Farming Platform</p>
            </div>
          </div>

          <div className="app-panel">
            <h2 className="font-display font-bold text-xl text-white mb-1">Welcome back</h2>
            <p className="text-sm text-zinc-400 mb-6">Sign in to your account</p>

            <div className="flex gap-1 bg-black/40 border border-white/10 p-1 rounded-xl mb-6">
              {['password', 'otp'].map((m) => (
                <button
                  type="button"
                  key={m}
                  onClick={() => { setMode(m); setStep(1); setOtp('') }}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                    mode === m ? 'bg-green-600 text-white shadow-green' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {m === 'password' ? 'Password' : 'OTP Login'}
                </button>
              ))}
            </div>

            {mode === 'password' && (
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div>
                  <label className="label-app">Phone Number</label>
                  <input
                    className="input-app"
                    type="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210"
                  />
                </div>
                <div>
                  <label className="label-app">Password</label>
                  <div className="relative">
                    <input
                      className="input-app pr-10"
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                      onClick={() => setShowPw(!showPw)}
                    >
                      {showPw ? <RiEyeOffLine /> : <RiEyeLine />}
                    </button>
                  </div>
                </div>
                <div className="flex justify-end">
                  <Link to="/forgot-password" className="text-xs text-green-400 hover:underline">Forgot password?</Link>
                </div>
                <button type="submit" className="btn-primary w-full" disabled={loading}>
                  {loading ? <Spinner size={18} /> : 'Sign In'}
                </button>
              </form>
            )}

            {mode === 'otp' && step === 1 && (
              <form onSubmit={handleSendOTP} className="space-y-4">
                <div>
                  <label className="label-app">Phone Number</label>
                  <input
                    className="input-app"
                    type="tel"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="9876543210"
                  />
                </div>
                <button type="submit" className="btn-primary w-full" disabled={loading}>
                  {loading ? <Spinner size={18} /> : 'Send OTP'}
                </button>
              </form>
            )}

            {mode === 'otp' && step === 2 && (
              <form onSubmit={handleOTPLogin} className="space-y-4">
                <p className="text-sm text-zinc-300 bg-green-500/10 border border-green-500/25 p-3 rounded-xl">
                  OTP sent to <strong>+91 {phone}</strong>
                </p>
                <div>
                  <label className="label-app">Enter OTP</label>
                  <input
                    className="input-app text-center text-xl font-mono tracking-[0.45em]"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="------"
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button type="button" className="app-btn-outline flex-1" onClick={() => setStep(1)}>
                    Change Number
                  </button>
                  <button type="submit" className="btn-primary flex-1" disabled={loading}>
                    {loading ? <Spinner size={18} /> : 'Verify & Login'}
                  </button>
                </div>
                <button
                  type="button"
                  className="text-xs text-green-400 hover:underline w-full text-center"
                  onClick={handleSendOTP}
                >
                  Resend OTP
                </button>
              </form>
            )}

            <p className="text-center text-sm text-zinc-400 mt-6">
              New to Farmer Connect?{' '}
              <Link to="/register" className="text-green-400 font-medium hover:underline">
                Create account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
