import React, { useState } from 'react';

import axios from 'axios';
import { motion } from 'framer-motion';

const Classify = () => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
      setResult(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    
    const formData = new FormData();
    formData.append('image', file);
    
    try {
      const res = await axios.post('http://localhost:5000/api/classify', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      setResult(res.data.prediction);
    } catch (error) {
      console.error(error);
      const errorMsg = error.response?.data?.error || 'Classification failed. Ensure the backend is running.';
      alert('Error: ' + errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto mt-12">
      <h1 className="text-4xl font-extrabold mb-8 text-center text-stone-800">
        Neuro-Fuzzy Classification
      </h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="glass-panel p-8">
          <div className="border-2 border-dashed border-stone-300 rounded-xl p-8 flex flex-col items-center justify-center min-h-[300px] text-center mb-6 relative hover:bg-stone-50 transition-colors">
            <input 
              type="file" 
              accept="image/*" 
              onChange={handleFileChange} 
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            {preview ? (
              <img src={preview} alt="Preview" className="max-h-[250px] rounded-lg object-contain" />
            ) : (
              <>
                <p className="text-lg text-stone-700 font-bold">Drag & drop or click to upload</p>
                <p className="text-sm text-stone-500 mt-2">Supports JPG, PNG</p>
              </>
            )}
          </div>
          
          <button 
            onClick={handleUpload}
            disabled={!file || loading}
            className="w-full py-4 bg-stone-700 hover:bg-stone-800 rounded-xl font-bold text-lg text-white disabled:opacity-50 transition-all shadow-sm flex items-center justify-center gap-2"
          >
            {loading ? 'Analyzing...' : 'Classify Otolith'}
          </button>
        </div>

        <div className="glass-panel p-8">
          <h2 className="text-2xl font-bold mb-6 flex items-center border-b border-stone-200 pb-4 text-stone-800">
            Analysis Results
          </h2>
          
          {result ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              <div className="p-6 bg-orange-50 border border-orange-100 rounded-xl shadow-sm">
                <p className="text-sm text-stone-500 mb-1 font-semibold uppercase tracking-wide">Predicted Species</p>
                <h3 className="text-3xl font-extrabold text-orange-700">{result.class}</h3>
              </div>
              
              <div className="p-6 bg-amber-50 border border-amber-100 rounded-xl shadow-sm">
                <p className="text-sm text-stone-500 mb-1 font-semibold uppercase tracking-wide">Confidence Score</p>
                <div className="flex items-center gap-4">
                  <div className="flex-1 h-3 bg-stone-200 rounded-full overflow-hidden shadow-inner">
                    <motion.div 
                      initial={{ width: 0 }} 
                      animate={{ width: `${result.confidence * 100}%` }} 
                      className="h-full bg-stone-500"
                    />
                  </div>
                  <span className="font-bold text-stone-800">{(result.confidence * 100).toFixed(1)}%</span>
                </div>
              </div>
              
                <button
                  onClick={async () => {
                    try {
                      const fd = new FormData();
                      fd.append('fish_name', 'Classified - ' + result.class);
                      fd.append('species_info', result.class);
                      fd.append('notes', 'AI Model Confidence: ' + (result.confidence * 100).toFixed(1) + '%');
                      fd.append('image', file);
                      await axios.post('http://localhost:5000/api/entries', fd);
                      alert('Successfully saved to Pokedex registry!');
                    } catch (e) {
                      alert('Failed to save to Pokedex.');
                    }
                  }}
                  className="w-full mt-4 py-3 bg-stone-700 hover:bg-stone-800 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  Save to Pokedex
                </button>
            </motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-stone-400 min-h-[200px] font-medium">
              <p>Upload an image and run classification to see results here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Classify;
