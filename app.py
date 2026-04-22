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


database_url = os.environ.get('DATABASE_URL')

# FIX importante para PostgreSQL en Render
if database_url and database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql://", 1)

app.config['SQLALCHEMY_DATABASE_URI'] = database_url or f"sqlite:///{db_path}"
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False



#app.config['SQLALCHEMY_DATABASE_URI'] = os.environ.get('DATABASE_URL', f'sqlite:///{db_path}')
#app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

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

# 🚀 Inicialización de la base de datos
with app.app_context():
    print("🔄 Inicializando base de datos...")
    db.create_all()

    # Verificar si existe admin
    admin_user = db.session.execute(
        db.select(User).filter_by(username='admin')
    ).scalar_one_or_none()

    if not admin_user:
        print("👤 Creando usuario admin...")
        admin = User(username='admin', role='admin')
        admin.set_password('admin123')  # contraseña encriptada
        db.session.add(admin)
        db.session.commit()
        print("✅ Usuario admin creado correctamente")
    else:
        print("ℹ️ Usuario admin ya existe")

# ▶️ Ejecutar app
if __name__ == '__main__':
    app.run(debug=True, port=5000)