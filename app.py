from flask import Flask
from models import db, User
import os
from dotenv import load_dotenv
from flask_login import LoginManager
from werkzeug.security import generate_password_hash

# Import blueprints
from controllers.auth import auth_bp
from controllers.activos import activos_bp
from controllers.views import views_bp

load_dotenv()

app = Flask(__name__)
# In production, use a secure secret key from .env
app.secret_key = os.environ.get('SECRET_KEY', 'super-secret-key-123')

db_path = os.path.join(app.instance_path, 'inventario.db')
os.makedirs(app.instance_path, exist_ok=True)

app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', f'sqlite:///{db_path}')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

login_manager = LoginManager()
login_manager.login_view = 'auth.login'
login_manager.login_message = "Por favor inicia sesión para acceder a esta página."
login_manager.init_app(app)

@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))

app.register_blueprint(auth_bp)
app.register_blueprint(activos_bp)
app.register_blueprint(views_bp)

with app.app_context():
    db.create_all()
    # Create default admin if not exists
    if not db.session.execute(db.select(User).filter_by(username='admin')).scalar_one_or_none():
        admin = User(username='admin', role='admin')
        admin.set_password('admin123')
        db.session.add(admin)
        db.session.commit()

if __name__ == '__main__':
    app.run(debug=True, port=5000)
