import React, { useEffect, useState } from 'react';
import { motion as Motion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
import { api } from '../api';

const MODEL_KEYS = ['ensemble', 'stft_da', 'neuro_fuzzy'];

const Benchmarks = () => {
  const [metrics, setMetrics] = useState(null);
  const [activeModel, setActiveModel] = useState('ensemble');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let ignore = false;
    api
      .get('/api/models/metrics')
      .then((res) => {
        if (!ignore) {
          setMetrics(res.data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!ignore) {
          setErrorMsg('Could not load benchmark metrics from the backend.');
          setLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto mt-16 text-center text-stone-500 font-semibold">
        Loading model evaluation benchmarks...
      </div>
    );
  }

  if (errorMsg || !metrics) {
    return (
      <div className="max-w-4xl mx-auto mt-12 p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-red-600" />
        <span>{errorMsg || 'No benchmark data available.'}</span>
      </div>
    );
  }

  const classes = metrics.dataset?.classes || [];
  const selectedStats = metrics.models?.[activeModel];

  return (
    <div className="max-w-6xl mx-auto mt-6 sm:mt-10 space-y-8">
      <div className="text-center">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-800">
          Model Benchmarks &amp; Evaluation
        </h1>
        <p className="text-stone-600 mt-2">
          Evaluated across {metrics.dataset.test_total} held-out test specimens ({metrics.dataset.num_classes} fish species, {metrics.dataset.train_total} training specimens).
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {MODEL_KEYS.map((key) => {
          const m = metrics.models[key];
          if (!m) return null;
          const isSelected = activeModel === key;
          return (
            <Motion.button
              key={key}
              type="button"
              whileHover={{ y: -2 }}
              onClick={() => setActiveModel(key)}
              className={`glass-panel p-6 text-left transition-all ${
                isSelected ? 'ring-2 ring-orange-500 border-orange-300' : 'hover:border-stone-300'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  {key.replace('_', '-')}
                </span>
                {key === 'ensemble' && (
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-800">
                    Best Accuracy
                  </span>
                )}
              </div>
              <h2 className="text-lg font-extrabold text-stone-800">{m.name}</h2>
              <p className="text-4xl font-extrabold text-orange-700 mt-3">
                {(m.accuracy * 100).toFixed(2)}%
              </p>
              <p className="text-xs text-stone-500 font-semibold mt-1">
                {m.correct} / {m.total} correct
              </p>
              <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-stone-200 text-xs">
                <div>
                  <span className="text-stone-500 block">Precision</span>
                  <span className="font-bold text-stone-800">
                    {(m.macro_precision * 100).toFixed(1)}%
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 block">Recall</span>
                  <span className="font-bold text-stone-800">
                    {(m.macro_recall * 100).toFixed(1)}%
                  </span>
                </div>
                <div>
                  <span className="text-stone-500 block">Macro F1</span>
                  <span className="font-bold text-stone-800">
                    {(m.macro_f1 * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            </Motion.button>
          );
        })}
      </div>

      {selectedStats && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 glass-panel p-6">
            <h3 className="text-xl font-bold text-stone-800 mb-4">
              Per-Class Accuracy — {selectedStats.name}
            </h3>
            <div className="space-y-3">
              {classes.map((cls) => {
                const stat = selectedStats.per_class[cls];
                const pct = stat ? stat.accuracy * 100 : 0;
                return (
                  <div key={cls} className="text-sm">
                    <div className="flex justify-between font-semibold text-stone-700 mb-1">
                      <span>{cls}</span>
                      <span>
                        {stat?.correct}/{stat?.total} ({pct.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="h-2.5 bg-stone-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 90
                            ? 'bg-emerald-500'
                            : pct >= 75
                              ? 'bg-orange-500'
                              : 'bg-red-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 glass-panel p-6 overflow-x-auto">
            <h3 className="text-xl font-bold text-stone-800 mb-2">
              Confusion Matrix — {selectedStats.name}
            </h3>
            <p className="text-xs text-stone-500 mb-4">
              Rows: Ground Truth | Columns: Predicted Species
            </p>
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr>
                  <th className="p-1.5 text-left text-stone-500 font-bold">True \ Pred</th>
                  {classes.map((c) => (
                    <th key={c} className="p-1 text-center font-bold text-stone-600">
                      {c.slice(0, 4)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selectedStats.confusion_matrix.map((row, rIdx) => (
                  <tr key={classes[rIdx]}>
                    <td className="p-1.5 font-bold text-stone-700">{classes[rIdx]}</td>
                    {row.map((val, cIdx) => {
                      const isDiag = rIdx === cIdx;
                      const bg =
                        val === 0
                          ? 'bg-stone-50 text-stone-300'
                          : isDiag
                            ? 'bg-emerald-100 text-emerald-900 font-extrabold'
                            : 'bg-orange-100 text-orange-900 font-bold';
                      return (
                        <td
                          key={`${rIdx}-${cIdx}`}
                          className={`p-1.5 text-center border border-stone-100 ${bg}`}
                        >
                          {val}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Benchmarks;
