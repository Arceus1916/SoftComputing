# Otolith Analysis and Classification System

An end-to-end full-stack platform for fish otolith species classification, contour morphological analysis, benchmark visualization, and specimen cataloguing across **13 fish species**.

## Dual-Approach Classification Architecture

- **Hybrid Ensemble (94.62% Test Accuracy, 94.67% Macro F1)**: Combines Neuro-Fuzzy ResNet-18 probabilities with STFT-DA spectral contour probabilities (`0.4 * NF + 0.6 * STFT-DA`).
- **STFT-DA (`Data/stft_da_analysis/` & `backend/ml/models/stft_da_model.pkl` — 92.31% Test Accuracy)**: Extracts a 1D polar contour signal around the otolith barycenter, computes Short-Time Fourier Transform (STFT) MAXABS & MAXANG descriptors (32 features), and classifies via Linear Discriminant Analysis (LDA).
- **Neuro-Fuzzy ResNet-18 (`backend/ml/classifier.py` — 86.92% Test Accuracy)**: ResNet-18 convolutional backbone projected into a 128-dimensional embedding space with differentiable Euclidean distance to learned fuzzy rule centers.
- **Morphology Pipeline (`backend/ml/morphology.py`)**: Adaptive polarity + Otsu thresholding + morphological filtering extracting area, perimeter, bounding box dimensions, aspect ratio, circularity, solidity, rectangularity, eccentricity, internal ring edge density, and visual contour overlays.
- **Pokedex Registry (`backend/models/models.py`)**: SQLite-backed CRUD registry for storing, searching, editing, and managing specimens.

## Species Classes (13)

`AriMac`, `Coilia`, `CryTru`, `DenRus`, `HexSag`, `JohBel`, `JohCar`, `Nemcae`, `OstMil`, `OtoRub`, `PanMic`, `PliArg`, `Setipinna`

---

## Local Setup & Run

### 1. Backend (Flask + PyTorch + OpenCV)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

The API listens on `http://127.0.0.1:5000`.

Run backend tests:
```powershell
cd backend
python -m unittest discover -s tests -v
```

Recompute evaluation benchmarks (`backend/ml/benchmarks.json`):
```powershell
cd backend
python scripts/evaluate.py
```

### 2. Frontend (Vite + React + Tailwind CSS)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5173`. Vite automatically proxies `/api` and `/uploads` to `http://127.0.0.1:5000` during local development.

Run lint & production build check:
```powershell
cd frontend
npm run lint
npm run build
```

---

## Deployment (Vercel Frontend + Docker/Render Backend)

Because PyTorch, TorchVision, and OpenCV exceed Vercel's 250 MB serverless function bundle limit, the project is structured for clean split deployment:

1. **Deploy Backend (`backend/`)**:
   - Use the included `render.yaml` / `backend/Dockerfile` / `backend/Procfile` on Render, Railway, or any Docker host.
   - Set `CORS_ORIGINS` to your Vercel domain (or `*` for testing).
2. **Deploy Frontend to Vercel**:
   - Import the repository on Vercel (root `vercel.json` builds `frontend/` automatically, or set Root Directory to `frontend` which uses `frontend/vercel.json`).
   - Add environment variable `VITE_API_URL` pointing to your deployed backend URL (e.g., `https://otolith-classifier-api.onrender.com`, without a trailing slash).
   - Redeploy Vercel so the static bundle picks up `VITE_API_URL`.
