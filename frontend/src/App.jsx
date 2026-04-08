import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Fish, Microscope, BarChart3, BookOpen, Home as HomeIcon } from 'lucide-react';
import { api } from './api';
import Home from './pages/Home';
import Classify from './pages/Classify';
import Morphology from './pages/Morphology';
import Benchmarks from './pages/Benchmarks';
import Pokedex from './pages/Pokedex';

const NAV_ITEMS = [
  { path: '/', label: 'Home', icon: HomeIcon },
  { path: '/classify', label: 'Classify', icon: Fish },
  { path: '/morphology', label: 'Morphology', icon: Microscope },
  { path: '/benchmarks', label: 'Benchmarks', icon: BarChart3 },
  { path: '/pokedex', label: 'Pokedex', icon: BookOpen },
];

function Navbar({ backendStatus }) {
  const location = useLocation();

  return (
    <nav className="glass-panel mx-4 sm:mx-6 mt-4 sm:mt-6 px-4 sm:px-6 py-3.5 flex flex-wrap justify-between items-center gap-4 z-20 sticky top-4">
      <Link to="/" className="flex items-center gap-2.5 group">
        <div className="w-9 h-9 rounded-xl bg-stone-800 text-orange-400 flex items-center justify-center shadow-sm group-hover:bg-orange-600 group-hover:text-white transition-colors">
          <Fish className="w-5 h-5" />
        </div>
        <div>
          <span className="text-lg font-extrabold text-stone-800 tracking-tight block leading-none">
            Otolith System
          </span>
          <span className="text-[11px] font-medium text-stone-500 tracking-wide">
            Neuro-Fuzzy &amp; STFT-DA
          </span>
        </div>
      </Link>

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 font-semibold text-sm">
        {NAV_ITEMS.map((item) => {
          const active = location.pathname === item.path;
          const IconComponent = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                active
                  ? 'bg-stone-800 text-white shadow-sm'
                  : 'text-stone-600 hover:text-orange-700 hover:bg-stone-100'
              }`}
            >
              <IconComponent className="w-4 h-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>

      <div className="hidden md:flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full border border-stone-200 bg-stone-50">
        <span
          className={`w-2 h-2 rounded-full ${
            backendStatus === 'online'
              ? 'bg-emerald-500'
              : backendStatus === 'offline'
                ? 'bg-red-500'
                : 'bg-amber-400 animate-pulse'
          }`}
        />
        <span className="text-stone-600">
          {backendStatus === 'online'
            ? 'API Online (13 Classes)'
            : backendStatus === 'offline'
              ? 'API Offline'
              : 'Connecting...'}
        </span>
      </div>
    </nav>
  );
}

function App() {
  const [backendStatus, setBackendStatus] = useState('checking');

  useEffect(() => {
    let ignore = false;
    api
      .get('/api/health')
      .then((res) => {
        if (!ignore && res.data?.status === 'ok') {
          setBackendStatus('online');
        }
      })
      .catch(() => {
        if (!ignore) setBackendStatus('offline');
      });
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <Router>
      <div className="min-h-screen relative flex flex-col bg-[#FDFBF7]">
        <Navbar backendStatus={backendStatus} />

        <main className="flex-1 px-4 sm:px-6 py-6 z-10">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/classify" element={<Classify />} />
            <Route path="/morphology" element={<Morphology />} />
            <Route path="/benchmarks" element={<Benchmarks />} />
            <Route path="/pokedex" element={<Pokedex />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
