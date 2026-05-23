import React, { useState } from 'react';

import axios from 'axios';
import { motion } from 'framer-motion';

const Morphology = () => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [features, setFeatures] = useState(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
      setFeatures(null);
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    
    const formData = new FormData();
    formData.append('image', file);
    
    try {
      const res = await axios.post('http://localhost:5000/api/analyze', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setFeatures(res.data.features);
    } catch (error) {
      console.error(error);
      alert('Analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto mt-12">
      <h1 className="text-4xl font-extrabold mb-8 text-center text-stone-800">
        Morphological Analysis
      </h1>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="w-full lg:w-1/3 space-y-6">
          <div className="glass-panel p-6">
            <div className="border-2 border-dashed border-stone-300 rounded-xl p-6 flex flex-col items-center justify-center min-h-[250px] text-center mb-6 relative hover:bg-stone-50 transition-colors">
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleFileChange} 
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              {preview ? (
                <img src={preview} alt="Preview" className="max-h-[200px] rounded-lg object-contain" />
              ) : (
                <>
                  <p className="text-stone-700 font-bold">Upload Image</p>
                </>
              )}
            </div>
            
            <button 
              onClick={handleAnalyze}
              disabled={!file || loading}
              className="w-full py-4 bg-stone-700 hover:bg-stone-800 rounded-xl font-bold text-lg text-white disabled:opacity-50 transition-all shadow-sm flex items-center justify-center gap-2"
            >
              {loading ? 'Processing...' : 'Extract Features'}
            </button>
          </div>
        </div>

        <div className="w-full lg:w-2/3 glass-panel p-8">
          <h2 className="text-2xl font-bold mb-6 border-b border-stone-200 pb-4 text-stone-800">
            Extracted Characteristics
          </h2>
          
          {features ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="bg-white p-5 rounded-xl border border-stone-200 flex items-center gap-4 shadow-sm">
                <div>
                  <p className="text-sm text-stone-500 font-semibold uppercase">Area</p>
                  <p className="text-2xl font-extrabold text-stone-800">{features.area_px2.toFixed(1)} <span className="text-sm text-stone-500">px²</span></p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-stone-200 flex items-center gap-4 shadow-sm">
                <div>
                  <p className="text-sm text-stone-500 font-semibold uppercase">Aspect Ratio</p>
                  <p className="text-2xl font-extrabold text-stone-800">{features.aspect_ratio.toFixed(3)}</p>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-stone-200 flex items-center gap-4 shadow-sm">
                <div>
                  <p className="text-sm text-stone-500 font-semibold uppercase">Circularity</p>
                  <p className="text-2xl font-extrabold text-stone-800">{features.circularity.toFixed(3)}</p>
                </div>
              </div>
              
              <div className="bg-white p-5 rounded-xl border border-stone-200 flex flex-col justify-center shadow-sm">
                <p className="text-sm text-stone-500 mb-1 font-semibold uppercase">Dimensions (L × W)</p>
                <div className="flex gap-4">
                  <p className="text-lg font-bold text-stone-800">{features.length_px.toFixed(1)} px</p>
                  <span className="text-stone-400">×</span>
                  <p className="text-lg font-bold text-stone-800">{features.width_px.toFixed(1)} px</p>
                </div>
              </div>

              <div className="col-span-1 md:col-span-2 mt-4 space-y-4">
                <h3 className="text-lg font-extrabold text-stone-800">Heuristic Inferences</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-stone-50 p-4 rounded-lg border border-stone-200 shadow-sm">
                    <p className="text-sm text-stone-600 font-semibold uppercase">Est. Growth Rate</p>
                    <p className="text-xl font-bold tracking-wide text-stone-900">{features.growth_rate_estimate}</p>
                  </div>
                  <div className="bg-stone-50 p-4 rounded-lg border border-stone-200 shadow-sm">
                    <p className="text-sm text-stone-600 font-semibold uppercase">Env. Stability</p>
                    <p className="text-xl font-bold tracking-wide text-stone-900">{features.environment_estimate}</p>
                  </div>
                </div>
              </div>

              <div className="col-span-1 md:col-span-2 mt-2">
                <button
                  onClick={async () => {
                    try {
                      const fd = new FormData();
                      fd.append('fish_name', 'Morphology Analysis');
                      const noteData = `Area: ${features.area_px2.toFixed(1)}px² | Aspect Ratio: ${features.aspect_ratio.toFixed(2)} | Circularity: ${features.circularity.toFixed(2)} | Est. Growth: ${features.growth_rate_estimate}`;
                      fd.append('notes', noteData);
                      fd.append('image', file);
                      await axios.post('http://localhost:5000/api/entries', fd);
                      alert('Successfully saved to Pokedex registry!');
                    } catch (e) {
                      alert('Failed to save to Pokedex.');
                    }
                  }}
                  className="w-full py-3 bg-stone-700 hover:bg-stone-800 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  Save Data to Pokedex
                </button>
              </div>

            </motion.div>
          ) : (
             <div className="flex flex-col items-center justify-center h-full text-stone-400 font-medium min-h-[300px]">
              <p>Run morphological analysis to list features.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Morphology;
