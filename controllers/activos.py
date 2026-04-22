from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from models import db, Activo
from datetime import datetime

activos_bp = Blueprint('activos', __name__, url_prefix='/api/activos')

@activos_bp.route('', methods=['GET'])
@login_required
def get_activos():
    activos = db.session.execute(db.select(Activo)).scalars().all()
    return jsonify([a.to_dict() for a in activos])

@activos_bp.route('/<service_tag>', methods=['GET'])
@login_required
def get_activo(service_tag):
    activo = db.get_or_404(Activo, service_tag)
    return jsonify(activo.to_dict())

@activos_bp.route('', methods=['POST'])
@login_required
def create_activo():
    if current_user.role != 'admin':
        return jsonify({'error': 'No tienes permisos para crear equipos'}), 403
        
    data = request.json
    existing = db.session.get(Activo, data.get('service_tag'))
    if existing:
        return jsonify({'error': 'Ya existe un equipo con ese Service Tag.'}), 400
        
    try:
        if 'fecha_compra' in data and data['fecha_compra']:
            fecha_compra = datetime.strptime(data['fecha_compra'], '%Y-%m-%d').date()
        else:
            fecha_compra = None
            
        ram_val = data.get('ram')
        if ram_val == '': ram_val = None
        
        cap_val = data.get('capacidad_disco')
        if cap_val == '': cap_val = None

        nuevo_activo = Activo(
            service_tag=data['service_tag'],
            placa_torre=data.get('placa_torre'),
            usuario=data.get('usuario'),
            dependencia=data.get('dependencia'),
            modelo_equipo=data.get('modelo_equipo'),
            procesador=data.get('procesador'),
            ram=int(ram_val) if ram_val is not None else None,
            tipo_disco=data.get('tipo_disco'),
            capacidad_disco=int(cap_val) if cap_val is not None else None,
            sistema_operativo=data.get('sistema_operativo'),
            fecha_compra=fecha_compra
        )
        db.session.add(nuevo_activo)
        db.session.commit()
        return jsonify(nuevo_activo.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@activos_bp.route('/<service_tag>', methods=['PUT'])
@login_required
def update_activo(service_tag):
    if current_user.role != 'admin':
        return jsonify({'error': 'No tienes permisos para editar equipos'}), 403
        
    activo = db.get_or_404(Activo, service_tag)
    data = request.json
    try:
        if 'fecha_compra' in data and data['fecha_compra']:
            activo.fecha_compra = datetime.strptime(data['fecha_compra'], '%Y-%m-%d').date()
            
        activo.placa_torre = data.get('placa_torre', activo.placa_torre)
        activo.usuario = data.get('usuario', activo.usuario)
        activo.dependencia = data.get('dependencia', activo.dependencia)
        activo.modelo_equipo = data.get('modelo_equipo', activo.modelo_equipo)
        activo.procesador = data.get('procesador', activo.procesador)
        
        ram_val = data.get('ram')
        if ram_val == '': ram_val = None
        activo.ram = int(ram_val) if ram_val is not None else None
        
        activo.tipo_disco = data.get('tipo_disco', activo.tipo_disco)
        
        cap_val = data.get('capacidad_disco')
        if cap_val == '': cap_val = None
        activo.capacidad_disco = int(cap_val) if cap_val is not None else None
        
        activo.sistema_operativo = data.get('sistema_operativo', activo.sistema_operativo)
        
        db.session.commit()
        return jsonify(activo.to_dict())
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@activos_bp.route('/<service_tag>', methods=['DELETE'])
@login_required
def delete_activo(service_tag):
    if current_user.role != 'admin':
        return jsonify({'error': 'No tienes permisos para eliminar equipos'}), 403
        
    activo = db.get_or_404(Activo, service_tag)
    try:
        db.session.delete(activo)
        db.session.commit()
        return '', 204
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400
