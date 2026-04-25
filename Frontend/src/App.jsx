import { Routes, Route, Navigate } from 'react-router-dom'
import useAuthStore from './store/authStore'
import AppLayout from './components/layout/AppLayout'

// Landing Page (NEW)
import LandingPage from './pages/LandingPage'

// Auth pages
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'

// App pages
import DashboardPage from './pages/DashboardPage'
import AIAdvisorPage from './pages/AIAdvisorPage'
import FinancePage from './pages/FinancePage'
import MarketPage from './pages/MarketPage'
import CommunityPage from './pages/CommunityPage'
import LandPage from './pages/LandPage'
import LandSalePage from './pages/LandSalePage'
import EquipmentPage from './pages/EquipmentPage'
import WeatherPage from './pages/WeatherPage'
import ProfilePage from './pages/ProfilePage'
import FarmSetupPage from './pages/FarmSetupPage'

// 🔐 Private Route
const PrivateRoute = ({ children }) => {
  const token = useAuthStore((s) => s.accessToken)
  return token ? children : <Navigate to="/login" replace />
}

// 🌐 Public Route
const PublicRoute = ({ children }) => {
  const token = useAuthStore((s) => s.accessToken)
  return token ? <Navigate to="/dashboard" replace /> : children
}

export default function App() {
  return (
    <Routes>

      {/* ✅ Landing Page (PUBLIC) */}
      <Route path="/" element={<LandingPage />} />

      {/* ✅ Auth */}
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

      {/* ✅ Protected Dashboard Layout */}
      <Route
        path="/"
        element={
          <PrivateRoute>
            <AppLayout />
          </PrivateRoute>
        }
      >
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="ai-advisor" element={<AIAdvisorPage />} />
        <Route path="finance" element={<FinancePage />} />
        <Route path="market" element={<MarketPage />} />
        <Route path="community" element={<CommunityPage />} />
        <Route path="land" element={<LandPage />} />
        <Route path="land-sale" element={<LandSalePage />} />
        <Route path="equipment" element={<EquipmentPage />} />
        <Route path="weather" element={<WeatherPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="farm-setup" element={<FarmSetupPage />} />
      </Route>

      {/* ❌ Unknown Route */}
      <Route path="*" element={<Navigate to="/" replace />} />

    </Routes>
  )
}