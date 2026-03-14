"""Indian railway route coordinates for GPS simulation."""

ROUTES = {
    'DELHI_MUMBAI': [
        (28.6139, 77.2090), (28.50, 77.24), (27.1767, 78.0081), (26.2183, 78.1828),
        (25.4358, 78.5685), (24.25, 78.43), (23.2599, 77.4126), (22.7196, 75.8577),
        (22.30, 75.30), (21.1702, 72.8311), (20.25, 72.90), (19.2183, 72.8631),
        (19.0760, 72.8777),
    ],
    'MUMBAI_CHENNAI': [
        (19.0760, 72.8777), (18.5204, 73.8567), (17.68, 75.90), (17.30, 76.83),
        (16.82, 77.35), (15.13, 76.92), (14.46, 77.60), (14.68, 78.82),
        (13.62, 79.41), (13.0827, 80.2707),
    ],
    'KOLKATA_DELHI': [
        (22.5726, 88.3639), (23.38, 87.32), (23.8041, 86.4412), (24.80, 85.00),
        (25.3176, 82.9739), (25.43, 81.84), (26.4499, 80.3319), (27.48, 78.58),
        (28.6139, 77.2090),
    ],
    'CHENNAI_HYDERABAD': [
        (13.0827, 80.2707), (14.44, 79.98), (15.50, 80.04), (16.5062, 80.6480),
        (17.00, 81.77), (17.3850, 78.4867),
    ],
    'BANGALORE_MUMBAI': [
        (12.9716, 77.5946), (13.92, 77.50), (14.82, 76.92), (15.33, 76.47),
        (15.8497, 74.4977), (16.85, 74.58), (17.65, 74.01), (18.5204, 73.8567),
        (19.0760, 72.8777),
    ],
    'HYDERABAD_BANGALORE': [
        (17.3850, 78.4867), (16.20, 77.78), (15.82, 77.27), (14.4673, 77.5942),
        (13.63, 77.49), (12.9716, 77.5946),
    ],
    'PUNE_AHMEDABAD': [
        (18.5204, 73.8567), (19.08, 73.26), (19.29, 73.08), (19.75, 72.75),
        (21.1702, 72.8311), (21.76, 72.90), (22.30, 73.18), (22.69, 72.86),
        (23.0225, 72.5714),
    ],
    'AHMEDABAD_DELHI': [
        (23.0225, 72.5714), (23.58, 72.93), (24.28, 72.85), (24.89, 74.62),
        (26.29, 74.63), (26.9124, 75.7873), (27.50, 76.62), (28.4595, 77.0266),
        (28.6139, 77.2090),
    ],
}

BASE_TRAIN_ROUTES = {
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
    '19037': 'KOLKATA_DELHI',
}


TRAIN_ROUTES = dict(BASE_TRAIN_ROUTES)
for replica in range(1, 7):
    for train_pnr, route_name in BASE_TRAIN_ROUTES.items():
        TRAIN_ROUTES[f"{train_pnr}-{replica:02d}"] = route_name


def get_route(train_pnr: str) -> list[tuple[float, float]]:
    route_name = TRAIN_ROUTES.get(train_pnr, 'DELHI_MUMBAI')
    return ROUTES.get(route_name, ROUTES['DELHI_MUMBAI'])


def interpolate_position(route: list[tuple], route_index: float) -> tuple[float, float]:
    """Interpolate GPS position between route waypoints."""
    idx = int(route_index)
    frac = route_index - idx
    if idx >= len(route) - 1:
        return route[-1]
    lat1, lng1 = route[idx]
    lat2, lng2 = route[idx + 1]
    return (lat1 + (lat2 - lat1) * frac, lng1 + (lng2 - lng1) * frac)
