from flask import Flask, render_template, jsonify, request # type: ignore
from utils.analyzer import analyze_risk
import json, os

app = Flask(__name__)

# ===== ROUTES =====

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/dashboard')
def dashboard():
    return render_template('dashboard.html')

@app.route('/about')
def about():
    return render_template('about.html')

# ===== RISK API =====
@app.route('/api/analyze', methods=['POST'])
def analyze():
    data = request.get_json()
    scenario = data.get('scenario', 'unknown')
    result = analyze_risk(scenario)
    return jsonify(result)

# ===== HISTORY API =====
@app.route('/api/history', methods=['GET'])
def history():
    try:
        history_path = os.path.join(os.path.dirname(__file__), 'data', 'history.json')
        with open(history_path, 'r') as f:
            data = json.load(f)
        return jsonify(data)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
