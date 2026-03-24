import os
import cv2
import joblib
import numpy as np
import scipy.signal
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image
from torchvision import models, transforms

DEFAULT_CLASS_NAMES = [
    'AriMac', 'Coilia', 'CryTru', 'DenRus', 'HexSag',
    'JohBel', 'JohCar', 'Nemcae', 'OstMil', 'OtoRub',
    'PanMic', 'PliArg', 'Setipinna'
]


class NeuroFuzzyClassifier(nn.Module):
    """Hybrid ResNet-18 feature extractor coupled with a differentiable fuzzy rule-center layer."""

    def __init__(self, num_classes=13, pretrained=False):
        super(NeuroFuzzyClassifier, self).__init__()
        weights = models.ResNet18_Weights.DEFAULT if pretrained else None
        self.backbone = models.resnet18(weights=weights)
        num_ftrs = self.backbone.fc.in_features
        self.backbone.fc = nn.Identity()

        self.fc1 = nn.Linear(num_ftrs, 128)
        self.bn1 = nn.BatchNorm1d(128)
        self.rule_centers = nn.Parameter(torch.randn(num_classes, 128))

    def forward(self, x):
        features = self.backbone(x)
        features = self.bn1(F.relu(self.fc1(features)))
        # Negative Euclidean distance to rule centers; Softmax(-dist) matches Gaussian fuzzy membership
        dist = torch.cdist(features, self.rule_centers)
        return -dist


def get_transform():
    return transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406],
                             std=[0.229, 0.224, 0.225])
    ])


# Global model state
model = None
stft_model = None
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
class_names = list(DEFAULT_CLASS_NAMES)


def _resolve_class_names(state_dict=None):
    train_dir = os.path.join(os.path.dirname(__file__), '..', '..', 'Data', 'train')
    if os.path.isdir(train_dir):
        dirs = sorted([d for d in os.listdir(train_dir) if os.path.isdir(os.path.join(train_dir, d))])
        if dirs:
            return dirs
    if state_dict is not None and 'rule_centers' in state_dict:
        num = state_dict['rule_centers'].shape[0]
        if num == len(DEFAULT_CLASS_NAMES):
            return list(DEFAULT_CLASS_NAMES)
        return [f"Class_{i}" for i in range(num)]
    return list(DEFAULT_CLASS_NAMES)


def load_model(weights_path=None, stft_path=None):
    global model, stft_model, class_names

    models_dir = os.path.join(os.path.dirname(__file__), 'models')
    if weights_path is None:
        weights_path = os.path.join(models_dir, 'saved_model.pth')
    if stft_path is None:
        stft_path = os.path.join(models_dir, 'stft_da_model.pkl')

    state_dict = None
    if os.path.exists(weights_path):
        state_dict = torch.load(weights_path, map_location=device, weights_only=True)

    class_names = _resolve_class_names(state_dict)
    num_classes = len(class_names)

    model = NeuroFuzzyClassifier(num_classes=num_classes, pretrained=(state_dict is None)).to(device)
    if state_dict is not None:
        model.load_state_dict(state_dict)
    else:
        print("Warning: Model weights not found. Using untrained model.")
    model.eval()

    if os.path.exists(stft_path):
        stft_model = joblib.load(stft_path)
    else:
        fallback_stft = os.path.join(
            os.path.dirname(__file__), '..', '..', 'Data', 'stft_da_analysis', 'stft_da_model.pkl'
        )
        if os.path.exists(fallback_stft):
            stft_model = joblib.load(fallback_stft)


def _extract_stft_features(image_path):
    """Extract 32-dim STFT (MAXABS + MAXANG) contour spectral features for STFT-DA."""
    img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    if img is None:
        return None

    border = np.concatenate([img[0, :], img[-1, :], img[:, 0], img[:, -1]])
    work = 255 - img if float(border.mean()) > 127.0 else img

    _, binary = cv2.threshold(work, 25, 255, cv2.THRESH_BINARY)
    contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if not contours:
        _, binary = cv2.threshold(work, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    if not contours:
        return None

    c = max(contours, key=cv2.contourArea)
    if cv2.contourArea(c) < 50:
        return None
    m = cv2.moments(c)
    if m['m00'] == 0:
        return None

    cx, cy = m['m10'] / m['m00'], m['m01'] / m['m00']
    pts = c.reshape(-1, 2)
    dx, dy = pts[:, 0] - cx, pts[:, 1] - cy
    distances = np.hypot(dx, dy)
    angles = np.arctan2(dy, dx)

    idx = np.argsort(angles)
    angles, distances = angles[idx], distances[idx]
    uniform_angles = np.linspace(-np.pi, np.pi, 1000)
    resampled = np.interp(uniform_angles, angles, distances)

    wind = scipy.signal.windows.gaussian(100, std=10)
    _, _, zxx = scipy.signal.stft(resampled, fs=2.0 * np.pi, window=wind, nperseg=100, noverlap=40)

    z_abs = np.abs(zxx)
    z_ang = np.angle(zxx)
    z_abs_z = (z_abs - np.mean(z_abs)) / (np.std(z_abs) + 1e-8)
    z_ang_z = (z_ang - np.mean(z_ang)) / (np.std(z_ang) + 1e-8)

    max_abs = np.max(z_abs_z, axis=0)
    max_ang = np.max(z_ang_z, axis=0)
    if len(max_abs) < 16:
        max_abs = np.pad(max_abs, (0, 16 - len(max_abs)), mode='constant')
        max_ang = np.pad(max_ang, (0, 16 - len(max_ang)), mode='constant')
    else:
        max_abs = max_abs[:16]
        max_ang = max_ang[:16]

    return np.concatenate((max_abs, max_ang))


def _format_probs(probs):
    pred_idx = int(np.argmax(probs))
    ranked = sorted(
        [{"class": class_names[i], "confidence": float(probs[i])} for i in range(len(class_names))],
        key=lambda item: item["confidence"],
        reverse=True,
    )
    return {
        "class": class_names[pred_idx] if pred_idx < len(class_names) else f"Class_{pred_idx}",
        "confidence": float(probs[pred_idx]),
        "all_probs": {class_names[i]: float(probs[i]) for i in range(len(class_names))},
        "top_predictions": ranked[:5],
    }


def predict(image_path, model_type="ensemble"):
    if model is None:
        load_model()

    valid_modes = {"ensemble", "neuro_fuzzy", "stft_da"}
    if model_type not in valid_modes:
        model_type = "ensemble"

    image = Image.open(image_path).convert('RGB')
    input_tensor = get_transform()(image).unsqueeze(0).to(device)

    with torch.no_grad():
        output = model(input_tensor)
        nf_probs = F.softmax(output, dim=1)[0].cpu().numpy()

    nf_result = _format_probs(nf_probs)

    stft_probs = None
    stft_result = None
    if stft_model is not None:
        feats = _extract_stft_features(image_path)
        if feats is not None:
            stft_probs = stft_model.predict_proba(feats.reshape(1, -1))[0]
            stft_result = _format_probs(stft_probs)

    if model_type == "stft_da":
        if stft_result is None:
            raise ValueError("STFT-DA could not extract a valid otolith contour from this image.")
        primary = dict(stft_result)
        used = "stft_da"
    elif model_type == "neuro_fuzzy" or stft_probs is None:
        primary = dict(nf_result)
        used = "neuro_fuzzy"
    else:
        ens_probs = 0.4 * nf_probs + 0.6 * stft_probs
        primary = _format_probs(ens_probs)
        used = "ensemble"

    primary["model_used"] = used
    primary["models"] = {
        "neuro_fuzzy": nf_result,
        "stft_da": stft_result,
    }
    return primary
