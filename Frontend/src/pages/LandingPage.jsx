import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { GiWheat } from "react-icons/gi";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-black text-white overflow-hidden relative">

      {/* Background Video */}
            <video
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
        >
        <source src="/video/farm.mp4" type="video/mp4" />
        </video>

      {/* Dark Overlay */}
      <div className="absolute inset-0 bg-black/65"></div>

      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-black via-black/60 to-green-900/40"></div>

      {/* Navbar */}
      <nav className="relative z-20 flex justify-between items-center px-6 md:px-12 py-5">
        <div className="flex items-center gap-3">
          <div className="bg-green-600 p-2 rounded-xl">
            <GiWheat className="text-xl" />
          </div>
          <h1 className="text-2xl font-bold">Farmer Connect</h1>
        </div>

        <div className="flex gap-4">
          <Link
            to="/login"
            className="px-5 py-2 rounded-xl border border-white/30 hover:bg-white hover:text-black transition"
          >
            Login
          </Link>

          <Link
            to="/register"
            className="px-5 py-2 rounded-xl bg-green-600 hover:bg-green-700 transition"
          >
            Sign Up
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative z-20 flex items-center min-h-[85vh] px-6 md:px-12">
        <div className="max-w-3xl">

          <motion.h1
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
            className="text-5xl md:text-7xl font-bold leading-tight"
          >
            Smart Farming <span className="text-green-400">Powered by AI</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 35 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 1 }}
            className="mt-6 text-lg md:text-2xl text-gray-200"
          >
            Crop Advice • Disease Detection • Weather Alerts • Better Income
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 35 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 1 }}
            className="mt-8 flex gap-4 flex-wrap"
          >
            <Link
              to="/register"
              className="px-8 py-4 rounded-xl bg-green-600 hover:bg-green-700 transition font-semibold"
            >
              Get Started
            </Link>

            <Link
              to="/login"
              className="px-8 py-4 rounded-xl border border-white/30 hover:bg-white hover:text-black transition font-semibold"
            >
              Explore
            </Link>
          </motion.div>
        </div>
      </section>

    </div>
  );
}