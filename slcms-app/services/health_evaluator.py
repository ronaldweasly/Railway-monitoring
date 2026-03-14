# services/health_evaluator.py

def evaluate_health(reading, thresholds=None):
    """
    Evaluates the health status of a locomotive based on a single data reading.

    Args:
        reading (dict): A dictionary containing 'temperature', 'vibration',
                         and 'brake_pressure'.
        thresholds (dict, optional): A dictionary containing 'temp_warning', 'temp_critical',
                                     'vib_warning', 'vib_critical', 'pressure_warning', 'pressure_critical'.
                                     If None, uses default hardcoded values (for fallback/testing).

    Returns:
        dict: A dictionary with 'status' (str) and 'color_class' (str).
    """
    # Define default thresholds if none are provided
    default_thresholds = {
        'temp_warning': 80.0,
        'temp_critical': 90.0,
        'vib_warning': 6.0,
        'vib_critical': 8.0,
        'pressure_warning': 4.0,  # Pressure is warning BELOW this value
        'pressure_critical': 3.0  # Pressure is critical BELOW this value
    }
    active_thresholds = thresholds if thresholds is not None else default_thresholds

    temp = reading.get('temperature', 0)
    vibration = reading.get('vibration', 0)
    pressure = reading.get('brake_pressure', 0)

    # Critical Conditions
    if (temp > active_thresholds['temp_critical'] or
        vibration > active_thresholds['vib_critical'] or
        pressure < active_thresholds['pressure_critical']):
        return {'status': 'Critical', 'color_class': 'table-danger'}

    # Warning Conditions
    if (temp > active_thresholds['temp_warning'] or
        vibration > active_thresholds['vib_warning'] or
        pressure < active_thresholds['pressure_warning']):
        return {'status': 'Warning', 'color_class': 'table-warning'}

    # Good Condition
    return {'status': 'Good', 'color_class': 'table-success'}