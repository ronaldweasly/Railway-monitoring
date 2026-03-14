import json
import os
import requests as http_requests
from flask import Flask, render_template, request, jsonify, make_response, redirect, url_for, flash
from datetime import datetime, date, timedelta
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash, check_password_hash
import random

# --- App Initialization ---
app = Flask(__name__, static_folder='static', template_folder='templates')
app.secret_key = 'a_very_secret_key_that_should_be_changed'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///slcms.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

# --- Database Models ---
class Train(db.Model):
    pnr = db.Column(db.String(50), primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    current_location = db.Column(db.String(100), nullable=False)
    latitude = db.Column(db.Float, default=22.5, nullable=False)
    longitude = db.Column(db.Float, default=82.0, nullable=False)
    speed = db.Column(db.Float, default=0.0, nullable=False)
    status = db.Column(db.String(20), default='Running', nullable=False)  # Running, Idle, Maintenance
    route_index = db.Column(db.Float, default=0.0, nullable=False)  # Current fractional position in route
    direction = db.Column(db.String(10), default='forward', nullable=False)  # forward or backward
    route_name = db.Column(db.String(50), nullable=True)  # Route identifier
    readings = db.relationship('LocomotiveReading', backref='train', lazy=True)

class LocomotiveReading(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    timestamp = db.Column(db.String(50), nullable=False)
    temperature = db.Column(db.Float, nullable=False)
    vibration = db.Column(db.Float, nullable=False)
    brake_pressure = db.Column(db.Float, nullable=False)
    train_pnr = db.Column(db.String(50), db.ForeignKey('train.pnr'), nullable=False)

class Threshold(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    temp_warning = db.Column(db.Float, default=80.0, nullable=False)
    temp_critical = db.Column(db.Float, default=90.0, nullable=False)
    vib_warning = db.Column(db.Float, default=6.0, nullable=False)
    vib_critical = db.Column(db.Float, default=8.0, nullable=False)
    pressure_warning = db.Column(db.Float, default=4.0, nullable=False)
    pressure_critical = db.Column(db.Float, default=3.0, nullable=False)

class User(db.Model, UserMixin):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

# --- Health Evaluation Logic ---
def evaluate_health(reading, thresholds):
    temp = reading.get('temperature', 0)
    vibration = reading.get('vibration', 0)
    pressure = reading.get('brake_pressure', 0)
    if (temp > thresholds['temp_critical'] or vibration > thresholds['vib_critical'] or pressure < thresholds['pressure_critical']):
        return {'status': 'Critical', 'color_class': 'table-danger'}
    if (temp > thresholds['temp_warning'] or vibration > thresholds['vib_warning'] or pressure < thresholds['pressure_warning']):
        return {'status': 'Warning', 'color_class': 'table-warning'}
    return {'status': 'Good', 'color_class': 'table-success'}

# --- Station Location Mapping ---
STATION_COORDINATES = {
    'Surat': (21.1702, 72.8311),
    'Vadodara': (22.300, 73.18),
    'Dhanbad Jn': (23.8041, 86.4412),
    'Patna Jn': (25.5941, 85.1376),
    'Secunderabad Jn': (17.4399, 78.4983),
    'Kanpur Central': (26.4499, 80.3319),
    'Bokaro Steel City': (23.6693, 86.1511),
    'Nagpur': (21.1458, 79.0882),
    'Kochi': (9.9312, 76.2673),
    'Guwahati': (26.1834, 91.7431),
    'Agra Cantt': (27.1767, 78.0081),
    'Ghaziabad': (28.6692, 77.4538),
    'Meerut City': (28.9845, 77.7064),
    'Muri': (23.3700, 85.8600),
    'Pune Jn': (18.5204, 73.8567),
    'Aligarh Jn': (27.8974, 78.0880),
    'Salem Jn': (11.6643, 78.1460),
    'Kharagpur Jn': (22.3460, 87.3250),
    'Itarsi Jn': (22.6145, 77.7625),
    'Bhopal': (23.2599, 77.4126),
    'Ambala Cantt': (30.3782, 76.7767),
    'Prayagraj': (25.4358, 81.8463),
    'Bhullanpur': (25.3176, 82.9739),
    'Vapi': (20.25, 72.90),
    'Panipat': (29.3909, 76.9635),
    'Tundla Jn': (27.48, 78.58),
    'Vijayawada': (16.5062, 80.6480),
    'Manmad': (20.2410, 74.4370),
    'Jhansi': (25.4358, 78.5685),
    'Gaya Jn': (24.7950, 84.9994),
    'Visakhapatnam': (17.6868, 83.2185),
    'Kota Jn': (25.1800, 75.8450),
    'Ratlam': (23.3343, 75.0376),
    'Hubli': (15.3647, 75.1240),
    'Gwalior': (26.2183, 78.1828),
    'Varanasi': (25.3176, 82.9739),
    'Jabalpur': (23.1815, 79.9864),
    'Ratnagiri': (16.9944, 73.3000),
    'Gorakhpur': (26.7588, 83.3697),
    'Aurangabad': (19.8762, 75.3433),
    'Warangal': (18.0000, 79.5833),
    'Lucknow': (26.8467, 80.9462),
    'Allahabad': (25.4358, 81.8463),
    'Mathura': (27.4924, 77.6737),
    'Mumbai': (19.0760, 72.8777),
    'Delhi': (28.6139, 77.2090),
    'Chennai': (13.0827, 80.2707),
    'Kolkata': (22.5726, 88.3639),
    'Hyderabad': (17.3850, 78.4867),
    'Bangalore': (12.9716, 77.5946),
    'Ahmedabad': (23.0225, 72.5714),
    'Pune': (18.5204, 73.8567),
}

# Route definitions for train simulation
ROUTES = {
    'DELHI_MUMBAI': [
        (28.6139, 77.2090), (28.50, 77.24), (27.1767, 78.0081), (26.2183, 78.1828),
        (25.4358, 78.5685), (24.25, 78.43), (23.2599, 77.4126), (22.7196, 75.8577),
        (22.30, 75.30), (21.1702, 72.8311), (20.25, 72.90), (19.2183, 72.8631),
        (19.0760, 72.8777)
    ],
    'MUMBAI_CHENNAI': [
        (19.0760, 72.8777), (18.5204, 73.8567), (17.68, 75.90), (17.30, 76.83),
        (16.82, 77.35), (15.13, 76.92), (14.46, 77.60), (14.68, 78.82),
        (13.62, 79.41), (13.0827, 80.2707)
    ],
    'KOLKATA_DELHI': [
        (22.5726, 88.3639), (23.38, 87.32), (23.8041, 86.4412), (24.80, 85.00),
        (25.3176, 82.9739), (25.43, 81.84), (26.4499, 80.3319), (27.48, 78.58),
        (28.6139, 77.2090)
    ],
    'CHENNAI_HYDERABAD': [
        (13.0827, 80.2707), (14.44, 79.98), (15.50, 80.04), (16.5062, 80.6480),
        (17.00, 81.77), (17.3850, 78.4867)
    ],
    'BANGALORE_MUMBAI': [
        (12.9716, 77.5946), (13.92, 77.50), (14.82, 76.92), (15.33, 76.47),
        (15.8497, 74.4977), (16.85, 74.58), (17.65, 74.01), (18.5204, 73.8567),
        (19.0760, 72.8777)
    ],
    'HYDERABAD_BANGALORE': [
        (17.3850, 78.4867), (16.20, 77.78), (15.82, 77.27), (14.4673, 77.5942),
        (13.63, 77.49), (12.9716, 77.5946)
    ],
    'PUNE_AHMEDABAD': [
        (18.5204, 73.8567), (19.08, 73.26), (19.29, 73.08), (19.75, 72.75),
        (21.1702, 72.8311), (21.76, 72.90), (22.30, 73.18), (22.69, 72.86),
        (23.0225, 72.5714)
    ],
    'AHMEDABAD_DELHI': [
        (23.0225, 72.5714), (23.58, 72.93), (24.28, 72.85), (24.89, 74.62),
        (26.29, 74.63), (26.9124, 75.7873), (27.50, 76.62), (28.4595, 77.0266),
        (28.6139, 77.2090)
    ]
}

# Train to route mapping
TRAIN_ROUTES = {
    '12951': 'DELHI_MUMBAI', '12953': 'DELHI_MUMBAI', '12301': 'KOLKATA_DELHI',
    '12305': 'KOLKATA_DELHI', '22691': 'MUMBAI_CHENNAI', '12429': 'KOLKATA_DELHI',
    '12453': 'KOLKATA_DELHI', '12433': 'MUMBAI_CHENNAI', '12001': 'KOLKATA_DELHI',
    '12027': 'BANGALORE_MUMBAI', '12243': 'MUMBAI_CHENNAI', '12261': 'KOLKATA_DELHI',
    '12267': 'PUNE_AHMEDABAD', '12273': 'KOLKATA_DELHI', '12285': 'CHENNAI_HYDERABAD',
    '22439': 'AHMEDABAD_DELHI', '22435': 'KOLKATA_DELHI', '20901': 'PUNE_AHMEDABAD',
    '82901': 'PUNE_AHMEDABAD', '12137': 'KOLKATA_DELHI', '12311': 'KOLKATA_DELHI',
    '12723': 'CHENNAI_HYDERABAD', '12801': 'KOLKATA_DELHI', '12863': 'KOLKATA_DELHI',
    '12903': 'AHMEDABAD_DELHI', '12925': 'BANGALORE_MUMBAI', '16590': 'BANGALORE_MUMBAI',
    '11077': 'KOLKATA_DELHI', '12192': 'KOLKATA_DELHI', '12321': 'KOLKATA_DELHI',
    '12449': 'BANGALORE_MUMBAI', '12561': 'KOLKATA_DELHI', '12715': 'BANGALORE_MUMBAI',
    '12791': 'CHENNAI_HYDERABAD', '14257': 'KOLKATA_DELHI', '15018': 'KOLKATA_DELHI',
    '19037': 'KOLKATA_DELHI'
}

def get_station_coordinates(station_name):
    """Get GPS coordinates for a station name."""
    # Try exact match first
    if station_name in STATION_COORDINATES:
        return STATION_COORDINATES[station_name]
    
    # Try partial match (e.g., "Kanpur Central" -> "Kanpur")
    for key, coords in STATION_COORDINATES.items():
        if key.lower() in station_name.lower() or station_name.lower() in key.lower():
            return coords
    
    # Default to center of India
    return (22.5, 82.0)

# --- Helper Functions ---
def get_current_thresholds():
    thresholds_obj = Threshold.query.get(1)
    if not thresholds_obj:
        thresholds_obj = Threshold(id=1)
        db.session.add(thresholds_obj)
        db.session.commit()
    return { 'temp_warning': thresholds_obj.temp_warning, 'temp_critical': thresholds_obj.temp_critical, 'vib_warning': thresholds_obj.vib_warning, 'vib_critical': thresholds_obj.vib_critical, 'pressure_warning': thresholds_obj.pressure_warning, 'pressure_critical': thresholds_obj.pressure_critical }

def generate_realistic_dummy_readings(base_datetime, num_readings=24):
    readings = []
    for i in range(num_readings):
        timestamp = base_datetime + timedelta(minutes=i * 5)
        temp = 75 + (i * 0.8) + random.uniform(-1, 3)
        vib = 4 + (i * 0.15) + random.uniform(-0.5, 0.7)
        pressure = 5.5 - (i * 0.1) + random.uniform(-0.2, 0.2)
        reading = { "timestamp": timestamp.strftime("%Y-%m-%dT%H:%M:%SZ"), "temperature": round(max(60.0, min(100.0, temp)), 1), "vibration": round(max(1.0, min(10.0, vib)), 1), "brake_pressure": round(max(1.0, min(7.0, pressure)), 1) }
        readings.append(reading)
    return readings

def load_initial_dummy_data_into_db():
    if LocomotiveReading.query.first():
        print("Locomotive readings already exist. Skipping dummy data load.")
        return
    trains = Train.query.all()
    if not trains: return

    today_base = datetime.now().replace(hour=8, minute=0, second=0, microsecond=0)
    yesterday_base = today_base - timedelta(days=1)

    for train in trains:
        for reading_data in generate_realistic_dummy_readings(today_base):
            db.session.add(LocomotiveReading(train_pnr=train.pnr, **reading_data))
        for reading_data in generate_realistic_dummy_readings(yesterday_base):
            db.session.add(LocomotiveReading(train_pnr=train.pnr, **reading_data))
    
    print("Generated realistic dummy data for all trains for today and yesterday.")

def get_readings_and_evaluate(train_pnr=None, selected_date=None):
    query = LocomotiveReading.query
    if train_pnr: query = query.filter_by(train_pnr=train_pnr)
    if selected_date:
        date_str = selected_date.strftime('%Y-%m-%d')
        query = query.filter(LocomotiveReading.timestamp.like(f'{date_str}%'))
    
    all_readings = query.order_by(LocomotiveReading.timestamp.asc()).all()
    current_thresholds = get_current_thresholds()
    processed_readings = []
    for r in all_readings:
        reading_dict = { "timestamp": r.timestamp, "temperature": r.temperature, "vibration": r.vibration, "brake_pressure": r.brake_pressure, "train_pnr": r.train_pnr }
        health_info = evaluate_health(reading_dict, current_thresholds)
        reading_dict.update(health_info)
        processed_readings.append(reading_dict)
    return processed_readings

def generate_simulated_reading(train_pnr):
    last_reading = LocomotiveReading.query.filter_by(train_pnr=train_pnr).order_by(LocomotiveReading.id.desc()).first()
    base_temp, base_vibration, base_pressure = (80.0, 5.0, 4.0)
    if last_reading:
        base_temp, base_vibration, base_pressure = (last_reading.temperature, last_reading.vibration, last_reading.brake_pressure)

    temp = round(max(60.0, min(100.0, base_temp + random.uniform(-2, 5))), 1)
    vibration = round(max(1.0, min(10.0, base_vibration + random.uniform(-0.5, 1.5))), 1)
    pressure = round(max(1.0, min(7.0, base_pressure + random.uniform(-0.8, 0.5))), 1)
    return {"timestamp": datetime.now().strftime("%Y-%m-%dT%H:%M:%SZ"), "temperature": temp, "vibration": vibration, "brake_pressure": pressure, "train_pnr": train_pnr}

# --- Flask CLI Command ---
@app.cli.command("init-db")
def init_db_command():
    print('Initializing the database...')
    db.drop_all()
    db.create_all()

    if not Threshold.query.get(1):
        db.session.add(Threshold(id=1))
        print("Default health thresholds created.")

    if not User.query.filter_by(username='admin').first():
        admin_user = User(username='admin')
        admin_user.set_password('admin')
        db.session.add(admin_user)
        print("Default admin user 'admin' created with password 'admin'.")

    # Initialize train coordinates based on station names
    dummy_trains_raw = [
        {'pnr': '12951', 'name': 'Mumbai Rajdhani', 'current_location': 'Surat'},
        {'pnr': '12953', 'name': 'August Kranti Rajdhani', 'current_location': 'Vadodara'},
        {'pnr': '12301', 'name': 'Howrah Rajdhani (via Gaya)', 'current_location': 'Dhanbad Jn'},
        {'pnr': '12305', 'name': 'Howrah Rajdhani (via Patna)', 'current_location': 'Patna Jn'},
        {'pnr': '22691', 'name': 'Bengaluru Rajdhani', 'current_location': 'Secunderabad Jn'},
        {'pnr': '12429', 'name': 'Lucknow Rajdhani', 'current_location': 'Kanpur Central'},
        {'pnr': '12453', 'name': 'Ranchi Rajdhani', 'current_location': 'Bokaro Steel City'},
        {'pnr': '12433', 'name': 'Chennai Rajdhani', 'current_location': 'Nagpur'},
        {'pnr': '12431', 'name': 'Trivandrum Rajdhani', 'current_location': 'Kochi'},
        {'pnr': '20503', 'name': 'Dibrugarh Rajdhani', 'current_location': 'Guwahati'},

        # Shatabdi Express
        {'pnr': '12001', 'name': 'New Delhi-Bhopal Shatabdi', 'current_location': 'Agra Cantt'},
        {'pnr': '12003', 'name': 'Lucknow Swarna Shatabdi', 'current_location': 'Ghaziabad'},
        {'pnr': '12017', 'name': 'New Delhi-Dehradun Shatabdi', 'current_location': 'Meerut City'},
        {'pnr': '12019', 'name': 'Howrah-Ranchi Shatabdi', 'current_location': 'Muri'},
        {'pnr': '12027', 'name': 'Mumbai-Bengaluru Shatabdi', 'current_location': 'Pune Jn'},
        {'pnr': '12033', 'name': 'Kanpur-New Delhi Shatabdi', 'current_location': 'Aligarh Jn'},
        {'pnr': '12243', 'name': 'Chennai-Coimbatore Shatabdi', 'current_location': 'Salem Jn'},
        {'pnr': '12277', 'name': 'Howrah-Puri Shatabdi', 'current_location': 'Kharagpur Jn'},

        # Duronto Express
        {'pnr': '12259', 'name': 'Sealdah-New Delhi Duronto', 'current_location': 'Kanpur'},
        {'pnr': '12261', 'name': 'Mumbai CSMT-Howrah Duronto', 'current_location': 'Nagpur'},
        {'pnr': '12267', 'name': 'Mumbai-Ahmedabad Duronto', 'current_location': 'Surat'},
        {'pnr': '12273', 'name': 'Howrah-New Delhi Duronto', 'current_location': 'Lucknow'},
        {'pnr': '12285', 'name': 'Secunderabad-Hazrat Nizamuddin Duronto', 'current_location': 'Bhopal'},

        # Vande Bharat Express
        {'pnr': '22439', 'name': 'New Delhi-Katra Vande Bharat', 'current_location': 'Ambala Cantt'},
        {'pnr': '22435', 'name': 'Varanasi-New Delhi Vande Bharat', 'current_location': 'Prayagraj'},
        {'pnr': '20901', 'name': 'Mumbai-Gandhinagar Vande Bharat', 'current_location': 'Bhullanpur'},

        # Tejas Express
        {'pnr': '82901', 'name': 'Mumbai-Ahmedabad Tejas', 'current_location': 'Vapi'},
        {'pnr': '82501', 'name': 'Lucknow-New Delhi Tejas', 'current_location': 'Kanpur'},
        
        # Superfast & Mail/Express Trains
        {'pnr': '12137', 'name': 'Punjab Mail', 'current_location': 'Itarsi Jn'},
        {'pnr': '12311', 'name': 'Kalka Mail', 'current_location': 'Panipat'},
        {'pnr': '12417', 'name': 'Prayagraj Express', 'current_location': 'Tundla Jn'},
        {'pnr': '12621', 'name': 'Tamil Nadu Express', 'current_location': 'Vijayawada'},
        {'pnr': '12627', 'name': 'Karnataka Express', 'current_location': 'Manmad'},
        {'pnr': '12723', 'name': 'Telangana Express', 'current_location': 'Jhansi'},
        {'pnr': '12801', 'name': 'Purushottam Express', 'current_location': 'Gaya Jn'},
        {'pnr': '12863', 'name': 'Howrah-Yesvantpur Express', 'current_location': 'Visakhapatnam'},
        {'pnr': '12903', 'name': 'Golden Temple Mail', 'current_location': 'Kota Jn'},
        {'pnr': '12925', 'name': 'Paschim Express', 'current_location': 'Ratlam'},
        {'pnr': '16590', 'name': 'Rani Chennamma Express', 'current_location': 'Hubli'},
        {'pnr': '11077', 'name': 'Jhelum Express', 'current_location': 'Gwalior'},
        {'pnr': '12192', 'name': 'Shramjeevi Express', 'current_location': 'Varanasi'},
        {'pnr': '12321', 'name': 'Mumbai Mail (via Gaya)', 'current_location': 'Jabalpur'},
        {'pnr': '12449', 'name': 'Goa Sampark Kranti', 'current_location': 'Ratnagiri'},
        {'pnr': '12561', 'name': 'Swatantrata Senani Express', 'current_location': 'Gorakhpur'},
        {'pnr': '12715', 'name': 'Sachkhand Express', 'current_location': 'Aurangabad'},
        {'pnr': '12791', 'name': 'Secunderabad-Danapur Express', 'current_location': 'Warangal'},
        {'pnr': '14257', 'name': 'Kashi Vishwanath Express', 'current_location': 'Lucknow'},
        {'pnr': '15018', 'name': 'Gorakhpur-LTT Express (Kashi)', 'current_location': 'Allahabad'},
        {'pnr': '19037', 'name': 'Avadh Express', 'current_location': 'Mathura'}
    ]
    
    # Add coordinates to train data
    dummy_trains = []
    for train in dummy_trains_raw:
        route_name = TRAIN_ROUTES.get(train['pnr'], 'DELHI_MUMBAI')
        route = ROUTES[route_name]
        
        # Initialize train at random position on route
        route_index = random.randint(0, len(route) - 1)
        lat, lng = route[route_index]
        
        train['latitude'] = lat
        train['longitude'] = lng
        train['speed'] = random.uniform(60, 90) if random.random() > 0.3 else 0.0  # Slower, more realistic speeds
        train['status'] = random.choice(['Running', 'Running', 'Running', 'Idle', 'Maintenance'])
        train['route_index'] = float(route_index) + random.uniform(0, 0.5)  # Start at fractional position
        train['direction'] = random.choice(['forward', 'backward'])
        train['route_name'] = route_name
        dummy_trains.append(train)

    for t_data in dummy_trains:
        if not Train.query.filter_by(pnr=t_data['pnr']).first():
            db.session.add(Train(**t_data))
            print(f"Added dummy train: {t_data['name']} ({t_data['pnr']})")
    
    db.session.commit()
    load_initial_dummy_data_into_db()
    db.session.commit()
    print('Database initialization complete.')

# --- Routes ---
@app.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated: return redirect(url_for('select_train'))
    if request.method == 'POST':
        user = User.query.filter_by(username=request.form['username']).first()
        if user and user.check_password(request.form['password']):
            login_user(user)
            flash('Logged in successfully!', 'success')
            return redirect(request.args.get('next') or url_for('select_train'))
        else:
            flash('Login Unsuccessful. Please check username and password.', 'danger')
    return render_template('login.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated: return redirect(url_for('select_train'))
    if request.method == 'POST':
        username, password = request.form['username'], request.form['password']
        if not username or not password:
            flash('Username and password are required!', 'danger')
        elif User.query.filter_by(username=username).first():
            flash('Username already exists.', 'danger')
        else:
            new_user = User(username=username)
            new_user.set_password(password)
            db.session.add(new_user)
            db.session.commit()
            flash('Account created successfully! You can now log in.', 'success')
            return redirect(url_for('login'))
    return render_template('register.html')

@app.route('/logout')
@login_required
def logout():
    logout_user()
    flash('You have been logged out.', 'info')
    return redirect(url_for('login'))

@app.route('/select_train', methods=['GET', 'POST'])
@login_required
def select_train():
    trains = Train.query.order_by(Train.name).all()
    today_str = datetime.now().strftime('%Y-%m-%d')
    if request.method == 'POST':
        selected_pnr = request.form.get('train_pnr')
        action = request.form.get('action', 'dashboard')
        
        if action == 'map':
            # Redirect to map with selected train
            if selected_pnr:
                return redirect(url_for('map_view', pnr=selected_pnr))
            else:
                flash("Please select a train to view on map.", "warning")
        else:
            # Redirect to dashboard
            selected_date_str = request.form.get('reading_date')
            if selected_pnr and selected_date_str:
                return redirect(url_for('dashboard', pnr=selected_pnr, date=selected_date_str))
            else:
                flash("Please select both a Train and a Date.", "warning")
    return render_template('select_train.html', trains=trains, today_str=today_str)

@app.route('/map')
@login_required
def map_view():
    """Live map view showing selected train or all trains."""
    train_pnr = request.args.get('pnr')
    selected_train = None
    if train_pnr:
        selected_train = Train.query.get(train_pnr)
        if not selected_train:
            flash(f"Train with PNR '{train_pnr}' not found.", "danger")
            return redirect(url_for('select_train'))
    return render_template('map.html', selected_train=selected_train, train_pnr=train_pnr)

@app.route('/')
@login_required
def dashboard():
    train_pnr, reading_date_str = request.args.get('pnr'), request.args.get('date')
    if not train_pnr or not reading_date_str: return redirect(url_for('select_train'))
    selected_train = Train.query.get(train_pnr)
    if not selected_train:
        flash(f"Train with PNR '{train_pnr}' not found.", "danger")
        return redirect(url_for('select_train'))
    return render_template('index.html', selected_train=selected_train, selected_date_str=reading_date_str)

# --- API Routes ---
@app.route('/api/data', methods=['GET'])
@login_required
def get_data_api():
    train_pnr, reading_date_str = request.args.get('pnr'), request.args.get('date')
    if not train_pnr or not reading_date_str: return jsonify({"error": "PNR and Date are required."}), 400
    try:
        selected_date = datetime.strptime(reading_date_str, '%Y-%m-%d').date()
    except ValueError:
        return jsonify({"error": "Invalid date format."}), 400

    data = get_readings_and_evaluate(train_pnr=train_pnr, selected_date=selected_date)
    
    statuses = [r['status'] for r in data]
    overall_status = 'Good' if data else 'Unknown'
    if 'Critical' in statuses: overall_status = 'Critical'
    elif 'Warning' in statuses: overall_status = 'Warning'

    labels = [datetime.strptime(r['timestamp'], "%Y-%m-%dT%H:%M:%SZ").strftime('%H:%M:%S') for r in data]
    chart_data = {"labels": labels, "temperature": [r['temperature'] for r in data], "vibration": [r['vibration'] for r in data], "brake_pressure": [r['brake_pressure'] for r in data]}
    
    return jsonify({"data": data, "chart_data": chart_data, "overall_status": overall_status})

@app.route('/add_reading', methods=['POST'])
@login_required
def add_reading():
    train_pnr = request.form.get('train_pnr')
    if not train_pnr: return jsonify({"status": "error", "message": "Train PNR is missing."}), 400
    try:
        new_reading_data = { "timestamp": datetime.now().strftime("%Y-%m-%dT%H:%M:%SZ"), "temperature": float(request.form['temperature']), "vibration": float(request.form['vibration']), "brake_pressure": float(request.form['brake_pressure']), "train_pnr": train_pnr }
        db.session.add(LocomotiveReading(**new_reading_data))
        db.session.commit()
        return jsonify({"status": "success", "message": "Manual reading added successfully."})
    except (ValueError, KeyError) as e:
        return jsonify({"status": "error", "message": f"Invalid data: {e}"}), 400

@app.route('/simulate_reading', methods=['POST'])
@login_required
def simulate_reading_api():
    train_pnr = request.json.get('train_pnr')
    if not train_pnr: return jsonify({"status": "error", "message": "Train PNR is missing."}), 400
    simulated_data = generate_simulated_reading(train_pnr)
    db.session.add(LocomotiveReading(**simulated_data))
    db.session.commit()
    return jsonify({"status": "success", "message": "New reading simulated."})

@app.route('/api/trains/locations')
def get_train_locations():
    """API endpoint to get train locations for the map."""
    train_pnr = request.args.get('pnr')
    
    # Filter by train_pnr if provided, otherwise get all trains
    if train_pnr:
        trains = Train.query.filter_by(pnr=train_pnr).all()
    else:
        trains = Train.query.all()
    
    train_locations = []
    for train in trains:
        # Get latest reading for health status
        latest_reading = LocomotiveReading.query.filter_by(train_pnr=train.pnr)\
            .order_by(LocomotiveReading.id.desc()).first()
        
        health_status = 'Good'
        if latest_reading:
            thresholds = get_current_thresholds()
            reading_dict = {
                'temperature': latest_reading.temperature,
                'vibration': latest_reading.vibration,
                'brake_pressure': latest_reading.brake_pressure
            }
            health_info = evaluate_health(reading_dict, thresholds)
            health_status = health_info['status']
        
        route_name = train.route_name or TRAIN_ROUTES.get(train.pnr, 'DELHI_MUMBAI')
        route = ROUTES.get(route_name, ROUTES['DELHI_MUMBAI'])
        
        train_locations.append({
            'pnr': train.pnr,
            'name': train.name,
            'location': train.current_location,
            'latitude': train.latitude,
            'longitude': train.longitude,
            'speed': train.speed,
            'status': train.status,
            'health_status': health_status,
            'route': route,
            'route_index': train.route_index,
            'direction': train.direction
        })
    
    return jsonify({'trains': train_locations})

@app.route('/api/trains/<train_pnr>/move', methods=['POST'])
def simulate_train_movement(train_pnr):
    """Simulate train movement along routes (update GPS coordinates)."""
    train = Train.query.get(train_pnr)
    if not train:
        return jsonify({"status": "error", "message": "Train not found."}), 404
    
    if train.status != 'Running' or train.speed <= 0:
        return jsonify({
            "status": "success",
            "message": "Train is not moving",
            "latitude": train.latitude,
            "longitude": train.longitude,
            "speed": train.speed
        })
    
    # Get train's route
    route_name = train.route_name or TRAIN_ROUTES.get(train.pnr, 'DELHI_MUMBAI')
    route = ROUTES.get(route_name, ROUTES['DELHI_MUMBAI'])
    
    if not route:
        return jsonify({"status": "error", "message": "Route not found."}), 404
    
    # Realistic movement: use fractional route index for smooth interpolation
    # Each route segment ≈ 50-80km, so at 100km/h a train covers ~0.002 segments/update
    speed_factor = (train.speed / 100.0) * 0.003
    
    # Move along route
    route_fraction = float(train.route_index)
    if train.direction == 'forward':
        route_fraction = min(len(route) - 1, route_fraction + speed_factor)
        if route_fraction >= len(route) - 1:
            train.direction = 'backward'
    else:
        route_fraction = max(0, route_fraction - speed_factor)
        if route_fraction <= 0:
            train.direction = 'forward'
    
    # Interpolate position between waypoints
    idx = int(route_fraction)
    frac = route_fraction - idx
    if idx < len(route) - 1:
        lat1, lng1 = route[idx]
        lat2, lng2 = route[idx + 1]
        train.latitude = lat1 + (lat2 - lat1) * frac
        train.longitude = lng1 + (lng2 - lng1) * frac
    else:
        train.latitude, train.longitude = route[-1]
    train.route_index = route_fraction
    
    # Slight speed variation (realistic: ±2 km/h)
    train.speed = max(40, min(130, train.speed + random.uniform(-2, 2)))
    
    db.session.commit()
    return jsonify({
        "status": "success",
        "latitude": train.latitude,
        "longitude": train.longitude,
        "speed": train.speed,
        "route_index": train.route_index,
        "direction": train.direction
    })

@app.route('/api/trains/simulate-all', methods=['POST'])
def simulate_all_trains():
    """Simulate movement for all running trains with smooth interpolation."""
    train_pnr = request.args.get('pnr') or request.json.get('pnr') if request.is_json else None
    
    # Only simulate the selected train or all if no selection
    if train_pnr:
        trains = Train.query.filter_by(pnr=train_pnr, status='Running').all()
    else:
        trains = Train.query.filter_by(status='Running').all()
    
    updated = []
    
    for train in trains:
        if train.speed > 0:
            route_name = train.route_name or TRAIN_ROUTES.get(train.pnr, 'DELHI_MUMBAI')
            route = ROUTES.get(route_name, ROUTES['DELHI_MUMBAI'])
            
            if route and len(route) > 1:
                # Use route_index as fractional position (stored as float)
                route_fraction = float(train.route_index)
                
                # Realistic movement: speed-proportional fractional advance
                # ~0.003 segments per update at 100km/h for gradual crawl
                speed_factor = (train.speed / 100.0) * 0.003
                
                # Update fractional position
                if train.direction == 'forward':
                    route_fraction += speed_factor
                    if route_fraction >= len(route) - 1:
                        route_fraction = len(route) - 1
                        train.direction = 'backward'
                else:
                    route_fraction -= speed_factor
                    if route_fraction <= 0:
                        route_fraction = 0.0
                        train.direction = 'forward'
                
                # Interpolate position between route points for smooth movement
                route_index = int(route_fraction)
                fraction = route_fraction - route_index
                
                if route_index < len(route) - 1:
                    # Smooth interpolation between current and next point
                    lat1, lng1 = route[route_index]
                    lat2, lng2 = route[route_index + 1]
                    
                    train.latitude = lat1 + (lat2 - lat1) * fraction
                    train.longitude = lng1 + (lng2 - lng1) * fraction
                else:
                    # At the end of route
                    train.latitude, train.longitude = route[-1]
                
                train.route_index = route_fraction  # Store fractional position
                train.speed = max(40, min(130, train.speed + random.uniform(-1.5, 1.5)))  # Realistic speed band
                updated.append(train.pnr)
    
    db.session.commit()
    return jsonify({"status": "success", "updated": len(updated), "trains": updated})

@app.route('/export')
@login_required
def export_report():
    data = get_readings_and_evaluate()
    return make_response(render_template('report_template.html', data=data, now=datetime.now()), 200, {'Content-Disposition': 'attachment; filename=slcms_health_report.html', 'Content-Type': 'text/html'})

@app.route('/admin/thresholds', methods=['GET', 'POST'])
@login_required
def admin_thresholds():
    thresholds = Threshold.query.get(1)
    if not thresholds:
        thresholds = Threshold(id=1)
        db.session.add(thresholds)
        db.session.commit()
    if request.method == 'POST':
        try:
            thresholds.temp_warning = float(request.form['temp_warning'])
            thresholds.temp_critical = float(request.form['temp_critical'])
            thresholds.vib_warning = float(request.form['vib_warning'])
            thresholds.vib_critical = float(request.form['vib_critical'])
            thresholds.pressure_warning = float(request.form['pressure_warning'])
            thresholds.pressure_critical = float(request.form['pressure_critical'])
            db.session.commit()
            flash('Thresholds updated successfully!', 'success')
            return redirect(url_for('admin_thresholds'))
        except (ValueError, Exception) as e:
            flash(f'An error occurred: {e}', 'danger')
    return render_template('admin_thresholds.html', thresholds=thresholds)


# --- Advanced AI Assistant ---
NVIDIA_BASE_URL = os.getenv('NVIDIA_INTEGRATE_BASE_URL', 'https://integrate.api.nvidia.com/v1')
NVIDIA_API_KEY = os.getenv('NVIDIA_INTEGRATE_API_KEY', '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')
NVIDIA_MODEL = os.getenv('NVIDIA_INTEGRATE_MODEL', 'openai/gpt-oss-120b')


def _build_fleet_context():
    """Query the DB and build a concise fleet snapshot for the AI system prompt."""
    trains = Train.query.all()
    thresholds = get_current_thresholds()
    lines = []
    summary = {'total': len(trains), 'running': 0, 'idle': 0, 'maintenance': 0,
               'good': 0, 'warning': 0, 'critical': 0}
    for t in trains:
        latest = (LocomotiveReading.query
                  .filter_by(train_pnr=t.pnr)
                  .order_by(LocomotiveReading.id.desc())
                  .first())
        if latest:
            reading = {'temperature': latest.temperature,
                       'vibration': latest.vibration,
                       'brake_pressure': latest.brake_pressure}
            health = evaluate_health(reading, thresholds)['status']
            summary[health.lower()] = summary.get(health.lower(), 0) + 1
            lines.append(
                f"- {t.pnr} ({t.name}): location={t.current_location}, "
                f"speed={t.speed}km/h, status={t.status}, "
                f"temp={latest.temperature}°C, vibration={latest.vibration}mm/s, "
                f"brake={latest.brake_pressure}bar, health={health}"
            )
        else:
            lines.append(f"- {t.pnr} ({t.name}): location={t.current_location}, "
                         f"status={t.status}, no readings yet")
        if t.status == 'Running': summary['running'] += 1
        elif t.status == 'Idle': summary['idle'] += 1
        else: summary['maintenance'] += 1

    header = (
        f"Fleet: {summary['total']} trains — "
        f"{summary['running']} running, {summary['idle']} idle, {summary['maintenance']} maintenance | "
        f"Health: {summary['good']} good, {summary['warning']} warning, {summary['critical']} critical | "
        f"Thresholds: temp warning={thresholds['temp_warning']}°C / critical={thresholds['temp_critical']}°C, "
        f"vibration warning={thresholds['vib_warning']} / critical={thresholds['vib_critical']}mm/s, "
        f"brake warning={thresholds['pressure_warning']} / critical={thresholds['pressure_critical']}bar"
    )
    # Cap at ~40 trains to stay within token budget
    return header + "\n" + "\n".join(lines[:40])


@app.route('/api/ai/assistant', methods=['POST'])
def ai_assistant():
    if not NVIDIA_API_KEY:
        return jsonify({'detail': 'Advanced AI not configured. Set NVIDIA_INTEGRATE_API_KEY.'}), 503

    data = request.get_json(silent=True) or {}
    question = (data.get('question') or '').strip()
    if not question or len(question) > 4000:
        return jsonify({'detail': 'question is required (1-4000 chars).'}), 400

    # Extract conversation history (list of {role, content} dicts)
    raw_history = data.get('history') or []
    history = []
    for msg in raw_history[-20:]:
        role = msg.get('role')
        content = (msg.get('content') or '').strip()
        if role in ('user', 'assistant') and content:
            history.append({'role': role, 'content': content})

    fleet_context = _build_fleet_context()

    system_prompt = (
        "You are the AI assistant for the SLCMS (Smart Locomotive Condition Monitoring System) "
        "railway predictive-maintenance dashboard. Below is the LIVE fleet snapshot from the database.\n\n"
        f"{fleet_context}\n\n"
        "RULES:\n"
        "1. Ground every answer in the live data above. Cite specific train PNRs, readings, and health statuses.\n"
        "2. If a user asks about a specific train, find it in the data and report its exact values.\n"
        "3. Use markdown formatting: **bold** for key values, bullet lists, and headings (##) for sections.\n"
        "4. Keep answers concise — 3-8 bullet points for summaries, one short paragraph for explanations.\n"
        "5. If the question is unrelated to railway operations, politely redirect the user to fleet topics.\n"
        "6. Never invent data. If a train is not in the snapshot, say so.\n"
        "7. You have the conversation history for context. Refer to previous answers when relevant.\n"
    )

    messages = [{'role': 'system', 'content': system_prompt}]
    messages.extend(history)
    messages.append({'role': 'user', 'content': question})

    payload = {
        'model': NVIDIA_MODEL,
        'messages': messages,
        'temperature': 0.4,
        'top_p': 0.9,
        'max_tokens': 900,
        'stream': False,
    }

    try:
        resp = http_requests.post(
            f'{NVIDIA_BASE_URL}/chat/completions',
            headers={
                'Authorization': f'Bearer {NVIDIA_API_KEY}',
                'Content-Type': 'application/json',
            },
            json=payload,
            timeout=40,
        )
        resp.raise_for_status()
        body = resp.json()
    except http_requests.exceptions.HTTPError:
        return jsonify({'detail': 'Advanced AI upstream error.'}), 502
    except http_requests.exceptions.RequestException:
        return jsonify({'detail': 'Advanced AI service unavailable.'}), 503

    try:
        answer = body['choices'][0]['message']['content'].strip()
    except (KeyError, IndexError, TypeError, AttributeError):
        return jsonify({'detail': 'Invalid response from AI provider.'}), 502

    if not answer:
        return jsonify({'detail': 'AI returned empty response.'}), 502

    return jsonify({'answer': answer, 'provider': 'nvidia-integrate', 'model': NVIDIA_MODEL})


if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True, port=5000)