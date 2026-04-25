import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  RiRobot2Line, RiMoneyDollarCircleLine, RiStore2Line,
  RiToolsLine, RiCloudyLine, RiArrowRightLine, RiMapPinLine,
} from 'react-icons/ri'
import { GiWheat } from 'react-icons/gi'
import useAuthStore from '../store/authStore'
import { financeAPI, weatherAPI, marketAPI } from '../api/services'
import { StatCard, PageLoader } from '../components/ui'
import { fmt } from '../utils/helpers'

const QUICK_LINKS = [
  { to: '/ai-advisor', icon: RiRobot2Line,            label: 'AI Advisor',  accent: 'hover:border-blue-500/50 hover:bg-blue-500/10' },
  { to: '/market',     icon: RiStore2Line,            label: 'Market',      accent: 'hover:border-yellow-500/50 hover:bg-yellow-500/10' },
  { to: '/equipment',  icon: RiToolsLine,             label: 'Equipment',   accent: 'hover:border-amber-600/50 hover:bg-amber-500/10' },
  { to: '/finance',    icon: RiMoneyDollarCircleLine,  label: 'Finance',     accent: 'hover:border-green-500/50 hover:bg-green-500/10' },
  { to: '/land',       icon: RiMapPinLine,             label: 'Land',        accent: 'hover:border-earth-400/50 hover:bg-earth-900/30' },
]

const panelClass =
  'rounded-2xl border border-white/10 bg-zinc-900/50 backdrop-blur-sm p-4 sm:p-5 shadow-[0_4px_24px_rgba(0,0,0,0.35)]'

export default function DashboardPage() {
  const { user } = useAuthStore()
  const [summary,  setSummary]  = useState(null)
  const [weather,  setWeather]  = useState(null)
  const [prices,   setPrices]   = useState([])
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [summaryRes, pricesRes] = await Promise.allSettled([
          financeAPI.getSummary({ year: new Date().getFullYear() }),
          marketAPI.getPrices({ limit: 5 }),
        ])
        if (summaryRes.status === 'fulfilled') setSummary(summaryRes.value.data.summary)
        if (pricesRes.status  === 'fulfilled') setPrices(pricesRes.value.data.docs || [])

        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            async ({ coords }) => {
              try {
                const w = await weatherAPI.getCurrent({ latitude: coords.latitude, longitude: coords.longitude })
                setWeather(w.data.weather)
              } catch (_) {}
            },
            () => {}
          )
        }
      } catch (_) {}
      finally { setLoading(false) }
    }
    fetchAll()
  }, [])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <PageLoader />
      </div>
    )
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in">

      {/* Hero — aligned with landing (dark + green gradient + wheat) */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/10 bg-black min-h-[140px] sm:min-h-[160px]">
        <div
          className="absolute inset-0 opacity-30 bg-[url('data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%2316a34a\' fill-opacity=\'0.12\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')]"
          aria-hidden
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-zinc-950/90 to-green-900/35" />
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-32 h-32 sm:w-44 sm:h-44 opacity-[0.07] pointer-events-none">
          <GiWheat className="w-full h-full text-white" />
        </div>
        <div className="relative z-10 p-5 sm:p-7 lg:p-8">
          <p className="text-green-400/90 text-xs sm:text-sm font-medium tracking-wide uppercase">{greeting}</p>
          <h1 className="font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-white mt-1 leading-tight">
            {user?.name || 'Farmer'}
            <span className="text-green-400"> — your farm hub</span>
          </h1>
          <p className="text-zinc-400 text-sm sm:text-base mt-2 max-w-xl">
            {user?.district && user?.state
              ? `${user.district}, ${user.state}`
              : 'Complete your profile for location-based crop advice and weather.'}
          </p>
        </div>
      </div>

      {/* Quick access — 2 cols phone, 3 tablet, 6 desktop */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-3 sm:mb-4">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-white">Quick access</h2>
          <span className="text-xs text-zinc-500 hidden sm:inline">Jump to a tool</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
          {QUICK_LINKS.map(({ to, icon: Icon, label, accent }) => (
            <Link
              key={to}
              to={to}
              className={`
                group flex flex-col items-center justify-center gap-2 sm:gap-2.5
                min-h-[88px] sm:min-h-[100px] px-2 py-3 rounded-2xl border border-white/10
                bg-zinc-900/40 backdrop-blur-sm text-zinc-200 transition-all duration-200
                active:scale-[0.98] ${accent}
              `}
            >
              <span className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-green-400 group-hover:text-green-300 group-hover:border-green-500/30 transition-colors">
                <Icon size={22} className="sm:w-[22px] sm:h-[22px]" />
              </span>
              <span className="text-[11px] sm:text-xs font-medium text-center leading-tight text-zinc-300 group-hover:text-white transition-colors">
                {label}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section>
        <h2 className="font-display text-lg sm:text-xl font-semibold text-white mb-3 sm:mb-4">Overview</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
          <StatCard
            variant="dark"
            label="AI advisor"
            value="24/7"
            sub="Crop help always available"
            icon={RiRobot2Line}
            color="blue"
          />
          <StatCard
            variant="dark"
            label="Net profit (this year)"
            value={summary ? fmt.currency(summary.netProfit) : '—'}
            sub={summary ? `Income ${fmt.currency(summary.totalIncome)}` : 'Finance data loading…'}
            icon={RiMoneyDollarCircleLine}
            color={summary?.netProfit >= 0 ? 'green' : 'red'}
          />
          <StatCard
            variant="dark"
            className="sm:col-span-2 xl:col-span-1"
            label="Weather"
            value={weather ? `${Math.round(weather.current?.temperature)}°C` : '—'}
            sub={weather?.current?.condition || 'Allow location for live weather'}
            icon={RiCloudyLine}
            color="blue"
          />
        </div>
      </section>

      {/* Market */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5">
        <div className={panelClass}>
          <div className="flex items-center justify-between gap-3 mb-4">
            <h3 className="font-display text-base sm:text-lg font-semibold text-white mb-0">Market prices</h3>
            <Link
              to="/market"
              className="text-xs sm:text-sm text-green-400 hover:text-green-300 flex items-center gap-1 shrink-0 font-medium"
            >
              View all <RiArrowRightLine size={14} />
            </Link>
          </div>
          {prices.length === 0 ? (
            <div className="text-center py-8 sm:py-10">
              <RiStore2Line size={40} className="text-zinc-600 mx-auto mb-3" />
              <p className="text-sm text-zinc-400">No price data yet</p>
            </div>
          ) : (
            <ul className="space-y-0 divide-y divide-white/5">
              {prices.map((p) => (
                <li key={p._id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                  <div className="min-w-0">
                    <p className="font-medium text-sm sm:text-base text-white capitalize truncate">{p.commodity}</p>
                    <p className="text-xs text-zinc-500 truncate">
                      {p.market?.name || 'N/A'} · per {p.unit}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold text-green-400 text-sm sm:text-base">{fmt.currency(p.modalPrice)}</p>
                    <p className="text-[11px] text-zinc-500">
                      {fmt.currency(p.minPrice)}–{fmt.currency(p.maxPrice)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {summary && summary.totalIncome > 0 && (
        <div className={panelClass}>
          <h3 className="font-display text-base sm:text-lg font-semibold text-white mb-4">Financial overview</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-4 mb-5">
            <div className="text-center rounded-xl bg-black/30 border border-white/5 py-4 px-3">
              <p className="text-xs text-zinc-500 mb-1 uppercase tracking-wide">Total income</p>
              <p className="font-display font-bold text-green-400 text-lg sm:text-xl">{fmt.currency(summary.totalIncome)}</p>
            </div>
            <div className="text-center rounded-xl bg-black/30 border border-white/5 py-4 px-3">
              <p className="text-xs text-zinc-500 mb-1 uppercase tracking-wide">Total expense</p>
              <p className="font-display font-bold text-red-400 text-lg sm:text-xl">{fmt.currency(summary.totalExpense)}</p>
            </div>
            <div className="text-center rounded-xl bg-black/30 border border-white/5 py-4 px-3">
              <p className="text-xs text-zinc-500 mb-1 uppercase tracking-wide">Net profit</p>
              <p className={`font-display font-bold text-lg sm:text-xl ${summary.netProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {fmt.currency(summary.netProfit)}
              </p>
            </div>
          </div>
          <Link
            to="/finance"
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-white/20 text-white font-medium text-sm hover:bg-white/10 transition-colors"
          >
            Detailed finance report <RiArrowRightLine size={16} />
          </Link>
        </div>
      )}

    </div>
  )
}
