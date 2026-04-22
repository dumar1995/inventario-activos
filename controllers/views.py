from flask import Blueprint, render_template
from flask_login import login_required, current_user

views_bp = Blueprint('views', __name__)

@views_bp.route('/')
@login_required
def index():
    return render_template('index.html', user=current_user)

@views_bp.route('/reportes')
@login_required
def reportes():
    return render_template('reportes.html', user=current_user)

@views_bp.route('/usuarios')
@login_required
def usuarios():
    if current_user.role != 'admin':
        return "Acceso Denegado", 403
    return render_template('usuarios.html', user=current_user)
