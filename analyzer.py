import json, os

# ===== TRATA Risk Engine =====

SIGNAL_WEIGHTS = {
    'unknown_number': 20,
    'otp_request':    50,
    'suspicious_link': 40,
}

def load_history():
    try:
        path = os.path.join(os.path.dirname(__file__), '..', 'data', 'history.json')
        with open(path) as f:
            return json.load(f)
    except:
        return []

def get_risk_multiplier(history):
    """Cold start: stricter for new users (< 5 transactions)."""
    return 1.5 if len(history) < 5 else 1.0

def analyze_risk(scenario: str) -> dict:
    history = load_history()
    multiplier = get_risk_multiplier(history)

    score = 0
    signals = []

    if scenario == 'call':
        score += SIGNAL_WEIGHTS['unknown_number']
        signals.append('unknown_number')

    elif scenario == 'otp':
        score += SIGNAL_WEIGHTS['unknown_number']
        score += SIGNAL_WEIGHTS['otp_request']
        signals.extend(['unknown_number', 'otp_request'])

    elif scenario == 'link':
        score += SIGNAL_WEIGHTS['suspicious_link']
        signals.append('suspicious_link')

    # Apply cold start multiplier, cap at 100
    final_score = min(int(score * multiplier), 100)

    # Classify
    if final_score >= 70:
        status = 'HIGH'
    elif final_score >= 40:
        status = 'MEDIUM'
    else:
        status = 'LOW'

    return {
        'score': final_score,
        'status': status,
        'signals': signals,
        'cold_start': multiplier > 1.0
    }
