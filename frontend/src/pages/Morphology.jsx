import React, { useState } from 'react';
import { motion as Motion } from 'framer-motion';
import { UploadCloud, Microscope, AlertCircle, CheckCircle2, BookmarkPlus } from 'lucide-react';
import { api } from '../api';

const Morphology = () => {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [features, setFeatures] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [saveNotice, setSaveNotice] = useState('');

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
      setFeatures(null);
      setErrorMsg('');
      setSaveNotice('');
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    setErrorMsg('');
    setSaveNotice('');

    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await api.post('/api/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFeatures(res.data.features);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.error ||
          'Morphological analysis failed. Ensure the backend is running.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!features || !file) return;
    setSaving(true);
    setErrorMsg('');
    setSaveNotice('');

    try {
      const fd = new FormData();
      fd.append('fish_name', 'Morphology Analysis');
      const noteData = `Area: ${features.area_px2.toFixed(1)}px² | Aspect Ratio: ${features.aspect_ratio.toFixed(2)} | Circularity: ${features.circularity.toFixed(2)} | Solidity: ${features.solidity.toFixed(2)} | Est. Growth: ${features.growth_rate_estimate}`;
      fd.append('notes', noteData);
      fd.append('image', file);
      await api.post('/api/entries', fd);
      setSaveNotice('Saved morphological record to Pokedex registry.');
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to save to Pokedex.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto mt-6 sm:mt-10">
      <div className="text-center mb-8">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-800">
          Morphological Analysis
        </h1>
        <p className="text-stone-600 mt-2">
          Adaptive Otsu segmentation, contour boundary extraction, and geometric shape descriptors.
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
                <img
                  src={preview}
                  alt="Preview"
                  className="max-h-[200px] rounded-lg object-contain"
                />
              ) : (
                <>
                  <UploadCloud className="w-10 h-10 text-stone-400 mb-2" />
                  <p className="text-stone-700 font-bold">Upload Otolith Image</p>
                  <p className="text-xs text-stone-500 mt-1">JPG, PNG, WEBP, TIFF</p>
                </>
              )}
            </div>

            <button
              onClick={handleAnalyze}
              disabled={!file || loading}
              className="w-full py-3.5 bg-stone-800 hover:bg-stone-900 rounded-xl font-bold text-base text-white disabled:opacity-50 transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <Microscope className="w-4 h-4" />
              <span>{loading ? 'Processing...' : 'Extract Features'}</span>
            </button>
          </div>

          {features?.contour_preview && (
            <div className="glass-panel p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-3">
                Detected Contour &amp; Bounding Box
              </p>
              <img
                src={features.contour_preview}
                alt="Segmented otolith contour"
                className="w-full rounded-xl border border-stone-200 object-contain bg-black"
              />
              <p className="text-[11px] text-stone-500 mt-2">
                Orange: primary otolith boundary | Green: bounding box | Red dot: barycenter
              </p>
            </div>
          )}
        </div>

        <div className="w-full lg:w-2/3 glass-panel p-6 sm:p-8 flex flex-col">
          <h2 className="text-2xl font-bold mb-6 border-b border-stone-200 pb-4 text-stone-800">
            Extracted Characteristics
          </h2>

          {features ? (
            <Motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                <p className="text-xs text-stone-500 font-bold uppercase">Area</p>
                <p className="text-2xl font-extrabold text-stone-800 mt-1">
                  {features.area_px2.toFixed(0)}{' '}
                  <span className="text-xs font-semibold text-stone-500">px²</span>
                </p>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                <p className="text-xs text-stone-500 font-bold uppercase">Perimeter</p>
                <p className="text-2xl font-extrabold text-stone-800 mt-1">
                  {features.perimeter_px.toFixed(1)}{' '}
                  <span className="text-xs font-semibold text-stone-500">px</span>
                </p>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                <p className="text-xs text-stone-500 font-bold uppercase">Dimensions (L × W)</p>
                <p className="text-lg font-extrabold text-stone-800 mt-1.5">
                  {features.length_px.toFixed(0)} × {features.width_px.toFixed(0)} px
                </p>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                <p className="text-xs text-stone-500 font-bold uppercase">Aspect Ratio</p>
                <p className="text-2xl font-extrabold text-stone-800 mt-1">
                  {features.aspect_ratio.toFixed(3)}
                </p>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                <p className="text-xs text-stone-500 font-bold uppercase">Circularity</p>
                <p className="text-2xl font-extrabold text-stone-800 mt-1">
                  {features.circularity.toFixed(3)}
                </p>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                <p className="text-xs text-stone-500 font-bold uppercase">Solidity</p>
                <p className="text-2xl font-extrabold text-stone-800 mt-1">
                  {features.solidity.toFixed(3)}
                </p>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                <p className="text-xs text-stone-500 font-bold uppercase">Rectangularity</p>
                <p className="text-2xl font-extrabold text-stone-800 mt-1">
                  {features.rectangularity.toFixed(3)}
                </p>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                <p className="text-xs text-stone-500 font-bold uppercase">Eccentricity</p>
                <p className="text-2xl font-extrabold text-stone-800 mt-1">
                  {features.eccentricity.toFixed(3)}
                </p>
              </div>

              <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
                <p className="text-xs text-stone-500 font-bold uppercase">Ring Edge Density</p>
                <p className="text-2xl font-extrabold text-stone-800 mt-1">
                  {(features.edge_density * 100).toFixed(2)}%
                </p>
              </div>

              <div className="col-span-full mt-2 space-y-3">
                <h3 className="text-sm font-extrabold uppercase tracking-wider text-stone-500">
                  Heuristic Inferences
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-orange-50 p-4 rounded-xl border border-orange-100">
                    <p className="text-xs text-stone-600 font-bold uppercase">Est. Growth Rate</p>
                    <p className="text-xl font-extrabold text-orange-800 mt-1">
                      {features.growth_rate_estimate}
                    </p>
                  </div>
                  <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                    <p className="text-xs text-stone-600 font-bold uppercase">Env. Stability</p>
                    <p className="text-xl font-extrabold text-emerald-800 mt-1">
                      {features.environment_estimate}
                    </p>
                  </div>
                </div>
              </div>

              <div className="col-span-full mt-2">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="w-full py-3 bg-stone-800 hover:bg-stone-900 disabled:opacity-50 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  <BookmarkPlus className="w-4 h-4" />
                  <span>{saving ? 'Saving...' : 'Save Data to Pokedex'}</span>
                </button>
              </div>
            </Motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center flex-1 text-stone-400 font-medium min-h-[300px]">
              <p>Run morphological analysis to extract geometric contours and shape descriptors.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Morphology;
