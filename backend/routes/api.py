import json
import os
import uuid
from flask import Blueprint, current_app, jsonify, request
from PIL import Image, UnidentifiedImageError
from werkzeug.utils import secure_filename
from config.database import db
import ml.classifier as classifier
from ml.morphology import analyze_morphology
from models.models import OtolithEntry

api_bp = Blueprint('api', __name__)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp', 'bmp', 'tif', 'tiff'}


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def _save_validated_upload(file, prefix=''):
    """Save an uploaded image to UPLOAD_FOLDER and verify it can be decoded."""
    if not file or file.filename == '' or not allowed_file(file.filename):
        return None, "Invalid or unsupported image file. Supported formats: PNG, JPG, JPEG, WEBP, BMP, TIFF."

    filename = secure_filename(f"{prefix}{uuid.uuid4()}_{file.filename}")
    filepath = os.path.join(current_app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)

    try:
        with Image.open(filepath) as img:
            img.verify()
    except (UnidentifiedImageError, OSError, ValueError):
        if os.path.exists(filepath):
            os.remove(filepath)
        return None, "Uploaded file is corrupted or not a valid image."

    return (filename, filepath), None


@api_bp.route('/health', methods=['GET'])
def health_check():
    if classifier.model is None:
        classifier.load_model()
    return jsonify({
        "status": "ok",
        "models_loaded": {
            "neuro_fuzzy": classifier.model is not None,
            "stft_da": classifier.stft_model is not None,
        },
        "num_classes": len(classifier.class_names),
        "classes": classifier.class_names,
    })


@api_bp.route('/models/metrics', methods=['GET'])
def get_model_metrics():
    benchmarks_path = os.path.join(os.path.dirname(__file__), '..', 'ml', 'benchmarks.json')
    if os.path.exists(benchmarks_path):
        with open(benchmarks_path, 'r', encoding='utf-8') as f:
            return jsonify(json.load(f))
    return jsonify({"error": "Benchmarks not generated yet."}), 404


@api_bp.route('/classify', methods=['POST'])
def classify_route():
    if 'image' not in request.files:
        return jsonify({"error": "No image provided"}), 400

    saved, err = _save_validated_upload(request.files['image'])
    if err:
        return jsonify({"error": err}), 400

    _, filepath = saved
    model_type = request.form.get('model') or request.args.get('model') or 'ensemble'

    try:
        result = classifier.predict(filepath, model_type=model_type)
        return jsonify({"success": True, "prediction": result})
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        # Clean up transient classification uploads so storage doesn't grow unboundedly
        if os.path.exists(filepath):
            try:
                os.remove(filepath)
            except OSError:
                pass


@api_bp.route('/analyze', methods=['POST'])
def analyze_route():
    if 'image' not in request.files:
        return jsonify({"error": "No image provided"}), 400

    saved, err = _save_validated_upload(request.files['image'])
    if err:
        return jsonify({"error": err}), 400

    _, filepath = saved
    try:
        result = analyze_morphology(filepath)
        if "error" in result:
            return jsonify(result), 400
        return jsonify({"success": True, "features": result})
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        if os.path.exists(filepath):
            try:
                os.remove(filepath)
            except OSError:
                pass


@api_bp.route('/entries', methods=['GET'])
def get_entries():
    entries = OtolithEntry.query.order_by(OtolithEntry.created_at.desc()).all()
    return jsonify([entry.to_dict() for entry in entries])


@api_bp.route('/entries', methods=['POST'])
def create_entry():
    fish_name = (request.form.get('fish_name') or '').strip()
    species_info = (request.form.get('species_info') or '').strip()
    location = (request.form.get('location') or '').strip()
    notes = (request.form.get('notes') or '').strip()

    if not fish_name:
        return jsonify({"error": "Fish name is required"}), 400

    image_path = None
    if 'image' in request.files and request.files['image'].filename != '':
        saved, err = _save_validated_upload(request.files['image'], prefix='entry_')
        if err:
            return jsonify({"error": err}), 400
        image_path, _ = saved

    entry = OtolithEntry(
        fish_name=fish_name,
        species_info=species_info,
        location=location,
        notes=notes,
        image_path=image_path
    )

    db.session.add(entry)
    db.session.commit()

    return jsonify({"success": True, "entry": entry.to_dict()}), 201


@api_bp.route('/entries/<int:entry_id>', methods=['PUT'])
def update_entry(entry_id):
    entry = db.session.get(OtolithEntry, entry_id)
    if not entry:
        return jsonify({"error": "Entry not found"}), 404

    fish_name = request.form.get('fish_name')
    if fish_name is not None:
        fish_name = fish_name.strip()
        if not fish_name:
            return jsonify({"error": "Fish name cannot be empty"}), 400
        entry.fish_name = fish_name

    if 'species_info' in request.form:
        entry.species_info = request.form.get('species_info', '').strip()
    if 'location' in request.form:
        entry.location = request.form.get('location', '').strip()
    if 'notes' in request.form:
        entry.notes = request.form.get('notes', '').strip()

    if 'image' in request.files and request.files['image'].filename != '':
        saved, err = _save_validated_upload(request.files['image'], prefix='entry_')
        if err:
            return jsonify({"error": err}), 400
        old_path = entry.image_path
        entry.image_path = saved[0]
        if old_path:
            old_full = os.path.join(current_app.config['UPLOAD_FOLDER'], old_path)
            if os.path.exists(old_full):
                try:
                    os.remove(old_full)
                except OSError:
                    pass

    db.session.commit()
    return jsonify({"success": True, "entry": entry.to_dict()})


@api_bp.route('/entries/<int:entry_id>', methods=['DELETE'])
def delete_entry(entry_id):
    entry = db.session.get(OtolithEntry, entry_id)
    if not entry:
        return jsonify({"error": "Entry not found"}), 404

    image_path = entry.image_path
    db.session.delete(entry)
    db.session.commit()

    if image_path:
        full_path = os.path.join(current_app.config['UPLOAD_FOLDER'], image_path)
        if os.path.exists(full_path):
            try:
                os.remove(full_path)
            except OSError:
                pass

    return jsonify({"success": True})
