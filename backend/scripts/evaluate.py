import json
import os
import sys
import time
import numpy as np
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix

# Allow running from repo root or backend/scripts
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(SCRIPT_DIR)
ROOT_DIR = os.path.dirname(BACKEND_DIR)
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import ml.classifier as clf


def evaluate_all():
    clf.load_model()
    test_dir = os.path.join(ROOT_DIR, 'Data', 'test')
    train_dir = os.path.join(ROOT_DIR, 'Data', 'train')
    if not os.path.isdir(test_dir):
        raise FileNotFoundError(f"Test dataset directory not found: {test_dir}")

    classes = clf.class_names
    class_to_idx = {name: i for i, name in enumerate(classes)}

    train_counts = {}
    if os.path.isdir(train_dir):
        for c in classes:
            cdir = os.path.join(train_dir, c)
            train_counts[c] = len([f for f in os.listdir(cdir) if f.lower().endswith(('.jpg', '.jpeg', '.png'))]) if os.path.isdir(cdir) else 0

    y_true = []
    preds_nf, preds_stft, preds_ens = [], [], []
    t_nf, t_stft, t_ens = 0.0, 0.0, 0.0

    for cls in classes:
        cls_dir = os.path.join(test_dir, cls)
        if not os.path.isdir(cls_dir):
            continue
        for fname in sorted(os.listdir(cls_dir)):
            if not fname.lower().endswith(('.jpg', '.jpeg', '.png')):
                continue
            fpath = os.path.join(cls_dir, fname)
            y_true.append(class_to_idx[cls])

            t0 = time.perf_counter()
            res = clf.predict(fpath, model_type='ensemble')
            t_ens += time.perf_counter() - t0

            nf_res = res['models']['neuro_fuzzy']
            stft_res = res['models']['stft_da']

            preds_ens.append(class_to_idx[res['class']])
            preds_nf.append(class_to_idx[nf_res['class']])
            preds_stft.append(class_to_idx[stft_res['class']] if stft_res else class_to_idx[nf_res['class']])

    def summarize(name, y_pred, total_time):
        acc = float(accuracy_score(y_true, y_pred))
        prec, rec, f1, _ = precision_recall_fscore_support(y_true, y_pred, average='macro', zero_division=0)
        cm = confusion_matrix(y_true, y_pred, labels=list(range(len(classes))))
        per_class = {}
        for i, c in enumerate(classes):
            row_sum = int(cm[i].sum())
            per_class[c] = {
                "correct": int(cm[i, i]),
                "total": row_sum,
                "accuracy": float(cm[i, i] / row_sum) if row_sum > 0 else 0.0,
                "train_samples": train_counts.get(c, 0),
            }
        return {
            "name": name,
            "accuracy": acc,
            "macro_precision": float(prec),
            "macro_recall": float(rec),
            "macro_f1": float(f1),
            "correct": int(sum(1 for yt, yp in zip(y_true, y_pred) if yt == yp)),
            "total": len(y_true),
            "avg_inference_ms": round((total_time / len(y_true)) * 1000.0, 2) if y_true else 0.0,
            "per_class": per_class,
            "confusion_matrix": cm.tolist(),
        }

    benchmarks = {
        "dataset": {
            "num_classes": len(classes),
            "classes": classes,
            "train_total": int(sum(train_counts.values())),
            "test_total": len(y_true),
        },
        "models": {
            "neuro_fuzzy": summarize("Neuro-Fuzzy ResNet-18", preds_nf, t_ens),
            "stft_da": summarize("STFT-DA (Fourier + LDA)", preds_stft, t_ens),
            "ensemble": summarize("Hybrid Ensemble (0.4 NF + 0.6 STFT)", preds_ens, t_ens),
        }
    }

    out_path = os.path.join(BACKEND_DIR, 'ml', 'benchmarks.json')
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(benchmarks, f, indent=2)
    print(f"Benchmarks saved to {out_path}")
    for k, m in benchmarks["models"].items():
        print(f"  {m['name']}: {m['correct']}/{m['total']} ({m['accuracy']*100:.2f}%), macro F1={m['macro_f1']*100:.2f}%")


if __name__ == '__main__':
    evaluate_all()
