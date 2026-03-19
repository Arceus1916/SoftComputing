import json
import os
import subprocess
import sys

notebook_content = {
 "cells": [
  {
   "cell_type": "markdown",
   "metadata": {},
   "source": [
    "# Short-Time Fourier Transform and Discriminant Analysis (STFT-DA) Classifier\n",
    "Run this notebook to train the STFT-DA Otolith model and output results."
   ]
  },
  {
   "cell_type": "code",
   "execution_count": None,
   "metadata": {},
   "outputs": [],
   "source": [
    "import os\n",
    "import cv2\n",
    "import numpy as np\n",
    "import scipy.signal\n",
    "import matplotlib.pyplot as plt\n",
    "import seaborn as sns\n",
    "from sklearn.discriminant_analysis import LinearDiscriminantAnalysis\n",
    "from sklearn.metrics import confusion_matrix, accuracy_score\n",
    "import joblib\n",
    "\n",
    "current_dir = os.getcwd()\n",
    "data_dir = os.path.dirname(current_dir)\n",
    "train_dir = os.path.join(data_dir, 'train')\n",
    "test_dir = os.path.join(data_dir, 'test')"
   ]
  },
  {
   "cell_type": "code",
   "execution_count": None,
   "metadata": {},
   "outputs": [],
   "source": [
    "def extract_contour_1d(image_path):\n",
    "    img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)\n",
    "    if img is None:\n",
    "        return None\n",
    "    # Thresholding as per paper\n",
    "    _, binary = cv2.threshold(img, 25, 255, cv2.THRESH_BINARY)  # 0.1 threshold -> 25/255\n",
    "    contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)\n",
    "    if not contours:\n",
    "        return None\n",
    "    c = max(contours, key=cv2.contourArea)\n",
    "    M = cv2.moments(c)\n",
    "    if M['m00'] == 0:\n",
    "        return None\n",
    "    cx, cy = M['m10']/M['m00'], M['m01']/M['m00']\n",
    "    \n",
    "    c = c.reshape(-1, 2)\n",
    "    dx, dy = c[:, 0] - cx, c[:, 1] - cy\n",
    "    distances = np.hypot(dx, dy)\n",
    "    angles = np.arctan2(dy, dx)\n",
    "    \n",
    "    # Sort by angle\n",
    "    idx = np.argsort(angles)\n",
    "    angles, distances = angles[idx], distances[idx]\n",
    "    \n",
    "    # Resample to 1000 points\n",
    "    uniform_angles = np.linspace(-np.pi, np.pi, 1000)\n",
    "    resampled_dist = np.interp(uniform_angles, angles, distances)\n",
    "    return resampled_dist\n"
   ]
  },
  {
   "cell_type": "code",
   "execution_count": None,
   "metadata": {},
   "outputs": [],
   "source": [
    "def extract_stft_features(signal):\n",
    "    # STFT with Gaussian window (100 pts), 40 points overlap -> 16 segments approximately\n",
    "    # nperseg=100, noverlap=40\n",
    "    wind = scipy.signal.windows.gaussian(100, std=10)\n",
    "    f, t, Zxx = scipy.signal.stft(signal, fs=2.0*np.pi, window=wind, nperseg=100, noverlap=40)\n",
    "    \n",
    "    Z_abs = np.abs(Zxx)\n",
    "    Z_ang = np.angle(Zxx)\n",
    "    \n",
    "    # Standardize by z-score\n",
    "    Z_abs_z = (Z_abs - np.mean(Z_abs)) / (np.std(Z_abs) + 1e-8)\n",
    "    Z_ang_z = (Z_ang - np.mean(Z_ang)) / (np.std(Z_ang) + 1e-8)\n",
    "    \n",
    "    # Max along frequencies (axis 0)\n",
    "    max_abs = np.max(Z_abs_z, axis=0)\n",
    "    max_ang = np.max(Z_ang_z, axis=0)\n",
    "    \n",
    "    # Fix length to exactly 16 segments\n",
    "    if len(max_abs) < 16:\n",
    "        max_abs = np.pad(max_abs, (0, 16 - len(max_abs)), mode='constant')\n",
    "        max_ang = np.pad(max_ang, (0, 16 - len(max_ang)), mode='constant')\n",
    "    else:\n",
    "        max_abs = max_abs[:16]\n",
    "        max_ang = max_ang[:16]\n",
    "        \n",
    "    return np.concatenate((max_abs, max_ang))\n"
   ]
  },
  {
   "cell_type": "code",
   "execution_count": None,
   "metadata": {},
   "outputs": [],
   "source": [
    "def load_dataset(directory):\n",
    "    X, y = [], []\n",
    "    classes = sorted([d for d in os.listdir(directory) if os.path.isdir(os.path.join(directory, d))])\n",
    "    class_map = {name: idx for idx, name in enumerate(classes)}\n",
    "    \n",
    "    for cls in classes:\n",
    "        cls_dir = os.path.join(directory, cls)\n",
    "        for f in os.listdir(cls_dir):\n",
    "            if f.lower().endswith(('.png', '.jpg', '.jpeg')):\n",
    "                sig = extract_contour_1d(os.path.join(cls_dir, f))\n",
    "                if sig is not None:\n",
    "                    feats = extract_stft_features(sig)\n",
    "                    X.append(feats)\n",
    "                    y.append(class_map[cls])\n",
    "    return np.array(X), np.array(y), classes\n",
    "    \n",
    "print('Extracting training features...')\n",
    "X_train, y_train, classes = load_dataset(train_dir)\n",
    "print(f'Training samples loaded: {len(X_train)}')\n",
    "print('Extracting testing features...')\n",
    "X_test, y_test, _ = load_dataset(test_dir)\n",
    "print(f'Testing samples loaded: {len(X_test)}')\n"
   ]
  },
  {
   "cell_type": "code",
   "execution_count": None,
   "metadata": {},
   "outputs": [],
   "source": [
    "print('Training Linear Discriminant Analysis...')\n",
    "model = LinearDiscriminantAnalysis()\n",
    "model.fit(X_train, y_train)\n",
    "\n",
    "train_acc = model.score(X_train, y_train) * 100\n",
    "test_acc = model.score(X_test, y_test) * 100\n",
    "print(f'Train Accuracy: {train_acc:.2f}%')\n",
    "print(f'Test Accuracy: {test_acc:.2f}%')\n",
    "\n",
    "y_pred = model.predict(X_test)\n",
    "cm = confusion_matrix(y_test, y_pred)\n",
    "acc_per_class = cm.diagonal() / cm.sum(axis=1) * 100\n"
   ]
  },
  {
   "cell_type": "code",
   "execution_count": None,
   "metadata": {},
   "outputs": [],
   "source": [
    "# Plot Accuracy Bar Chart\n",
    "plt.figure(figsize=(10, 5))\n",
    "x = np.arange(len(classes))\n",
    "plt.bar(x, acc_per_class, color='mediumpurple')\n",
    "plt.xticks(x, classes, rotation=45)\n",
    "plt.ylabel('Accuracy (%)')\n",
    "plt.title('STFT-DA Accuracy per Class')\n",
    "plt.axhline(test_acc, color='r', linestyle='--', label=f'Overall Test Acc: {test_acc:.2f}%')\n",
    "plt.legend()\n",
    "plt.tight_layout()\n",
    "plot_path = os.path.join(current_dir, 'stft_da_accuracy_plot.png')\n",
    "plt.savefig(plot_path)\n",
    "plt.show()\n",
    "print(f\"Saved Accuracy Plot to {plot_path}\")\n"
   ]
  },
  {
   "cell_type": "code",
   "execution_count": None,
   "metadata": {},
   "outputs": [],
   "source": [
    "# Save Confusion Matrix\n",
    "plt.figure(figsize=(10, 8))\n",
    "sns.heatmap(cm, annot=True, fmt='d', cmap='Purples', xticklabels=classes, yticklabels=classes)\n",
    "plt.xlabel('Predicted')\n",
    "plt.ylabel('Ground Truth')\n",
    "plt.title('STFT-DA Confusion Matrix')\n",
    "plt.tight_layout()\n",
    "cm_path = os.path.join(current_dir, 'stft_da_confusion_matrix.png')\n",
    "plt.savefig(cm_path)\n",
    "plt.show()\n",
    "print(f\"Saved Confusion Matrix to {cm_path}\")\n"
   ]
  },
  {
   "cell_type": "code",
   "execution_count": None,
   "metadata": {},
   "outputs": [],
   "source": [
    "# Save model weights in this analysis directory\n",
    "save_path = os.path.join(current_dir, 'stft_da_model.pkl')\n",
    "import joblib\n",
    "joblib.dump(model, save_path)\n",
    "print(f\"Model securely persisted at {save_path}\")\n"
   ]
  }
 ],
 "metadata": {
  "kernelspec": {
   "display_name": "Python 3",
   "language": "python",
   "name": "python3"
  },
  "language_info": {
   "codemirror_mode": {"name": "ipython", "version": 3},
   "file_extension": ".py",
   "mimetype": "text/x-python",
   "name": "python",
   "nbconvert_exporter": "python",
   "pygments_lexer": "ipython3",
   "version": "3.8"
  }
 },
 "nbformat": 4,
 "nbformat_minor": 5
}

nb_path = os.path.join(os.getcwd(), 'train_stft_da.ipynb')
with open(nb_path, 'w', encoding='utf-8') as f:
    json.dump(notebook_content, f, indent=1)

print("Notebook generated. Now executing with nbconvert...")
subprocess.run([
    sys.executable, "-m", "jupyter", "nbconvert", 
    "--to", "notebook", 
    "--execute", 
    "--inplace", 
    nb_path
])
print("Notebook natively executed and outputs captured!")
