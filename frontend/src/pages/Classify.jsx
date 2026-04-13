import React, { useState } from 'react';
import { motion as Motion } from 'framer-motion';
import { UploadCloud, Sparkles, CheckCircle2, AlertCircle, BookmarkPlus } from 'lucide-react';
import { api } from '../api';

const MODEL_OPTIONS = [
  { id: 'ensemble', label: 'Hybrid Ensemble', badge: '94.6% Acc' },
  { id: 'stft_da', label: 'STFT-DA', badge: '92.3% Acc' },
  { id: 'neuro_fuzzy', label: 'Neuro-Fuzzy ResNet-18', badge: '86.9% Acc' },
];

const Classify = () => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [selectedModel, setSelectedModel] = useState('ensemble');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [saveNotice, setSaveNotice] = useState('');

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
      setResult(null);
      setErrorMsg('');
      setSaveNotice('');
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setErrorMsg('');
    setSaveNotice('');

    const formData = new FormData();
    formData.append('image', file);
    formData.append('model', selectedModel);

    try {
      const res = await api.post('/api/classify', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(res.data.prediction);
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        'Classification failed. Ensure the backend server is running.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToPokedex = async () => {
    if (!result || !file) return;
    setSaving(true);
    setErrorMsg('');
    setSaveNotice('');

    try {
      const fd = new FormData();
      fd.append('fish_name', `Classified - ${result.class}`);
      fd.append('species_info', result.class);
      fd.append(
        'notes',
        `Model: ${result.model_used} | Confidence: ${(result.confidence * 100).toFixed(1)}%`
      );
      fd.append('image', file);
      await api.post('/api/entries', fd);
      setSaveNotice('Saved specimen to Pokedex registry.');
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to save entry to Pokedex.');
    } finally {
      setSaving(false);
    }
  };

  const topPredictions =
    result?.top_predictions ||
    (result?.all_probs
      ? Object.entries(result.all_probs)
          .map(([cls, confidence]) => ({ class: cls, confidence }))
          .sort((a, b) => b.confidence - a.confidence)
          .slice(0, 5)
      : []);

  return (
    <div className="max-w-5xl mx-auto mt-6 sm:mt-10">
      <div className="text-center mb-8">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-800">
          Otolith Species Classification
        </h1>
        <p className="text-stone-600 mt-2">
          Upload an otolith image and choose between Hybrid Ensemble, STFT-DA, or Neuro-Fuzzy ResNet-18 inference.
        </p>
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-center gap-3 text-sm font-medium">
          <AlertCircle className="w-5 h-5 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {saveNotice && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-3 text-sm font-medium">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          <span>{saveNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 glass-panel p-6 sm:p-8 flex flex-col">
          <div className="mb-5">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              Inference Model
            </label>
            <div className="grid grid-cols-1 gap-2">
              {MODEL_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedModel(opt.id)}
                  className={`px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                    selectedModel === opt.id
                      ? 'bg-stone-800 text-white border-stone-800 shadow-sm'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  <span className="font-semibold text-sm">{opt.label}</span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                      selectedModel === opt.id
                        ? 'bg-orange-500 text-white'
                        : 'bg-stone-200 text-stone-700'
                    }`}
                  >
                    {opt.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="border-2 border-dashed border-stone-300 rounded-xl p-6 flex flex-col items-center justify-center min-h-[240px] text-center mb-6 relative hover:bg-stone-50 transition-colors">
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            {preview ? (
              <img
                src={preview}
                alt="Preview"
                className="max-h-[210px] rounded-lg object-contain"
              />
            ) : (
              <>
                <UploadCloud className="w-10 h-10 text-stone-400 mb-3" />
                <p className="text-base text-stone-700 font-bold">
                  Drag &amp; drop or click to upload
                </p>
                <p className="text-xs text-stone-500 mt-1.5">
                  Supports JPG, PNG, WEBP, BMP, TIFF
                </p>
              </>
            )}
          </div>

          <button
            onClick={handleUpload}
            disabled={!file || loading}
            className="mt-auto w-full py-3.5 bg-stone-800 hover:bg-stone-900 rounded-xl font-bold text-base text-white disabled:opacity-50 transition-all shadow-sm flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>{loading ? 'Analyzing Specimen...' : 'Classify Otolith'}</span>
          </button>
        </div>

        <div className="lg:col-span-7 glass-panel p-6 sm:p-8 flex flex-col">
          <div className="flex items-center justify-between border-b border-stone-200 pb-4 mb-6">
            <h2 className="text-2xl font-bold text-stone-800">Analysis Results</h2>
            {result?.model_used && (
              <span className="text-xs font-bold uppercase px-3 py-1 rounded-full bg-stone-100 text-stone-700 border border-stone-200">
                Mode: {result.model_used.replace('_', '-')}
              </span>
            )}
          </div>

          {result ? (
            <Motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 bg-orange-50 border border-orange-100 rounded-xl shadow-sm">
                  <p className="text-xs text-stone-500 mb-1 font-bold uppercase tracking-wider">
                    Predicted Species
                  </p>
                  <h3 className="text-3xl font-extrabold text-orange-700">
                    {result.class}
                  </h3>
                </div>

                <div className="p-5 bg-amber-50 border border-amber-100 rounded-xl shadow-sm flex flex-col justify-center">
                  <p className="text-xs text-stone-500 mb-2 font-bold uppercase tracking-wider">
                    Confidence Score
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-3 bg-stone-200 rounded-full overflow-hidden shadow-inner">
                      <Motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${result.confidence * 100}%` }}
                        className="h-full bg-orange-600 rounded-full"
                      />
                    </div>
                    <span className="font-extrabold text-stone-800 text-lg">
                      {(result.confidence * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
                  Top-5 Species Probability Distribution
                </h3>
                <div className="space-y-2.5">
                  {topPredictions.map((item) => (
                    <div key={item.class} className="flex items-center gap-3 text-sm">
                      <span className="w-24 font-bold text-stone-700 shrink-0">
                        {item.class}
                      </span>
                      <div className="flex-1 h-2.5 bg-stone-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-stone-700 rounded-full transition-all"
                          style={{ width: `${Math.max(2, item.confidence * 100)}%` }}
                        />
                      </div>
                      <span className="w-14 text-right font-semibold text-stone-600">
                        {(item.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {result.models && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-stone-200">
                  <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
                    <p className="text-xs font-bold uppercase text-stone-500">
                      Neuro-Fuzzy ResNet-18
                    </p>
                    <p className="text-base font-extrabold text-stone-800 mt-0.5">
                      {result.models.neuro_fuzzy?.class || 'N/A'}{' '}
                      <span className="text-xs font-semibold text-stone-500">
                        (
                        {result.models.neuro_fuzzy
                          ? `${(result.models.neuro_fuzzy.confidence * 100).toFixed(1)}%`
                          : 'N/A'}
                        )
                      </span>
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200">
                    <p className="text-xs font-bold uppercase text-stone-500">
                      STFT-DA (Contour)
                    </p>
                    <p className="text-base font-extrabold text-stone-800 mt-0.5">
                      {result.models.stft_da?.class || 'No Contour'}{' '}
                      <span className="text-xs font-semibold text-stone-500">
                        {result.models.stft_da
                          ? `(${(result.models.stft_da.confidence * 100).toFixed(1)}%)`
                          : ''}
                      </span>
                    </p>
                  </div>
                </div>
              )}

              <button
                onClick={handleSaveToPokedex}
                disabled={saving}
                className="w-full py-3 bg-stone-800 hover:bg-stone-900 disabled:opacity-50 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <BookmarkPlus className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save to Pokedex'}</span>
              </button>
            </Motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center flex-1 text-stone-400 min-h-[260px] font-medium text-center">
              <p>Upload an otolith specimen and run classification to inspect species probabilities.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Classify;
