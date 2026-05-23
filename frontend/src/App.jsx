import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home';
import Classify from './pages/Classify';
import Morphology from './pages/Morphology';
import Pokedex from './pages/Pokedex';

function App() {
  return (
    <Router>
      <div className="min-h-screen relative flex flex-col bg-[#FDFBF7]">
        <nav className="glass-panel mx-6 mt-6 px-6 py-4 flex justify-between items-center z-10 sticky top-6">
          <div className="flex items-center gap-2">
            <span className="text-xl font-extrabold text-stone-800 tracking-wide">
              Otolith System
            </span>
          </div>
          <div className="flex gap-6 font-semibold text-stone-600">
            <Link to="/" className="hover:text-orange-600 transition-colors">
              Home
            </Link>
            <Link to="/classify" className="hover:text-orange-600 transition-colors">
              Classify
            </Link>
            <Link to="/morphology" className="hover:text-orange-600 transition-colors">
              Morphology
            </Link>
            <Link to="/pokedex" className="hover:text-orange-600 transition-colors">
              Pokedex
            </Link>
          </div>
        </nav>

        <main className="flex-1 p-6 z-10 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/classify" element={<Classify />} />
            <Route path="/morphology" element={<Morphology />} />
            <Route path="/pokedex" element={<Pokedex />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
