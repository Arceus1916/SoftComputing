from flask import Blueprint, request, jsonify, current_app
import os
import uuid
from werkzeug.utils import secure_filename
from models.models import OtolithEntry
from config.database import db
from ml.classifier import predict
from ml.morphology import analyze_morphology

api_bp = Blueprint('api', __name__)

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in {'png', 'jpg', 'jpeg'}

@api_bp.route('/classify', methods=['POST'])
def classify_route():
    if 'image' not in request.files:
        return jsonify({"error": "No image provided"}), 400
        
    file = request.files['image']
    if file.filename == '' or not allowed_file(file.filename):
        return jsonify({"error": "Invalid file"}), 400
        
    filename = secure_filename(f"{uuid.uuid4()}_{file.filename}")
    filepath = os.path.join(current_app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)
    
    try:
        # Predict using module 1
        result = predict(filepath)
        return jsonify({"success": True, "prediction": result})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@api_bp.route('/analyze', methods=['POST'])
def analyze_route():
    if 'image' not in request.files:
        return jsonify({"error": "No image provided"}), 400
        
    file = request.files['image']
    if file.filename == '' or not allowed_file(file.filename):
        return jsonify({"error": "Invalid file"}), 400
        
    filename = secure_filename(f"{uuid.uuid4()}_{file.filename}")
    filepath = os.path.join(current_app.config['UPLOAD_FOLDER'], filename)
    file.save(filepath)
    
    try:
        # Analyze using module 2
        result = analyze_morphology(filepath)
        if "error" in result:
            return jsonify(result), 400
        return jsonify({"success": True, "features": result})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@api_bp.route('/entries', methods=['GET'])
def get_entries():
    entries = OtolithEntry.query.order_by(OtolithEntry.created_at.desc()).all()
    return jsonify([entry.to_dict() for entry in entries])

@api_bp.route('/entries', methods=['POST'])
def create_entry():
    fish_name = request.form.get('fish_name')
    species_info = request.form.get('species_info', '')
    location = request.form.get('location', '')
    notes = request.form.get('notes', '')
    
    if not fish_name:
        return jsonify({"error": "Fish name is required"}), 400
        
    image_path = None
    if 'image' in request.files:
        file = request.files['image']
        if file.filename != '' and allowed_file(file.filename):
            filename = secure_filename(f"entry_{uuid.uuid4()}_{file.filename}")
            # we should save it somewhere accessible by the frontend or serve it, 
            # for now, save in uploads
            filepath = os.path.join(current_app.config['UPLOAD_FOLDER'], filename)
            file.save(filepath)
            image_path = filename
            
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

@api_bp.route('/entries/<int:id>', methods=['DELETE'])
def delete_entry(id):
    entry = OtolithEntry.query.get(id)
    if not entry:
        return jsonify({"error": "Entry not found"}), 404
        
    db.session.delete(entry)
    db.session.commit()
    return jsonify({"success": True})
