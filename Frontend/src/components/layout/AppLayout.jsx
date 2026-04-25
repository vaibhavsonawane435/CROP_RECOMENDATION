import { useState, useEffect } from "react";
import { Outlet, NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  RiDashboardLine,
  RiRobot2Line,
  RiMoneyDollarCircleLine,
  RiStore2Line,
  RiTeamLine,
  RiMapPinLine,
  RiAuctionLine,
  RiCloudyLine,
  RiUserLine,
  RiMenuLine,
  RiCloseLine,
  RiLogoutBoxLine,
  RiBellLine,
  RiToolsLine,
} from "react-icons/ri";
import { GiWheat } from "react-icons/gi";
import useAuthStore from "../../store/authStore";
import NotificationPanel from "../notifications/NotificationPanel";
import toast from "react-hot-toast";

const NAV = [
  { to: "/dashboard", icon: RiDashboardLine, label: "Dashboard" },
  { to: "/ai-advisor", icon: RiRobot2Line, label: "AI Advisor" },
  { to: "/finance", icon: RiMoneyDollarCircleLine, label: "Finance" },
  { to: "/market", icon: RiStore2Line, label: "Market" },
  { to: "/community", icon: RiTeamLine, label: "Community" },
  { to: "/land", icon: RiMapPinLine, label: "Land Records" },
  { to: "/land-sale", icon: RiAuctionLine, label: "Land Sale" },
  { to: "/equipment", icon: RiToolsLine, label: "Equipment" },
  { to: "/weather", icon: RiCloudyLine, label: "Weather" },
];

const navLinkClass = ({ isActive }) =>
  [
    "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150",
    isActive
      ? "bg-green-600 text-white shadow-green"
      : "text-zinc-400 hover:bg-white/5 hover:text-white",
  ].join(" ");

export default function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
    toast.success("Logged out successfully");
  };

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex h-screen bg-zinc-950 text-white overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/70 z-20 lg:hidden backdrop-blur-sm"
          onClick={() => setSidebarOpen(false)}
          aria-hidden
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
        fixed lg:static inset-y-0 left-0 z-30 w-[min(18rem,100vw)] sm:w-64
        bg-black border-r border-white/10 flex flex-col transition-transform duration-300 ease-out
        ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
      `}
      >
        {/* Logo — matches landing */}
        <div className="flex items-center gap-3 px-4 sm:px-5 py-4 sm:py-5 border-b border-white/10">
          <div className="bg-green-600 p-2 rounded-xl shrink-0">
            <GiWheat className="text-xl text-white" />
          </div>
          <span className="font-display font-bold text-lg text-white truncate">
            Farmer Connect
          </span>
          <button
            type="button"
            className="ml-auto lg:hidden text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-white/10"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <RiCloseLine size={22} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-2 sm:px-3 py-3 sm:py-4 space-y-0.5 scrollbar-hide">
          {NAV.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={navLinkClass}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon size={18} className="shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* User footer */}
        <div className="p-2 sm:p-3 border-t border-white/10 space-y-0.5">
          <NavLink
            to="/profile"
            className={navLinkClass}
            onClick={() => setSidebarOpen(false)}
          >
            <RiUserLine size={18} className="shrink-0" />
            Profile
          </NavLink>
          <button
            type="button"
            className={`${navLinkClass({ isActive: false })} w-full text-left`}
            onClick={handleLogout}
          >
            <RiLogoutBoxLine size={18} className="shrink-0" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="flex-shrink-0 border-b border-white/10 bg-black/40 backdrop-blur-md px-3 sm:px-4 py-2.5 sm:py-3 flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            className="lg:hidden inline-flex items-center justify-center p-2 rounded-xl text-zinc-300 hover:bg-white/10 hover:text-white transition-colors"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <RiMenuLine size={22} />
          </button>

          <div className="flex-1 min-w-0" />

          <div className="relative">
            <button
              type="button"
              className="inline-flex items-center justify-center p-2 rounded-xl text-zinc-300 hover:bg-white/10 relative transition-colors"
              onClick={() => setNotifOpen(!notifOpen)}
              aria-label="Notifications"
            >
              <RiBellLine size={20} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-black/50" />
            </button>
            {notifOpen && (
              <NotificationPanel onClose={() => setNotifOpen(false)} />
            )}
          </div>

          <NavLink
            to="/profile"
            className="flex items-center gap-2 sm:gap-2.5 hover:opacity-90 transition-opacity min-w-0 rounded-xl pr-1"
          >
            <div className="w-9 h-9 sm:w-8 sm:h-8 rounded-full bg-green-600/20 border border-green-500/40 flex items-center justify-center shrink-0">
              <span className="text-green-400 font-semibold text-sm">
                {user?.name?.[0]?.toUpperCase() || "F"}
              </span>
            </div>
            <div className="hidden sm:block text-left min-w-0">
              <p className="text-sm font-medium text-white leading-tight truncate">
                {user?.name || "Farmer"}
              </p>
              <p className="text-xs text-zinc-500 capitalize truncate">{user?.role}</p>
            </div>
          </NavLink>
        </header>

        {/* Page content — landing-style gradient wash */}
        <main className="flex-1 overflow-y-auto bg-gradient-to-b from-zinc-950 via-zinc-950 to-green-950/25">
          <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full animate-fade-in min-h-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
