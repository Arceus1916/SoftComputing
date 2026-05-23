import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const Home = () => {
  return (
    <div className="max-w-6xl mx-auto mt-12 flex flex-col items-center">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-16"
      >
        <h1 className="text-5xl font-extrabold mb-4 text-stone-800">
          Otolith Analysis System
        </h1>
        <p className="text-xl text-stone-600 max-w-2xl mx-auto font-medium">
          Advanced Neuro-Fuzzy Classification and Morphology processing built for rapid acoustic evaluation of fish species.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full text-stone-800 mt-8">
        <motion.div 
          whileHover={{ scale: 1.02 }}
          className="glass-panel p-8 flex flex-col items-center text-center transition-all"
        >
          <h2 className="text-2xl font-bold mb-4">Species Classification</h2>
          <p className="text-stone-600 mb-6">Upload an otolith image and let our Hybrid CNN + Fuzzy Inference model classify the species.</p>
          <Link to="/classify" className="mt-auto px-6 py-3 bg-stone-700 hover:bg-stone-800 text-white rounded-lg font-semibold transition-colors shadow">
            Start Classifying
          </Link>
        </motion.div>

        <motion.div 
          whileHover={{ scale: 1.02 }}
          className="glass-panel p-8 flex flex-col items-center text-center transition-all"
        >
          <h2 className="text-2xl font-bold mb-4">Morphology Analysis</h2>
          <p className="text-stone-600 mb-6">Extract geometric boundaries, track growth rate indicators, and analyze shape descriptors via CV.</p>
          <Link to="/morphology" className="mt-auto px-6 py-3 bg-stone-700 hover:bg-stone-800 text-white rounded-lg font-semibold transition-colors shadow">
            Analyze Image
          </Link>
        </motion.div>

        <motion.div 
          whileHover={{ scale: 1.02 }}
          className="glass-panel p-8 flex flex-col items-center text-center transition-all"
        >
          <h2 className="text-2xl font-bold mb-4">Pokedex Registry</h2>
          <p className="text-stone-600 mb-6">Store, explore, and filter your researched and classified otoliths directly in your library.</p>
          <Link to="/pokedex" className="mt-auto px-6 py-3 bg-stone-700 hover:bg-stone-800 text-white rounded-lg font-semibold transition-colors shadow">
            Open Registry
          </Link>
        </motion.div>
      </div>
    </div>
  );
};

export default Home;
