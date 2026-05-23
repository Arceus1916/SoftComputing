import torch
import torch.nn as nn
import torch.nn.functional as F
from torchvision import transforms, models
from PIL import Image
import os

# Define a hybrid CNN + Fuzzy inference model
class NeuroFuzzyClassifier(nn.Module):
    def __init__(self, num_classes=14):	
        super(NeuroFuzzyClassifier, self).__init__()
        # Pretrained ResNet-18 Backbone
        self.backbone = models.resnet18(weights=models.ResNet18_Weights.DEFAULT)
        # We find the number of features the ResNet generates before the final FC
        num_ftrs = self.backbone.fc.in_features
        # Strip the classification head off the ResNet
        self.backbone.fc = nn.Identity()
        
        # We project the features to a typical space and compute distances to "rules"
        self.fc1 = nn.Linear(num_ftrs, 128)
        self.bn1 = nn.BatchNorm1d(128) # Stabilize features to prevent exploding distances
        self.rule_centers = nn.Parameter(torch.randn(num_classes, 128))
    
    def forward(self, x):
        # Extract deep features from the image
        features = self.backbone(x)
        features = self.bn1(F.relu(self.fc1(features)))
        
        # Fuzzy Inference: Calculate distance from features to rule centers
        # We return the negative distance. PyTorch's CrossEntropyLoss integrates Softmax,
        # so Softmax(-dist) precisely mathematically matches normalized Gaussian memberships!
        dist = torch.cdist(features, self.rule_centers)
        return -dist

def get_transform():
    return transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406],
                             std=[0.229, 0.224, 0.225])
    ])

# Global instance
model = None
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
class_names = []  # Will be loaded based on subfolders or model config

def load_model(weights_path=None):
    global model, class_names
    
    if weights_path is None:
        weights_path = os.path.join(os.path.dirname(__file__), 'models', 'saved_model.pth')
        
    # We load static class names for simplicity if model isn't saved yet
    # Adjust this dynamically in production
    train_dir = os.path.join(os.path.dirname(__file__), '..', '..', 'Data', 'train')
    if os.path.exists(train_dir):
        class_names = sorted(os.listdir(train_dir))
    else:
        class_names = [f"Class_{i}" for i in range(14)] # default fallback
        
    num_classes = len(class_names)
    model = NeuroFuzzyClassifier(num_classes=num_classes).to(device)
    
    if os.path.exists(weights_path):
        model.load_state_dict(torch.load(weights_path, map_location=device))
    else:
        print("Warning: Model weights not found. Using untrained model.")
    model.eval()

def predict(image_path):
    if model is None:
        load_model()
        
    image = Image.open(image_path).convert('RGB')
    transform = get_transform()
    input_tensor = transform(image).unsqueeze(0).to(device)
    
    with torch.no_grad():
        output = model(input_tensor)
        probabilities = F.softmax(output, dim=1)[0].cpu().numpy()
        pred_idx = probabilities.argmax()
        
    return {
        "class": class_names[pred_idx] if pred_idx < len(class_names) else f"Class_{pred_idx}",
        "confidence": float(probabilities[pred_idx]),
        "all_probs": {class_names[i]: float(probabilities[i]) for i in range(len(class_names))}
    }
