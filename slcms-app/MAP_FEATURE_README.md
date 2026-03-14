# Live Train Map Feature

## Overview
A new live map feature has been added to the SLCMS application that displays real-time train locations on an interactive OpenStreetMap using Leaflet.js.

## Features

### 1. **Interactive Map View**
- Displays all trains on an OpenStreetMap
- Color-coded markers based on train status:
  - 🟢 Green: Running
  - 🟡 Yellow: Idle
  - 🔴 Red: Maintenance
- Health status indicated by marker border color:
  - Green border: Good health
  - Yellow border: Warning
  - Red border: Critical

### 2. **Real-time Updates**
- Auto-refresh every 10 seconds
- Manual refresh button
- Train movement simulation toggle

### 3. **Train Information**
- Click on any train marker to see:
  - Train name and PNR
  - Current location (station name)
  - Speed (km/h)
  - Status (Running/Idle/Maintenance)
  - Health status (Good/Warning/Critical)
  - Link to detailed dashboard

### 4. **Movement Simulation**
- Toggle button to start/stop train movement simulation
- Running trains will move slightly on the map
- Updates every 5 seconds when simulation is active

## Database Changes

The `Train` model has been updated to include:
- `latitude` (Float): GPS latitude coordinate
- `longitude` (Float): GPS longitude coordinate
- `speed` (Float): Current speed in km/h
- `status` (String): Train status (Running/Idle/Maintenance)

## Setup Instructions

### For New Installations
Simply run:
```bash
flask init-db
```
This will create the database with all required fields.

### For Existing Installations

If you already have a database, you'll need to add the new columns. You can either:

**Option 1: Reinitialize Database (WARNING: This will delete all data)**
```bash
flask init-db
```

**Option 2: Migrate Existing Data (Manual)**

1. Use SQLite command line or a database browser to add the columns:
```sql
ALTER TABLE train ADD COLUMN latitude REAL DEFAULT 22.5;
ALTER TABLE train ADD COLUMN longitude REAL DEFAULT 82.0;
ALTER TABLE train ADD COLUMN speed REAL DEFAULT 0.0;
ALTER TABLE train ADD COLUMN status VARCHAR(20) DEFAULT 'Running';
```

2. Update existing trains with coordinates based on their `current_location`:
```python
from app import app, db, Train, get_station_coordinates

with app.app_context():
    trains = Train.query.all()
    for train in trains:
        lat, lng = get_station_coordinates(train.current_location)
        train.latitude = lat
        train.longitude = lng
        train.speed = 0.0  # or set appropriate speed
        train.status = 'Running'  # or appropriate status
    db.session.commit()
```

## Usage

1. **Access the Map View**
   - Click the map icon (🗺️) in the navigation bar
   - Or navigate to `/map` URL

2. **View Train Locations**
   - All trains are displayed on the map
   - Hover over markers to see basic info
   - Click markers to see full details

3. **Simulate Movement**
   - Click "Start Movement" to begin simulation
   - Running trains will move on the map
   - Click "Stop Movement" to stop simulation

4. **Refresh Data**
   - Click the "Refresh Locations" button
   - Map auto-refreshes every 10 seconds

## API Endpoints

### GET `/api/trains/locations`
Returns JSON with all train locations:
```json
{
  "trains": [
    {
      "pnr": "12951",
      "name": "Mumbai Rajdhani",
      "location": "Surat",
      "latitude": 21.1702,
      "longitude": 72.8311,
      "speed": 85.5,
      "status": "Running",
      "health_status": "Good"
    }
  ]
}
```

### POST `/api/trains/<train_pnr>/move`
Simulates movement for a specific train (updates coordinates and speed).

## Station Coordinates

The system includes a mapping of Indian railway stations to GPS coordinates. If a station name doesn't match exactly, the system will:
1. Try exact match
2. Try partial match (e.g., "Kanpur Central" matches "Kanpur")
3. Default to center of India (22.5, 82.0)

## Map Controls

- **Zoom**: Mouse wheel or +/- buttons
- **Pan**: Click and drag
- **Legend**: Shows status and health color codes
- **Info Panel**: Shows total number of trains

## Technologies Used

- **Leaflet.js**: Open-source JavaScript library for interactive maps
- **OpenStreetMap**: Free, editable map tiles
- **Bootstrap**: UI styling
- **Font Awesome**: Icons

## Notes

- The map uses OpenStreetMap tiles which are free and open-source
- Train movement simulation is simplified and moves trains in random small increments
- For production use, integrate with actual GPS tracking systems
- The health status is calculated based on the latest locomotive reading

