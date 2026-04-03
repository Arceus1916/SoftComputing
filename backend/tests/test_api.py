import io
import os
import sys
import tempfile
import unittest
import numpy as np
from PIL import Image

BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT_DIR = os.path.dirname(BACKEND_DIR)
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app import create_app
from config.database import db
import ml.classifier as classifier


class OtolithApiTestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp_dir = tempfile.TemporaryDirectory()
        cls.db_path = os.path.join(cls.tmp_dir.name, 'test_pokedex.db')
        cls.upload_dir = os.path.join(cls.tmp_dir.name, 'uploads')
        cls.app = create_app({
            'TESTING': True,
            'SQLALCHEMY_DATABASE_URI': f'sqlite:///{cls.db_path}',
            'UPLOAD_FOLDER': cls.upload_dir,
        })
        cls.client = cls.app.test_client()
        cls.sample_image = os.path.join(ROOT_DIR, 'Data', 'test', 'DenRus', 'F72R1.jpg')
        cls.sample_arimac = os.path.join(ROOT_DIR, 'Data', 'test', 'AriMac', 'ARI428_R1.jpg')

    @classmethod
    def tearDownClass(cls):
        with cls.app.app_context():
            db.session.remove()
            db.engine.dispose()
        cls.tmp_dir.cleanup()

    def _blank_image_bytes(self):
        buf = io.BytesIO()
        Image.fromarray(np.zeros((224, 224, 3), dtype=np.uint8)).save(buf, format='PNG')
        buf.seek(0)
        return buf

    def test_health_endpoint(self):
        res = self.client.get('/api/health')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(data['status'], 'ok')
        self.assertEqual(data['num_classes'], 13)
        self.assertTrue(data['models_loaded']['neuro_fuzzy'])
        self.assertTrue(data['models_loaded']['stft_da'])

    def test_metrics_endpoint(self):
        res = self.client.get('/api/models/metrics')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertIn('models', data)
        self.assertIn('ensemble', data['models'])
        self.assertIn('neuro_fuzzy', data['models'])
        self.assertIn('stft_da', data['models'])

    def test_classify_all_modes(self):
        for mode in ('ensemble', 'neuro_fuzzy', 'stft_da'):
            with open(self.sample_image, 'rb') as img_f:
                res = self.client.post(
                    '/api/classify',
                    data={'image': (img_f, 'F72R1.jpg'), 'model': mode},
                    content_type='multipart/form-data',
                )
            self.assertEqual(res.status_code, 200, msg=f"Mode {mode} failed: {res.get_json()}")
            payload = res.get_json()
            self.assertTrue(payload['success'])
            pred = payload['prediction']
            self.assertEqual(pred['model_used'], mode)
            self.assertEqual(pred['class'], 'DenRus')
            self.assertGreater(pred['confidence'], 0.3)
            self.assertEqual(len(pred['top_predictions']), 5)
            self.assertEqual(set(pred['all_probs'].keys()), set(classifier.DEFAULT_CLASS_NAMES))

        # Ensure transient uploads were cleaned up
        self.assertEqual(os.listdir(self.upload_dir), [])

    def test_classify_validation_failures(self):
        # No file
        res = self.client.post('/api/classify')
        self.assertEqual(res.status_code, 400)

        # Invalid extension
        res = self.client.post(
            '/api/classify',
            data={'image': (io.BytesIO(b'hello'), 'bad.txt')},
            content_type='multipart/form-data',
        )
        self.assertEqual(res.status_code, 400)

        # Corrupt image bytes with .jpg extension
        res = self.client.post(
            '/api/classify',
            data={'image': (io.BytesIO(b'not-a-real-jpeg'), 'corrupt.jpg')},
            content_type='multipart/form-data',
        )
        self.assertEqual(res.status_code, 400)

        # Blank image with stft_da explicitly requested -> 400
        res = self.client.post(
            '/api/classify',
            data={'image': (self._blank_image_bytes(), 'blank.png'), 'model': 'stft_da'},
            content_type='multipart/form-data',
        )
        self.assertEqual(res.status_code, 400)

    def test_morphology_regression_and_failures(self):
        # Previously broken F72R1.jpg (used to return area=650, circularity=0.0)
        with open(self.sample_image, 'rb') as img_f:
            res = self.client.post(
                '/api/analyze',
                data={'image': (img_f, 'F72R1.jpg')},
                content_type='multipart/form-data',
            )
        self.assertEqual(res.status_code, 200)
        feats = res.get_json()['features']
        self.assertGreater(feats['area_px2'], 50000.0)
        self.assertGreater(feats['circularity'], 0.3)
        self.assertLessEqual(feats['circularity'], 1.0)
        self.assertGreater(feats['solidity'], 0.5)
        self.assertTrue(feats['contour_preview'].startswith('data:image/png;base64,'))

        # Blank image should cleanly return 400
        res_blank = self.client.post(
            '/api/analyze',
            data={'image': (self._blank_image_bytes(), 'blank.png')},
            content_type='multipart/form-data',
        )
        self.assertEqual(res_blank.status_code, 400)
        self.assertIn('error', res_blank.get_json())

    def test_pokedex_crud_lifecycle(self):
        # Missing fish_name -> 400
        bad = self.client.post('/api/entries', data={'species_info': 'DenRus'})
        self.assertEqual(bad.status_code, 400)

        # Create entry with image
        with open(self.sample_image, 'rb') as img_f:
            created = self.client.post(
                '/api/entries',
                data={
                    'fish_name': 'Specimen F72',
                    'species_info': 'DenRus',
                    'location': 'Bay of Bengal',
                    'notes': 'Initial test record',
                    'image': (img_f, 'F72R1.jpg'),
                },
                content_type='multipart/form-data',
            )
        self.assertEqual(created.status_code, 201)
        entry = created.get_json()['entry']
        entry_id = entry['id']
        self.assertIsNotNone(entry['image_path'])
        saved_file = os.path.join(self.upload_dir, entry['image_path'])
        self.assertTrue(os.path.exists(saved_file))

        # List entries
        listed = self.client.get('/api/entries')
        self.assertEqual(listed.status_code, 200)
        self.assertTrue(any(item['id'] == entry_id for item in listed.get_json()))

        # Update entry
        updated = self.client.put(
            f'/api/entries/{entry_id}',
            data={'location': 'Visakhapatnam Coast', 'notes': 'Verified specimen'},
            content_type='multipart/form-data',
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.get_json()['entry']['location'], 'Visakhapatnam Coast')

        # Delete entry and verify uploaded file is removed
        deleted = self.client.delete(f'/api/entries/{entry_id}')
        self.assertEqual(deleted.status_code, 200)
        self.assertFalse(os.path.exists(saved_file))

        # Delete non-existent -> 404
        missing = self.client.delete(f'/api/entries/{entry_id}')
        self.assertEqual(missing.status_code, 404)


if __name__ == '__main__':
    unittest.main()
