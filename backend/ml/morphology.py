import cv2
import numpy as np

def analyze_morphology(image_path):
    # Load image
    img = cv2.imread(image_path)
    if img is None:
        raise ValueError("Could not load image")
        
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # Pre-processing (blur to reduce noise)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)
    
    # Edge detection
    edges = cv2.Canny(blurred, 50, 150)
    
    # Find contours
    contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    
    if not contours:
        return {"error": "No otolith boundary detected"}
        
    # Get the largest contour assuming it's the otolith
    main_contour = max(contours, key=cv2.contourArea)
    
    # Calculate geometric features
    area = cv2.contourArea(main_contour)
    perimeter = cv2.arcLength(main_contour, True)
    
    # Bounding box for length and width
    x, y, w, h = cv2.boundingRect(main_contour)
    length = max(w, h)
    width = min(w, h)
    
    # Derived parameters
    aspect_ratio = length / width if width > 0 else 0
    circularity = (4 * np.pi * area) / (perimeter ** 2) if perimeter > 0 else 0
    
    # Heuristic for growth rate / rings
    # We can use edge density inside the boundary as a proxy for rings
    mask = np.zeros_like(gray)
    cv2.drawContours(mask, [main_contour], -1, 255, -1)
    masked_edges = cv2.bitwise_and(edges, edges, mask=mask)
    edge_density = np.sum(masked_edges > 0) / area if area > 0 else 0
    
    growth_rate_estimate = "Fast" if edge_density < 0.05 else "Moderate" if edge_density < 0.1 else "Slow (Many Rings)"
    environment_estimate = "Stable" if circularity > 0.6 else "Variable/Turbulent"
    
    return {
        "area_px2": float(area),
        "perimeter_px": float(perimeter),
        "length_px": float(length),
        "width_px": float(width),
        "aspect_ratio": float(aspect_ratio),
        "circularity": float(circularity),
        "growth_rate_estimate": growth_rate_estimate,
        "environment_estimate": environment_estimate
    }
