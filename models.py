from flask_sqlalchemy import SQLAlchemy
from flask_login import UserMixin
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime

db = SQLAlchemy()

class User(UserMixin, db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(50), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='consulta') # 'admin' or 'consulta'

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

class Activo(db.Model):
    __tablename__ = 'activos'
    service_tag = db.Column(db.String(50), primary_key=True)
    placa_torre = db.Column(db.String(50))
    usuario = db.Column(db.String(255))
    dependencia = db.Column(db.String(255))
    modelo_equipo = db.Column(db.String(255))
    procesador = db.Column(db.String(100))
    ram = db.Column(db.Integer)
    tipo_disco = db.Column(db.String(50))
    capacidad_disco = db.Column(db.Integer)
    sistema_operativo = db.Column(db.String(100))
    fecha_compra = db.Column(db.Date)
    fecha_actualizacion = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    @property
    def antiguedad(self):
        if not self.fecha_compra:
            return 0
        return datetime.now().year - self.fecha_compra.year

    @property
    def rango_obsolescencia_antiguedad(self):
        a = self.antiguedad
        if a <= 6: return "Óptimo"
        if a <= 7: return "En Riesgo"
        return "Obsoleto"

    @property
    def rango_disco(self):
        c = self.capacidad_disco or 0
        if c < 256: return "Bajo"
        if c <= 512: return "Medio"
        if c <= 1024: return "Alto"
        return "Muy Alto"

    @property
    def rango_ram(self):
        r = self.ram or 0
        if r < 8: return "Baja"
        if r <= 16: return "Media"
        if r <= 32: return "Alta"
        return "Muy Alta"

    @property
    def rango_obsolescencia_procesador(self):
        p = (self.procesador or "").lower()
        if "core i3" in p or "apple m1" in p: return "Obsoleto"
        if "core i5" in p or "ryzen 5" in p or "apple m3" in p: return "En evaluación"
        if "core i7" in p: return "Vigente"
        return "Revisar"

    @property
    def estado_so_texto(self):
        so = str(self.sistema_operativo or "")
        if "10" in so: return "En riesgo"
        if "11" in so: return "Óptimo"
        return "Revisar"

    @property
    def rango_antiguedad_calc(self):
        a = self.antiguedad
        if a <= 3: return 4
        if a <= 5: return 2
        return 0

    @property
    def rango_disco_calc(self):
        c = self.capacidad_disco or 0
        if c >= 512: return 3
        if c >= 256: return 2
        return 1

    @property
    def rango_ram_calc(self):
        r = self.ram or 0
        if r >= 16: return 3
        if r >= 8: return 2
        return 1

    @property
    def rango_procesador_calc(self):
        p = (self.procesador or "").lower()
        if "core i7" in p or "apple m3" in p: return 3
        if "core i5" in p or "ryzen 5" in p: return 2
        if "core i3" in p or "apple m1" in p: return 1
        return 1

    @property
    def estado_so_calc(self):
        so = str(self.sistema_operativo or "")
        if "11" in so: return 3
        if "10" in so: return 1
        return 1

    @property
    def total_calificacion(self):
        return (self.rango_antiguedad_calc +
                self.rango_disco_calc +
                self.rango_ram_calc +
                self.rango_procesador_calc +
                self.estado_so_calc)

    @property
    def estado_equipo_final(self):
        t = self.total_calificacion
        if t >= 12: return "Óptimo"
        if t >= 8: return "En Riesgo"
        return "Obsoleto"

    def to_dict(self):
        return {
            'service_tag': self.service_tag,
            'placa_torre': self.placa_torre,
            'usuario': self.usuario,
            'dependencia': self.dependencia,
            'modelo_equipo': self.modelo_equipo,
            'procesador': self.procesador,
            'ram': self.ram,
            'tipo_disco': self.tipo_disco,
            'capacidad_disco': self.capacidad_disco,
            'sistema_operativo': self.sistema_operativo,
            'fecha_compra': self.fecha_compra.isoformat() if self.fecha_compra else None,
            'fecha_actualizacion': self.fecha_actualizacion.isoformat() if self.fecha_actualizacion else None,
            
            # Computed Power BI logic
            'antiguedad': self.antiguedad,
            'rango_obsolescencia_antiguedad': self.rango_obsolescencia_antiguedad,
            'rango_disco': self.rango_disco,
            'rango_ram': self.rango_ram,
            'rango_obsolescencia_procesador': self.rango_obsolescencia_procesador,
            'estado_so_texto': self.estado_so_texto,
            'total_calificacion': self.total_calificacion,
            'estado_equipo_final': self.estado_equipo_final
        }
