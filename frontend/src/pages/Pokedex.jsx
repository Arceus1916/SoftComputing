import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';

const Pokedex = () => {
  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form State
  const [fishName, setFishName] = useState('');
  const [speciesInfo, setSpeciesInfo] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);

  const fetchEntries = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/entries');
      setEntries(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('fish_name', fishName);
    formData.append('species_info', speciesInfo);
    formData.append('location', location);
    formData.append('notes', notes);
    if (file) formData.append('image', file);

    try {
      await axios.post('http://localhost:5000/api/entries', formData);
      setIsModalOpen(false);
      setFishName(''); setSpeciesInfo(''); setLocation(''); setNotes(''); setFile(null);
      fetchEntries();
    } catch (error) {
      alert("Failed to save entry");
    }
  };

  const handleDelete = async (id) => {
    try {
      await axios.delete(`http://localhost:5000/api/entries/${id}`);
      fetchEntries();
    } catch (error) {
      console.error(error);
    }
  };

  const filteredEntries = entries.filter(e => 
    e.fish_name.toLowerCase().includes(search.toLowerCase()) || 
    (e.species_info && e.species_info.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="max-w-7xl mx-auto mt-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-extrabold text-stone-800 flex items-center gap-3">
          Pokedex Registry
        </h1>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-stone-700 hover:bg-stone-800 text-white px-5 py-2.5 rounded-full font-semibold flex items-center gap-2 shadow-sm transition-all"
        >
          Add Entry
        </button>
      </div>

      <div className="relative mb-8 max-w-xl">
        <input 
          type="text" 
          placeholder="Search by name or species..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white border border-stone-300 rounded-full py-3 px-6 focus:outline-none focus:border-stone-500 focus:bg-white transition-colors text-stone-800 shadow-sm"
        />
      </div>

      {loading ? (
        <div className="text-center text-blue-200 mt-20">Loading registry...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <AnimatePresence>
            {filteredEntries.map((entry) => (
              <motion.div 
                key={entry.id}
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="glass-panel overflow-hidden group relative"
              >
                <div className="h-48 bg-stone-100 overflow-hidden relative">
                  {entry.image_path ? (
                    <img 
                      src={`http://localhost:5000/uploads/${entry.image_path}`} 
                      alt={entry.fish_name} 
                      className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity group-hover:scale-105 duration-300"
                    />
                  ) : (
                    <div className="flex items-center justify-center w-full h-full text-stone-400 bg-stone-200">No Image</div>
                  )}
                  <button 
                    onClick={() => handleDelete(entry.id)}
                    className="absolute top-3 right-3 p-2 bg-stone-800 hover:bg-red-600 rounded-full opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs"
                  >
                    Delete
                  </button>
                </div>
                <div className="p-5">
                  <h3 className="text-xl font-bold text-stone-800 mb-1">{entry.fish_name}</h3>
                  <p className="text-sm text-stone-600 mb-3">{entry.species_info || 'Unknown Species'}</p>
                  
                  <div className="text-sm text-stone-500 border-t border-stone-200 pt-3 mt-3">
                    <p><span className="font-semibold text-stone-700">Loc:</span> {entry.location || 'N/A'}</p>
                    <p className="mt-1 break-words"><span className="font-semibold text-stone-700">Notes:</span> {entry.notes || 'None'}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {filteredEntries.length === 0 && (
             <div className="col-span-full text-center text-stone-500 py-12 glass-panel">
               No otoliths found matching your criteria.
             </div>
          )}
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="bg-[#fcfaf8] border border-stone-200 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative text-stone-800"
            >
              <h2 className="text-2xl font-bold mb-6 text-stone-800">New Registration</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm text-stone-600 mb-1 font-semibold">Fish Name *</label>
                  <input required type="text" value={fishName} onChange={e=>setFishName(e.target.value)} className="w-full bg-white border border-stone-300 rounded-lg p-2.5" />
                </div>
                <div>
                  <label className="block text-sm text-stone-600 mb-1 font-semibold">Species Info</label>
                  <input type="text" value={speciesInfo} onChange={e=>setSpeciesInfo(e.target.value)} className="w-full bg-white border border-stone-300 rounded-lg p-2.5" />
                </div>
                <div>
                  <label className="block text-sm text-stone-600 mb-1 font-semibold">Location Caught</label>
                  <input type="text" value={location} onChange={e=>setLocation(e.target.value)} className="w-full bg-white border border-stone-300 rounded-lg p-2.5" />
                </div>
                <div>
                  <label className="block text-sm text-stone-600 mb-1 font-semibold">Notes</label>
                  <textarea rows="2" value={notes} onChange={e=>setNotes(e.target.value)} className="w-full bg-white border border-stone-300 rounded-lg p-2.5"></textarea>
                </div>
                <div>
                  <label className="block text-sm text-stone-600 mb-1 font-semibold">Otolith Image</label>
                  <input type="file" onChange={e=>setFile(e.target.files[0])} className="w-full text-sm text-stone-600" />
                </div>

                <div className="flex justify-end gap-3 mt-6 border-t border-stone-200 pt-4">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 rounded-lg text-stone-500 hover:bg-stone-200 font-semibold">Cancel</button>
                  <button type="submit" className="bg-stone-700 hover:bg-stone-800 px-6 py-2 rounded-lg font-bold text-white shadow-md">Save Entry</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Pokedex;
