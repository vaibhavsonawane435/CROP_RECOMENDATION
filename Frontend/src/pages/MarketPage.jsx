import { useState, useEffect } from 'react'
import { RiStore2Line, RiRefreshLine, RiWifiLine } from 'react-icons/ri'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { marketAPI } from '../api/services'
import { PageLoader, EmptyState, Spinner } from '../components/ui'
import { fmt, getErrMsg } from '../utils/helpers'
import toast from 'react-hot-toast'

const INDIAN_STATES = [
  "Maharashtra", "Uttar Pradesh", "Punjab", "Madhya Pradesh",
  "Rajasthan", "Karnataka", "Gujarat", "Andhra Pradesh",
  "Tamil Nadu", "West Bengal", "Bihar", "Haryana",
]

export default function MarketPage() {
  const [prices,       setPrices]       = useState([])
  const [livePrices,   setLivePrices]   = useState([])
  const [commodities,  setCommodities]  = useState([])
  const [selected,     setSelected]     = useState('')
  const [trend,        setTrend]        = useState([])
  const [search,       setSearch]       = useState('')
  const [stateFilter,  setStateFilter]  = useState('Maharashtra')
  const [distFilter,   setDistFilter]   = useState('')
  const [loading,      setLoading]      = useState(true)
  const [liveLoading,  setLiveLoading]  = useState(false)
  const [activeTab,    setActiveTab]    = useState('db') // 'db' | 'live'

  useEffect(() => {
    fetchDBPrices()
    marketAPI.getCommodities()
      .then((r) => setCommodities(r.data.commodities || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!selected) return
    marketAPI.getTrend(selected, { days: 30 })
      .then((r) => setTrend(r.data.trend || []))
      .catch(() => {})
  }, [selected])

  const fetchDBPrices = async () => {
    setLoading(true)
    try {
      const res = await marketAPI.getPrices({ limit: 50 })
      setPrices(res.data.docs || [])
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setLoading(false) }
  }

  const fetchLivePrices = async () => {
    if (!stateFilter) return toast.error('Please select a state first')
    setLiveLoading(true)
    setActiveTab('live')
    try {
      const params = { state: stateFilter }
      if (distFilter) params.district = distFilter
      if (search)     params.commodity = search
      const res = await marketAPI.getLive(params)
      setLivePrices(res.data.prices || [])
      if (res.data.count === 0) toast('No live data for this location today', { icon: 'ℹ️' })
      else toast.success(`${res.data.count} live prices fetched`)
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setLiveLoading(false) }
  }

  const displayPrices = activeTab === 'live' ? livePrices : prices
  const filtered = displayPrices.filter((p) => {
    if (!search) return true
    const s = search.toLowerCase()
    const commodity = activeTab === 'live' ? p.commodity : p.commodity
    return commodity?.toLowerCase().includes(s)
  })

  if (loading) return (
    <div className="flex items-center justify-center min-h-[40vh]"><PageLoader /></div>
  )

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in">
      <div className="app-toolbar">
        <h1 className="app-page-title">Market Prices</h1>
        <button type="button" className="app-btn-ghost text-sm self-start sm:self-center" onClick={fetchDBPrices}>
          <RiRefreshLine size={15} /> Refresh
        </button>
      </div>

      <div className="app-panel space-y-3">
        <p className="text-sm font-medium text-white">Fetch live prices from Agmarknet</p>
        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
          <select
            className="app-select flex-1 min-w-0 sm:min-w-[10rem]"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
          >
            <option value="">Select State</option>
            {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <input
            className="flex-1 min-w-0 sm:min-w-[8rem] px-4 py-2.5 rounded-xl text-sm border border-white/15 bg-zinc-900/90 text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-green-500"
            placeholder="District (optional)"
            value={distFilter}
            onChange={(e) => setDistFilter(e.target.value)}
          />
          <input
            className="flex-1 min-w-0 sm:min-w-[8rem] px-4 py-2.5 rounded-xl text-sm border border-white/15 bg-zinc-900/90 text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-green-500"
            placeholder="Commodity (optional)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            type="button"
            className="btn-primary w-full sm:w-auto justify-center shrink-0"
            onClick={fetchLivePrices}
            disabled={liveLoading}
          >
            {liveLoading ? <Spinner size={16} /> : <><RiWifiLine size={16} /> Fetch Live</>}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto scrollbar-hide -mx-1 px-1">
        <div className="flex gap-1 bg-black/40 border border-white/10 p-1 rounded-xl w-fit min-w-0">
          <button
            type="button"
            onClick={() => setActiveTab('db')}
            className={`px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'db' ? 'bg-green-600 text-white shadow-green' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Stored ({prices.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('live')}
            className={`px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'live' ? 'bg-green-600 text-white shadow-green' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Live API ({livePrices.length})
          </button>
        </div>
      </div>

      {/* Trend chart */}
      {selected && trend.length > 0 && (
        <div className="app-panel">
          <h3 className="app-section-title capitalize">{selected} — 30 day trend (₹/quintal)</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" />
              <XAxis dataKey="_id" tick={{ fontSize: 11, fill: '#a1a1aa' }} tickFormatter={(d) => d?.slice(5)} stroke="#52525b" />
              <YAxis tick={{ fontSize: 11, fill: '#a1a1aa' }} tickFormatter={(v) => `₹${v}`} stroke="#52525b" />
              <Tooltip formatter={(v) => [`₹${fmt.number(v)}`, 'Modal Price']} contentStyle={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }} />
              <Line type="monotone" dataKey="avgModal" stroke="#4ade80" strokeWidth={2} dot={false} name="Modal" />
              <Line type="monotone" dataKey="avgMax"   stroke="#86efac" strokeWidth={1.5} dot={false} name="Max" strokeDasharray="4 4" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Commodity quick filter */}
      {commodities.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setSelected('')}
            className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
              !selected ? 'bg-green-600 text-white border-green-600' : 'border-white/15 text-zinc-400 hover:border-green-500/40 hover:text-green-400'
            }`}
          >
            All
          </button>
          {commodities.slice(0, 12).map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setSelected(selected === c ? '' : c)}
              className={`text-xs px-3 py-1.5 rounded-full border capitalize transition-all ${
                selected === c ? 'bg-green-600 text-white border-green-600' : 'border-white/15 text-zinc-400 hover:border-green-500/40 hover:text-green-400'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {/* Prices table */}
      {filtered.length === 0 ? (
        <div className="app-panel">
          <EmptyState
            variant="dark"
            icon={RiStore2Line}
            title={activeTab === 'live' ? 'No live prices fetched' : 'No price data in DB'}
            description={activeTab === 'live'
              ? 'Use Fetch Live with a state selected to load today\'s prices from Agmarknet'
              : 'Select a state and tap Fetch Live to sync prices from Agmarknet'
            }
            action={
              <button type="button" className="btn-primary" onClick={fetchLivePrices} disabled={liveLoading}>
                {liveLoading ? <Spinner size={16} /> : <><RiWifiLine size={16} /> Fetch live prices</>}
              </button>
            }
          />
        </div>
      ) : (
        <div className="app-panel-flush">
          {activeTab === 'live' && (
            <div className="px-4 py-2.5 bg-green-500/10 border-b border-white/10 text-xs text-green-400 font-medium flex items-center gap-2">
              <RiWifiLine size={13} />
              Live data — {stateFilter}{distFilter ? `, ${distFilter}` : ''}
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead>
                <tr className="bg-black/40 border-b border-white/10 text-left">
                  {activeTab === 'live'
                    ? ['Commodity','Variety','Market','District','Min','Max','Modal','Date'].map((h) => (
                        <th key={h} className="px-3 sm:px-4 py-3 text-xs font-semibold text-zinc-500 uppercase">{h}</th>
                      ))
                    : ['Commodity','Market','Min','Max','Modal','Unit','Date'].map((h) => (
                        <th key={h} className="px-3 sm:px-4 py-3 text-xs font-semibold text-zinc-500 uppercase">{h}</th>
                      ))
                  }
                </tr>
              </thead>
              <tbody>
                {filtered.map((p, i) => (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/[0.03]">
                    {activeTab === 'live' ? (
                      <>
                        <td className="px-3 sm:px-4 py-3 font-medium capitalize text-white">{p.commodity}</td>
                        <td className="px-3 sm:px-4 py-3 text-zinc-500">{p.variety || '—'}</td>
                        <td className="px-3 sm:px-4 py-3 text-zinc-300">{p.market}</td>
                        <td className="px-3 sm:px-4 py-3 text-zinc-500">{p.district}</td>
                        <td className="px-3 sm:px-4 py-3 text-zinc-300 whitespace-nowrap">{fmt.currency(p.minPrice)}</td>
                        <td className="px-3 sm:px-4 py-3 text-zinc-300 whitespace-nowrap">{fmt.currency(p.maxPrice)}</td>
                        <td className="px-3 sm:px-4 py-3 font-bold text-green-400 whitespace-nowrap">{fmt.currency(p.modalPrice)}</td>
                        <td className="px-3 sm:px-4 py-3 text-zinc-500 whitespace-nowrap">{p.date}</td>
                      </>
                    ) : (
                      <>
                        <td className="px-3 sm:px-4 py-3 font-medium capitalize text-white">{p.commodity}</td>
                        <td className="px-3 sm:px-4 py-3 text-zinc-300">{p.market?.name || '—'}</td>
                        <td className="px-3 sm:px-4 py-3 text-zinc-300 whitespace-nowrap">{fmt.currency(p.minPrice)}</td>
                        <td className="px-3 sm:px-4 py-3 text-zinc-300 whitespace-nowrap">{fmt.currency(p.maxPrice)}</td>
                        <td className="px-3 sm:px-4 py-3 font-bold text-green-400 whitespace-nowrap">{fmt.currency(p.modalPrice)}</td>
                        <td className="px-3 sm:px-4 py-3 text-zinc-500">/{p.unit}</td>
                        <td className="px-3 sm:px-4 py-3 text-zinc-500 whitespace-nowrap">{fmt.date(p.date)}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
