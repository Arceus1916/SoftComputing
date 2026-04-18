import React, { useState, useEffect, useCallback } from 'react';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Trash2, Edit3, AlertCircle } from 'lucide-react';
import { api, getUploadUrl } from '../api';

const Pokedex = () => {
  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Form State
  const [fishName, setFishName] = useState('');
  const [speciesInfo, setSpeciesInfo] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [file, setFile] = useState(null);

  const loadEntries = useCallback(async () => {
    try {
      const res = await api.get('/api/entries');
      setEntries(res.data);
      setErrorMsg('');
    } catch {
      setErrorMsg('Could not load Pokedex entries. Ensure the backend server is running.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    api
      .get('/api/entries')
      .then((res) => {
        if (!ignore) {
          setEntries(res.data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!ignore) {
          setErrorMsg('Could not load Pokedex entries. Ensure the backend server is running.');
          setLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, []);

  const resetForm = () => {
    setEditingEntry(null);
    setFishName('');
    setSpeciesInfo('');
    setLocation('');
    setNotes('');
    setFile(null);
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (entry) => {
    setEditingEntry(entry);
    setFishName(entry.fish_name || '');
    setSpeciesInfo(entry.species_info || '');
    setLocation(entry.location || '');
    setNotes(entry.notes || '');
    setFile(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const formData = new FormData();
    formData.append('fish_name', fishName);
    formData.append('species_info', speciesInfo);
    formData.append('location', location);
    formData.append('notes', notes);
    if (file) formData.append('image', file);

    try {
      if (editingEntry) {
        await api.put(`/api/entries/${editingEntry.id}`, formData);
      } else {
        await api.post('/api/entries', formData);
      }
      setIsModalOpen(false);
      resetForm();
      await loadEntries();
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to save entry.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/entries/${id}`);
      await loadEntries();
    } catch {
      setErrorMsg('Failed to delete entry.');
    }
  };

  const query = search.toLowerCase();
  const filteredEntries = entries.filter(
    (e) =>
      e.fish_name.toLowerCase().includes(query) ||
      (e.species_info && e.species_info.toLowerCase().includes(query)) ||
      (e.location && e.location.toLowerCase().includes(query)) ||
      (e.notes && e.notes.toLowerCase().includes(query))
  );

  return (
    <div className="max-w-7xl mx-auto mt-6 sm:mt-8">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-800">
          Pokedex Registry
        </h1>
        <button
          onClick={openCreateModal}
          className="bg-stone-800 hover:bg-stone-900 text-white px-5 py-2.5 rounded-full font-semibold flex items-center gap-2 shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Entry</span>
        </button>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-center gap-3 text-sm font-medium">
          <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="relative mb-8 max-w-xl">
        <Search className="w-4 h-4 text-stone-400 absolute left-5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Search by name, species, location, or notes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white border border-stone-300 rounded-full py-3 pl-12 pr-6 focus:outline-none focus:border-stone-500 transition-colors text-stone-800 shadow-sm"
        />
      </div>

      {loading ? (
        <div className="text-center text-stone-500 font-semibold mt-20">
          Loading registry...
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <AnimatePresence>
            {filteredEntries.map((entry) => (
              <Motion.div
                key={entry.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="glass-panel overflow-hidden group relative flex flex-col"
              >
                <div className="h-48 bg-stone-100 overflow-hidden relative">
                  {entry.image_path ? (
                    <img
                      src={getUploadUrl(entry.image_path)}
                      alt={entry.fish_name}
                      className="w-full h-full object-cover opacity-95 group-hover:opacity-100 transition-all group-hover:scale-105 duration-300"
                    />
                  ) : (
                    <div className="flex items-center justify-center w-full h-full text-stone-400 bg-stone-200 font-medium">
                      No Image
                    </div>
                  )}
                  <div className="absolute top-3 right-3 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => openEditModal(entry)}
                      title="Edit entry"
                      className="p-2 bg-stone-800 hover:bg-orange-600 rounded-full text-white shadow"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(entry.id)}
                      title="Delete entry"
                      className="p-2 bg-stone-800 hover:bg-red-600 rounded-full text-white shadow"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="text-lg font-bold text-stone-800 mb-1">
                    {entry.fish_name}
                  </h3>
                  <p className="text-sm font-semibold text-orange-700 mb-3">
                    {entry.species_info || 'Unknown Species'}
                  </p>

                  <div className="text-xs text-stone-500 border-t border-stone-200 pt-3 mt-auto space-y-1">
                    <p>
                      <span className="font-semibold text-stone-700">Loc:</span>{' '}
                      {entry.location || 'N/A'}
                    </p>
                    <p className="break-words">
                      <span className="font-semibold text-stone-700">Notes:</span>{' '}
                      {entry.notes || 'None'}
                    </p>
                  </div>
                </div>
              </Motion.div>
            ))}
          </AnimatePresence>
          {filteredEntries.length === 0 && (
            <div className="col-span-full text-center text-stone-500 py-12 glass-panel">
              No otoliths found matching your criteria.
            </div>
          )}
        </div>
      )}

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <Motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="bg-[#fcfaf8] border border-stone-200 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative text-stone-800"
            >
              <h2 className="text-2xl font-bold mb-6 text-stone-800">
                {editingEntry ? 'Edit Specimen Entry' : 'New Specimen Registration'}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm text-stone-600 mb-1 font-semibold">
                    Fish Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={fishName}
                    onChange={(e) => setFishName(e.target.value)}
                    className="w-full bg-white border border-stone-300 rounded-lg p-2.5"
                  />
                </div>
                <div>
                  <label className="block text-sm text-stone-600 mb-1 font-semibold">
                    Species Info
                  </label>
                  <input
                    type="text"
                    value={speciesInfo}
                    onChange={(e) => setSpeciesInfo(e.target.value)}
                    className="w-full bg-white border border-stone-300 rounded-lg p-2.5"
                  />
                </div>
                <div>
                  <label className="block text-sm text-stone-600 mb-1 font-semibold">
                    Location Caught
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full bg-white border border-stone-300 rounded-lg p-2.5"
                  />
                </div>
                <div>
                  <label className="block text-sm text-stone-600 mb-1 font-semibold">
                    Notes
                  </label>
                  <textarea
                    rows="2"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full bg-white border border-stone-300 rounded-lg p-2.5"
                  />
                </div>
                <div>
                  <label className="block text-sm text-stone-600 mb-1 font-semibold">
                    Otolith Image {editingEntry ? '(optional replacement)' : ''}
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setFile(e.target.files[0])}
                    className="w-full text-sm text-stone-600"
                  />
                </div>

                <div className="flex justify-end gap-3 mt-6 border-t border-stone-200 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-lg text-stone-500 hover:bg-stone-200 font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-stone-800 hover:bg-stone-900 px-6 py-2 rounded-lg font-bold text-white shadow-md"
                  >
                    {editingEntry ? 'Update Entry' : 'Save Entry'}
                  </button>
                </div>
              </form>
            </Motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Pokedex;
