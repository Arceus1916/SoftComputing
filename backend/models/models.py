from datetime import datetime, timezone
from config.database import db


class OtolithEntry(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    fish_name = db.Column(db.String(100), nullable=False)
    species_info = db.Column(db.String(255), nullable=True)
    location = db.Column(db.String(255), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    image_path = db.Column(db.String(255), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'id': self.id,
            'fish_name': self.fish_name,
            'species_info': self.species_info,
            'location': self.location,
            'notes': self.notes,
            'image_path': self.image_path,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
