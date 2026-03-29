import os
from flask import Flask, send_from_directory
from flask_cors import CORS
from config.database import db
from routes.api import api_bp
import ml.classifier as classifier


def _is_writable_dir(path):
    try:
        os.makedirs(path, exist_ok=True)
        probe = os.path.join(path, '.write_probe')
        with open(probe, 'w', encoding='utf-8') as f:
            f.write('ok')
        os.remove(probe)
        return True
    except OSError:
        return False


def create_app(test_config=None):
    app = Flask(__name__)

    cors_origins = os.environ.get('CORS_ORIGINS', '*')
    CORS(app, resources={r"/api/*": {"origins": cors_origins}, r"/uploads/*": {"origins": cors_origins}})

    base_dir = os.path.abspath(os.path.dirname(__file__))
    default_db_dir = os.path.join(base_dir, 'database')
    default_upload_dir = os.path.join(base_dir, 'uploads')

    if not _is_writable_dir(default_db_dir):
        default_db_dir = '/tmp/otolith_db'
        os.makedirs(default_db_dir, exist_ok=True)
    if not _is_writable_dir(default_upload_dir):
        default_upload_dir = '/tmp/otolith_uploads'
        os.makedirs(default_upload_dir, exist_ok=True)

    database_url = os.environ.get('DATABASE_URL') or (
        'sqlite:///' + os.path.join(default_db_dir, 'pokedex.db')
    )
    app.config['SQLALCHEMY_DATABASE_URI'] = database_url
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['UPLOAD_FOLDER'] = default_upload_dir
    app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16 MB upload limit

    if test_config:
        app.config.update(test_config)
        os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

    db.init_app(app)
    app.register_blueprint(api_bp, url_prefix='/api')

    @app.route('/')
    def index():
        return {"service": "Otolith Analysis & Classification API", "status": "running"}

    @app.route('/uploads/<filename>')
    def uploaded_file(filename):
        return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

    with app.app_context():
        db.create_all()

    if not app.config.get('TESTING'):
        classifier.load_model()

    return app


app = create_app()

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    debug = os.environ.get('FLASK_DEBUG', 'false').lower() == 'true'
    app.run(host='0.0.0.0', port=port, debug=debug)
