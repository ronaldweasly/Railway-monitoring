-- SLCMS Seed Data
-- Default admin user (password: admin) and thresholds

-- Insert default thresholds
INSERT INTO thresholds (id, temp_warning, temp_critical, vib_warning, vib_critical, pressure_warning, pressure_critical)
VALUES (1, 80.0, 90.0, 6.0, 8.0, 4.0, 3.0)
ON CONFLICT (id) DO NOTHING;

-- Insert default admin user (password hash for 'admin' using bcrypt)
-- The gateway service will create this on first startup if missing

-- Seed trains
INSERT INTO trains (pnr, name, current_location, latitude, longitude, speed, status, route_index, direction, route_name) VALUES
('12951', 'Mumbai Rajdhani', 'Surat', 21.1702, 72.8311, 82.0, 'Running', 9.0, 'forward', 'DELHI_MUMBAI'),
('12953', 'August Kranti Rajdhani', 'Vadodara', 22.300, 73.18, 78.0, 'Running', 6.0, 'forward', 'DELHI_MUMBAI'),
('12301', 'Howrah Rajdhani (via Gaya)', 'Dhanbad Jn', 23.8041, 86.4412, 85.0, 'Running', 2.0, 'forward', 'KOLKATA_DELHI'),
('12305', 'Howrah Rajdhani (via Patna)', 'Patna Jn', 25.5941, 85.1376, 90.0, 'Running', 3.0, 'forward', 'KOLKATA_DELHI'),
('22691', 'Bengaluru Rajdhani', 'Secunderabad Jn', 17.4399, 78.4983, 75.0, 'Running', 4.0, 'forward', 'MUMBAI_CHENNAI'),
('12429', 'Lucknow Rajdhani', 'Kanpur Central', 26.4499, 80.3319, 88.0, 'Running', 6.0, 'forward', 'KOLKATA_DELHI'),
('12453', 'Ranchi Rajdhani', 'Bokaro Steel City', 23.6693, 86.1511, 0.0, 'Idle', 2.0, 'forward', 'KOLKATA_DELHI'),
('12433', 'Chennai Rajdhani', 'Nagpur', 21.1458, 79.0882, 72.0, 'Running', 5.0, 'forward', 'MUMBAI_CHENNAI'),
('12001', 'New Delhi-Bhopal Shatabdi', 'Agra Cantt', 27.1767, 78.0081, 95.0, 'Running', 2.0, 'forward', 'KOLKATA_DELHI'),
('12027', 'Mumbai-Bengaluru Shatabdi', 'Pune Jn', 18.5204, 73.8567, 0.0, 'Maintenance', 1.0, 'forward', 'BANGALORE_MUMBAI'),
('12243', 'Chennai-Coimbatore Shatabdi', 'Salem Jn', 11.6643, 78.1460, 70.0, 'Running', 3.0, 'forward', 'MUMBAI_CHENNAI'),
('12261', 'Mumbai CSMT-Howrah Duronto', 'Nagpur', 21.1458, 79.0882, 80.0, 'Running', 4.0, 'forward', 'KOLKATA_DELHI'),
('12267', 'Mumbai-Ahmedabad Duronto', 'Surat', 21.1702, 72.8311, 85.0, 'Running', 4.0, 'forward', 'PUNE_AHMEDABAD'),
('12273', 'Howrah-New Delhi Duronto', 'Lucknow', 26.8467, 80.9462, 92.0, 'Running', 6.0, 'forward', 'KOLKATA_DELHI'),
('12285', 'Secunderabad-HN Duronto', 'Bhopal', 23.2599, 77.4126, 78.0, 'Running', 3.0, 'forward', 'CHENNAI_HYDERABAD'),
('22439', 'New Delhi-Katra Vande Bharat', 'Ambala Cantt', 30.3782, 76.7767, 88.0, 'Running', 6.0, 'forward', 'AHMEDABAD_DELHI'),
('22435', 'Varanasi-ND Vande Bharat', 'Prayagraj', 25.4358, 81.8463, 90.0, 'Running', 5.0, 'forward', 'KOLKATA_DELHI'),
('20901', 'Mumbai-Gandhinagar Vande Bharat', 'Bhullanpur', 25.3176, 82.9739, 85.0, 'Running', 4.0, 'forward', 'PUNE_AHMEDABAD'),
('82901', 'Mumbai-Ahmedabad Tejas', 'Vapi', 20.25, 72.90, 80.0, 'Running', 3.0, 'forward', 'PUNE_AHMEDABAD'),
('12137', 'Punjab Mail', 'Itarsi Jn', 22.6145, 77.7625, 65.0, 'Running', 5.0, 'forward', 'KOLKATA_DELHI'),
('12311', 'Kalka Mail', 'Panipat', 29.3909, 76.9635, 70.0, 'Running', 7.0, 'forward', 'KOLKATA_DELHI'),
('12723', 'Telangana Express', 'Jhansi', 25.4358, 78.5685, 75.0, 'Running', 2.0, 'forward', 'CHENNAI_HYDERABAD'),
('12801', 'Purushottam Express', 'Gaya Jn', 24.7950, 84.9994, 72.0, 'Running', 3.0, 'forward', 'KOLKATA_DELHI'),
('12863', 'Howrah-Yesvantpur Express', 'Visakhapatnam', 17.6868, 83.2185, 68.0, 'Running', 4.0, 'backward', 'KOLKATA_DELHI'),
('12903', 'Golden Temple Mail', 'Kota Jn', 25.1800, 75.8450, 80.0, 'Running', 5.0, 'forward', 'AHMEDABAD_DELHI'),
('12925', 'Paschim Express', 'Ratlam', 23.3343, 75.0376, 0.0, 'Idle', 3.0, 'forward', 'BANGALORE_MUMBAI'),
('16590', 'Rani Chennamma Express', 'Hubli', 15.3647, 75.1240, 60.0, 'Running', 3.0, 'forward', 'BANGALORE_MUMBAI'),
('11077', 'Jhelum Express', 'Gwalior', 26.2183, 78.1828, 70.0, 'Running', 3.0, 'forward', 'KOLKATA_DELHI'),
('12192', 'Shramjeevi Express', 'Varanasi', 25.3176, 82.9739, 0.0, 'Idle', 4.0, 'forward', 'KOLKATA_DELHI'),
('12321', 'Mumbai Mail (via Gaya)', 'Jabalpur', 23.1815, 79.9864, 72.0, 'Running', 5.0, 'backward', 'KOLKATA_DELHI'),
('12449', 'Goa Sampark Kranti', 'Ratnagiri', 16.9944, 73.3000, 65.0, 'Running', 4.0, 'forward', 'BANGALORE_MUMBAI'),
('12561', 'Swatantrata Senani Express', 'Gorakhpur', 26.7588, 83.3697, 68.0, 'Running', 5.0, 'forward', 'KOLKATA_DELHI'),
('12715', 'Sachkhand Express', 'Aurangabad', 19.8762, 75.3433, 0.0, 'Maintenance', 2.0, 'forward', 'BANGALORE_MUMBAI'),
('12791', 'Secunderabad-Danapur Express', 'Warangal', 18.0000, 79.5833, 72.0, 'Running', 4.0, 'forward', 'CHENNAI_HYDERABAD'),
('14257', 'Kashi Vishwanath Express', 'Lucknow', 26.8467, 80.9462, 65.0, 'Running', 6.0, 'backward', 'KOLKATA_DELHI'),
('15018', 'Gorakhpur-LTT Express', 'Allahabad', 25.4358, 81.8463, 62.0, 'Running', 5.0, 'forward', 'KOLKATA_DELHI'),
('19037', 'Avadh Express', 'Mathura', 27.4924, 77.6737, 70.0, 'Running', 7.0, 'forward', 'KOLKATA_DELHI')
ON CONFLICT (pnr) DO NOTHING;
