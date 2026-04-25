// WeatherPage.jsx
import { useState, useEffect } from 'react'
import { RiCloudyLine, RiTempHotLine, RiWindyLine, RiDropLine } from 'react-icons/ri'
import { weatherAPI } from '../api/services'
import { PageLoader } from '../components/ui'
import { fmt } from '../utils/helpers'

export function WeatherPage() {
  const [weather,  setWeather]  = useState(null)
  const [forecast, setForecast] = useState([])
  const [alerts,   setAlerts]   = useState([])
  const [loading,  setLoading]  = useState(true)
  const [coords,   setCoords]   = useState(null)
  const [error,    setError]    = useState('')

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      ({ coords: c }) => setCoords({ lat: c.latitude, lng: c.longitude }),
      () => setError('Location access denied. Enable location to see weather.')
    )
    weatherAPI.getAlerts().then((r) => setAlerts(r.data.alerts || [])).catch(() => {})
  }, [])

  useEffect(() => {
    if (!coords) return
    const { lat, lng } = coords
    Promise.all([
      weatherAPI.getCurrent({ latitude: lat, longitude: lng }),
      weatherAPI.getForecast({ latitude: lat, longitude: lng }),
    ]).then(([w, f]) => {
      setWeather(w.data.weather)
      setForecast(f.data.forecast || [])
    }).catch(() => {}).finally(() => setLoading(false))
  }, [coords])

  if (loading && !error) return (
    <div className="flex items-center justify-center min-h-[40vh]"><PageLoader /></div>
  )

  const WEATHER_ICONS = { sunny: '☀️', clear: '☀️', cloud: '☁️', rain: '🌧️', storm: '⛈️', fog: '🌫️', snow: '❄️', wind: '💨' }
  const getIcon = (cond) => {
    const c = (cond || '').toLowerCase()
    if (c.includes('rain') || c.includes('drizzle')) return '🌧️'
    if (c.includes('storm') || c.includes('thunder')) return '⛈️'
    if (c.includes('cloud')) return '☁️'
    if (c.includes('fog') || c.includes('mist'))  return '🌫️'
    if (c.includes('snow')) return '❄️'
    return '☀️'
  }

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in">
      <h1 className="app-page-title">Weather</h1>

      {error && (
        <div className="app-panel border-amber-500/30 bg-amber-500/10 text-amber-200 text-sm">{error}</div>
      )}

      {weather && (
        <>
          <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-900 via-blue-950 to-green-900/40 text-white p-5 sm:p-6">
            <div className="absolute right-4 top-4 text-7xl opacity-20">{getIcon(weather.current?.condition)}</div>
            <p className="text-zinc-400 text-sm mb-1">{weather.city}</p>
            <div className="flex flex-wrap items-end gap-4">
              <span className="text-5xl sm:text-6xl font-display font-bold">{Math.round(weather.current?.temperature)}°</span>
              <div>
                <p className="capitalize text-green-400">{weather.current?.condition}</p>
                <p className="text-zinc-400 text-sm">Feels like {Math.round(weather.current?.feelsLike)}°C</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 sm:gap-6 mt-4 text-sm text-zinc-300">
              <span className="flex items-center gap-1"><RiDropLine /> {weather.current?.humidity}%</span>
              <span className="flex items-center gap-1"><RiWindyLine /> {Math.round(weather.current?.windSpeed)} km/h</span>
              <span className="flex items-center gap-1"><RiTempHotLine /> UV: {weather.current?.uvIndex || 'N/A'}</span>
            </div>
          </div>

          {/* Forecast */}
          {forecast.length > 0 && (
            <div className="app-panel">
              <h3 className="app-section-title">7-Day Forecast</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                {forecast.slice(0, 7).map((day, i) => (
                  <div key={i} className="flex flex-col items-center gap-1 p-2 sm:p-2.5 rounded-xl bg-black/30 border border-white/10 text-sm">
                    <p className="text-[10px] sm:text-xs text-zinc-500 font-medium">
                      {new Date(day.date).toLocaleDateString('en', { weekday: 'short' })}
                    </p>
                    <span className="text-xl sm:text-2xl">{getIcon(day.condition)}</span>
                    <p className="font-semibold text-white">{Math.round(day.tempMax)}°</p>
                    <p className="text-zinc-500 text-xs">{Math.round(day.tempMin)}°</p>
                    {day.rainfallMm > 0 && (
                      <p className="text-blue-400 text-xs flex items-center gap-0.5"><RiDropLine size={10} />{day.rainfallMm}mm</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-3">
          <h3 className="app-section-title mb-0">Weather Alerts</h3>
          {alerts.map((alert) => (
            <div key={alert._id} className={`app-panel border-l-4 ${alert.severity === 'critical' ? 'border-red-500 bg-red-950/40' : alert.severity === 'high' ? 'border-orange-400 bg-orange-950/30' : 'border-yellow-400 bg-yellow-950/20'}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-white">{alert.title}</p>
                  <p className="text-sm text-zinc-300 mt-0.5">{alert.message}</p>
                  <p className="text-xs text-zinc-500 mt-1">{fmt.timeAgo(alert.createdAt)}</p>
                </div>
                <span className={`badge capitalize text-xs shrink-0 ${alert.severity === 'critical' ? 'badge-red' : 'badge-yellow'}`}>{alert.severity}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
export default WeatherPage
