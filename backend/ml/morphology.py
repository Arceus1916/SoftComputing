import base64
import cv2
import numpy as np


def _segment_otolith(gray):
    """Segment the primary otolith contour using adaptive polarity + Otsu thresholding."""
    h, w = gray.shape
    border = np.concatenate([gray[0, :], gray[-1, :], gray[:, 0], gray[:, -1]])
    work = 255 - gray if float(border.mean()) > 127.0 else gray.copy()

    blurred = cv2.GaussianBlur(work, (5, 5), 0)
    _, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

    # Guard against Otsu picking near-zero noise on uniformly dark/low-contrast images
    if np.mean(thresh > 0) > 0.85 or float(work.max() - work.min()) < 15.0:
        _, thresh = cv2.threshold(blurred, 25, 255, cv2.THRESH_BINARY)

    k = max(3, int(min(h, w) * 0.01) | 1)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))
    closed = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel, iterations=2)
    cleaned = cv2.morphologyEx(closed, cv2.MORPH_OPEN, kernel, iterations=1)

    contours, _ = cv2.findContours(cleaned, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return None, work

    main_contour = max(contours, key=cv2.contourArea)
    area = cv2.contourArea(main_contour)
    if area < 100 or area < 0.003 * h * w:
        return None, work

    return main_contour, work


def _render_contour_preview(img, main_contour, cx, cy, rect):
    """Render an annotated preview with contour, bounding box, and centroid as a base64 PNG."""
    vis = img.copy()
    h, w = vis.shape[:2]
    thickness = max(2, int(min(h, w) * 0.004))

    x, y, bw, bh = rect
    cv2.drawContours(vis, [main_contour], -1, (0, 140, 255), thickness)
    cv2.rectangle(vis, (x, y), (x + bw, y + bh), (45, 175, 110), thickness)
    cv2.circle(vis, (int(round(cx)), int(round(cy))), thickness * 2, (255, 80, 50), -1)

    max_dim = 640
    scale = min(1.0, max_dim / float(max(h, w)))
    if scale < 1.0:
        vis = cv2.resize(vis, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)

    ok, buf = cv2.imencode('.png', vis)
    if not ok:
        return None
    b64 = base64.b64encode(buf.tobytes()).decode('ascii')
    return f"data:image/png;base64,{b64}"


def analyze_morphology(image_path, include_preview=True):
    """Extract geometric and heuristic morphological descriptors from an otolith image."""
    img = cv2.imread(image_path)
    if img is None:
        raise ValueError("Could not load image")

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    main_contour, work = _segment_otolith(gray)
    if main_contour is None:
        return {"error": "No otolith boundary detected. Ensure the otolith is clearly visible against a contrasting background."}

    area = float(cv2.contourArea(main_contour))
    perimeter = float(cv2.arcLength(main_contour, True))

    x, y, w, h = cv2.boundingRect(main_contour)
    length = float(max(w, h))
    width = float(min(w, h))

    aspect_ratio = length / width if width > 0 else 0.0
    circularity = (4.0 * np.pi * area) / (perimeter ** 2) if perimeter > 0 else 0.0
    circularity = min(1.0, circularity)

    hull = cv2.convexHull(main_contour)
    hull_area = float(cv2.contourArea(hull))
    solidity = area / hull_area if hull_area > 0 else 0.0
    rectangularity = area / float(w * h) if (w * h) > 0 else 0.0

    eccentricity = 0.0
    if len(main_contour) >= 5:
        (_, _), (ma, MA), _ = cv2.fitEllipse(main_contour)
        major = max(ma, MA)
        minor = min(ma, MA)
        if major > 0:
            eccentricity = float(np.sqrt(max(0.0, 1.0 - (minor / major) ** 2)))

    moments = cv2.moments(main_contour)
    if moments['m00'] > 0:
        cx = moments['m10'] / moments['m00']
        cy = moments['m01'] / moments['m00']
    else:
        cx, cy = x + w / 2.0, y + h / 2.0

    # Internal ring / texture proxy using Canny edge density strictly inside the segmented mask
    blurred = cv2.GaussianBlur(work, (5, 5), 0)
    edges = cv2.Canny(blurred, 40, 120)
    mask = np.zeros_like(gray)
    cv2.drawContours(mask, [main_contour], -1, 255, -1)
    # Erode slightly so the outer boundary itself isn't counted as internal ring texture
    erode_k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    inner_mask = cv2.erode(mask, erode_k, iterations=2)
    masked_edges = cv2.bitwise_and(edges, edges, mask=inner_mask)
    inner_area = float(np.sum(inner_mask > 0)) or area
    edge_density = float(np.sum(masked_edges > 0)) / inner_area if inner_area > 0 else 0.0

    growth_rate_estimate = (
        "Fast" if edge_density < 0.03
        else "Moderate" if edge_density < 0.07
        else "Slow (Many Rings)"
    )
    environment_estimate = "Stable" if circularity > 0.65 else "Variable / Turbulent"

    result = {
        "area_px2": area,
        "perimeter_px": perimeter,
        "length_px": length,
        "width_px": width,
        "aspect_ratio": float(aspect_ratio),
        "circularity": float(circularity),
        "solidity": float(solidity),
        "rectangularity": float(rectangularity),
        "eccentricity": float(eccentricity),
        "edge_density": float(edge_density),
        "growth_rate_estimate": growth_rate_estimate,
        "environment_estimate": environment_estimate,
    }

    if include_preview:
        preview = _render_contour_preview(img, main_contour, cx, cy, (x, y, w, h))
        if preview:
            result["contour_preview"] = preview

    return result
