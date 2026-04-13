import React from 'react';
import { Link } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import { Fish, Microscope, BarChart3, BookOpen, ArrowRight } from 'lucide-react';

const CARDS = [
  {
    title: 'Species Classification',
    description:
      'Classify otolith specimens across 13 fish species using our Hybrid Ensemble (94.6% test accuracy), STFT-DA, or Neuro-Fuzzy ResNet-18.',
    to: '/classify',
    cta: 'Start Classifying',
    icon: Fish,
    accent: 'bg-orange-50 text-orange-700 border-orange-100',
  },
  {
    title: 'Morphology Analysis',
    description:
      'Segment otolith contours via adaptive Otsu thresholding, inspect visual boundary overlays, and extract 10 geometric & growth descriptors.',
    to: '/morphology',
    cta: 'Analyze Image',
    icon: Microscope,
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  },
  {
    title: 'Model Benchmarks',
    description:
      'Explore side-by-side test metrics, macro F1 scores, per-class accuracy, and confusion matrices across all 13 species.',
    to: '/benchmarks',
    cta: 'View Benchmarks',
    icon: BarChart3,
    accent: 'bg-amber-50 text-amber-700 border-amber-100',
  },
  {
    title: 'Pokedex Registry',
    description:
      'Catalog, search, edit, and manage classified otolith specimens and morphological notes in persistent SQLite storage.',
    to: '/pokedex',
    cta: 'Open Registry',
    icon: BookOpen,
    accent: 'bg-stone-100 text-stone-700 border-stone-200',
  },
];

const Home = () => {
  return (
    <div className="max-w-6xl mx-auto mt-8 sm:mt-12 flex flex-col items-center">
      <Motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-12"
      >
        <span className="inline-block px-4 py-1.5 rounded-full bg-orange-100 text-orange-800 text-xs font-bold uppercase tracking-wider mb-4">
          Dual-Approach Otolith Intelligence
        </span>
        <h1 className="text-4xl sm:text-5xl font-extrabold mb-4 text-stone-800 tracking-tight">
          Otolith Analysis &amp; Classification System
        </h1>
        <p className="text-lg sm:text-xl text-stone-600 max-w-2xl mx-auto font-medium">
          Combining deep spatial Neuro-Fuzzy ResNet-18 embeddings with Short-Time Fourier Transform &amp; Linear Discriminant Analysis (STFT-DA) for rapid species identification.
        </p>
      </Motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full text-stone-800">
        {CARDS.map((card, idx) => {
          const IconComponent = card.icon;
          return (
            <Motion.div
              key={card.to}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06 }}
              whileHover={{ y: -3 }}
              className="glass-panel p-7 flex flex-col justify-between transition-all"
            >
              <div>
                <div className={`w-12 h-12 rounded-xl border flex items-center justify-center mb-5 ${card.accent}`}>
                  <IconComponent className="w-6 h-6" />
                </div>
                <h2 className="text-2xl font-bold mb-2.5">{card.title}</h2>
                <p className="text-stone-600 mb-6 leading-relaxed">{card.description}</p>
              </div>
              <Link
                to={card.to}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-stone-800 hover:bg-stone-900 text-white rounded-xl font-semibold transition-colors shadow-sm w-fit"
              >
                <span>{card.cta}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </Motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default Home;
