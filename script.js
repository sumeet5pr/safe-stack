// ===== TRATA – Fraud Protection System =====
// script.js — Fully integrated with Flask backend

// ===== STATE =====
let blockedCount = 0;
let totalSaved = 0;
let currentScore = 0;

const SCENARIO_UI = {
  call: {
    emoji: '📞',
    message: 'Do NOT share your OTP!',
    sub: 'Bank officials never ask for OTP over the phone.',
    hindi: 'रुको! OTP कभी शेयर मत करो। Bank kabhi OTP nahi maangta.',
    voice: 'Ruko! Kisi ne OTP maanga hai. Bank kabhi OTP nahi maangta. Abhi CANCEL dabao.',
    overlay: true
  },
  otp: {
    emoji: '🔐',
    message: 'OTP Sharing Attempt Detected!',
    sub: 'Never share your OTP with anyone. This is a scam.',
    hindi: 'खतरा! OTP किसी को मत बताओ। यह धोखाधड़ी है।',
    voice: 'Khatre ki ghanti! OTP kisi ko mat batao. Yeh dhokha hai. Turant CANCEL karo.',
    overlay: true
  },
  link: {
    emoji: '🔗',
    message: 'Suspicious Link Detected!',
    sub: 'This link may be a phishing attempt. Do not click.',
    hindi: 'सावधान! यह link खतरनाक हो सकता है।',
    voice: 'Savdhaan! Yeh link suspicious hai. Is par click mat karo.',
    overlay: false
  }
};

// ===== MAIN TRIGGER — calls Flask API =====
async function triggerScenario(type) {
  showDetecting();

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenario: type })
    });

    if (!response.ok) throw new Error('API error');

    const result = await response.json();
    currentScore = result.score;
    const ui = SCENARIO_UI[type];

    updateSignals(result);
    updateStats(result);
    showAlertBox(result, ui);
    speakAlert(ui.voice);
    vibrateAlert(result.status);
    addLog(result, ui);

    if (ui.overlay && result.status === 'HIGH') {
      setTimeout(() => showOverlay(result, ui), 400);
    }

  } catch (err) {
    console.error('API call failed:', err);
    addLogEntry('⚠️ Could not reach backend. Is Flask running?', 'log-medium');
    hideDetecting();
  }
}

// ===== DETECTING ANIMATION =====
function showDetecting() {
  const idle = document.getElementById('alert-idle');
  const active = document.getElementById('alert-active');
  const box = document.getElementById('alert-box');

  active.classList.add('hidden');
  idle.classList.remove('hidden');
  idle.innerHTML = `
    <div class="text-center">
      <div class="text-4xl mb-4 animate-spin inline-block">⚙️</div>
      <p class="font-orbitron text-blue-400 text-lg tracking-wider animate-pulse">ANALYZING...</p>
      <p class="text-gray-600 font-mono text-xs mt-2">Running risk engine on Flask</p>
    </div>`;
  box.classList.remove('alert-box-idle','alert-box-high','alert-box-medium','alert-box-low');
}

function hideDetecting() {
  const idle = document.getElementById('alert-idle');
  idle.innerHTML = `
    <div class="idle-shield mx-auto mb-4">
      <svg width="64" height="64" viewBox="0 0 32 32" fill="none" class="mx-auto">
        <path d="M16 2L4 7v9c0 7.18 5.16 13.9 12 15.5C22.84 29.9 28 23.18 28 16V7L16 2z"
          fill="none" stroke="#22c55e" stroke-width="1.5" opacity="0.6"/>
        <path d="M11 16l3.5 3.5L21 12" stroke="#22c55e" stroke-width="2" stroke-linecap="round"/>
      </svg>
    </div>
    <p class="font-orbitron text-green-500 text-lg tracking-wider">SYSTEM PROTECTED</p>
    <p class="text-gray-600 font-mono text-xs mt-2">No threats detected. Monitoring active.</p>`;
  document.getElementById('alert-box').classList.add('alert-box-idle');
}

// ===== SIGNAL BADGES =====
function updateSignals(result) {
  const weights  = { unknown_number: 20, otp_request: 50, suspicious_link: 40 };
  const sigMap   = { unknown_number: 'sig-unknown', otp_request: 'sig-otp', suspicious_link: 'sig-link' };
  const badgeCls = { unknown_number: 'badge-active-red', otp_request: 'badge-active-red', suspicious_link: 'badge-active-yellow' };

  ['sig-unknown','sig-otp','sig-link'].forEach(id => {
    const el = document.getElementById(id);
    el.textContent = '+0';
    el.className = 'signal-badge badge-inactive';
  });

  result.signals.forEach(sig => {
    const el = document.getElementById(sigMap[sig]);
    if (el) { el.textContent = `+${weights[sig]}`; el.className = `signal-badge ${badgeCls[sig]}`; }
  });

  const total = document.getElementById('sig-total');
  total.textContent = `${result.score} / 100`;
  const colors = { HIGH: '#f87171', MEDIUM: '#fbbf24', LOW: '#4ade80' };
  total.style.color = colors[result.status] || '#fff';
}

// ===== STATS BAR =====
function updateStats(result) {
  const colors = { HIGH: '#f87171', MEDIUM: '#fbbf24', LOW: '#4ade80' };
  const scoreEl = document.getElementById('stat-score');
  const levelEl = document.getElementById('stat-level');
  scoreEl.textContent = result.score;
  scoreEl.style.color = colors[result.status];
  levelEl.textContent = result.status;
  levelEl.style.color = colors[result.status];
  if (result.cold_start) addLogEntry('ℹ️ Cold start mode active: strict thresholds applied.', 'log-medium');
}

// ===== ALERT BOX =====
function showAlertBox(result, ui) {
  const box    = document.getElementById('alert-box');
  const idle   = document.getElementById('alert-idle');
  const active = document.getElementById('alert-active');
  const colors = { HIGH: '#f87171', MEDIUM: '#fbbf24', LOW: '#4ade80' };

  idle.classList.add('hidden');
  active.classList.remove('hidden');

  document.getElementById('alert-emoji').textContent          = ui.emoji;
  document.getElementById('alert-level-text').textContent     = `${result.status} RISK`;
  document.getElementById('alert-level-text').style.color     = colors[result.status];
  document.getElementById('alert-score-display').textContent  = result.score;
  document.getElementById('alert-score-display').style.color  = colors[result.status];
  document.getElementById('alert-message').textContent        = ui.message;
  document.getElementById('alert-sub').textContent            = ui.sub;
  document.getElementById('hindi-text').textContent           = ui.hindi;

  box.classList.remove('alert-box-idle','alert-box-high','alert-box-medium','alert-box-low');
  const boxClass = { HIGH: 'alert-box-high', MEDIUM: 'alert-box-medium', LOW: 'alert-box-low' };
  box.classList.add(boxClass[result.status]);
}

// ===== VOICE =====
function speakAlert(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'hi-IN'; u.rate = 0.85; u.pitch = 1.1; u.volume = 1;
  window.speechSynthesis.speak(u);
}

// ===== VIBRATION =====
function vibrateAlert(level) {
  if (!('vibrate' in navigator)) return;
  const p = { HIGH: [1000,300,1000,300,1000,300,1000], MEDIUM: [500,300,500], LOW: [200] };
  navigator.vibrate(p[level] || [500]);
}

// ===== OVERLAY =====
function showOverlay(result, ui) {
  document.getElementById('overlay-msg').textContent   = ui.message;
  document.getElementById('overlay-score').textContent = result.score;
  document.getElementById('fullscreen-overlay').classList.remove('hidden');
  speakAlert(ui.voice);
  vibrateAlert(result.status);
}

function dismissOverlay(isSafe) {
  document.getElementById('fullscreen-overlay').classList.add('hidden');
  window.speechSynthesis.cancel();
  if (!isSafe) {
    blockedCount++;
    totalSaved += currentScore >= 80 ? 62000 : currentScore >= 60 ? 47000 : 15000;
    document.getElementById('stat-blocked').textContent = blockedCount;
    document.getElementById('stat-saved').textContent   = `₹${totalSaved.toLocaleString('en-IN')}`;
    addLogEntry('🛡️ Fraud blocked by user action.', 'log-safe');
  } else {
    addLogEntry('ℹ️ User marked as safe. Contact noted.', 'log-medium');
  }
}

// ===== USER ACTIONS =====
function markSafe()   { window.speechSynthesis.cancel(); addLogEntry('ℹ️ User marked contact as safe.','log-medium'); resetAlertBox(); }
function markDanger() {
  window.speechSynthesis.cancel();
  blockedCount++;
  totalSaved += currentScore >= 80 ? 62000 : currentScore >= 60 ? 47000 : 15000;
  document.getElementById('stat-blocked').textContent = blockedCount;
  document.getElementById('stat-saved').textContent   = `₹${totalSaved.toLocaleString('en-IN')}`;
  addLogEntry('🛡️ Fraud attempt blocked.', 'log-safe');
  resetAlertBox();
}

// ===== RESET =====
function resetSystem() {
  window.speechSynthesis.cancel();
  resetAlertBox();
  ['sig-unknown','sig-otp','sig-link'].forEach(id => {
    const el = document.getElementById(id);
    el.textContent = '+0'; el.className = 'signal-badge badge-inactive';
  });
  document.getElementById('sig-total').textContent    = '0 / 100';
  document.getElementById('sig-total').style.color    = '';
  document.getElementById('stat-score').textContent   = '—';
  document.getElementById('stat-score').style.color   = '#f87171';
  document.getElementById('stat-level').textContent   = 'IDLE';
  document.getElementById('stat-level').style.color   = '#fbbf24';
  addLogEntry('🔄 System reset. Monitoring active.', 'log-safe');
}

function resetAlertBox() {
  const box = document.getElementById('alert-box');
  box.classList.remove('alert-box-high','alert-box-medium','alert-box-low');
  box.classList.add('alert-box-idle');
  hideDetecting();
  document.getElementById('alert-idle').classList.remove('hidden');
  document.getElementById('alert-active').classList.add('hidden');
}

// ===== LOG =====
function addLog(result, ui) {
  const cls = result.status === 'HIGH' ? 'log-high' : result.status === 'MEDIUM' ? 'log-medium' : 'log-safe';
  addLogEntry(`[${result.status}] ${ui.message} — Score: ${result.score}/100`, cls);
}

function addLogEntry(message, cssClass = '') {
  const log = document.getElementById('activity-log');
  if (!log) return;
  const time  = new Date().toTimeString().split(' ')[0];
  const entry = document.createElement('div');
  entry.className = `log-entry ${cssClass}`;
  entry.innerHTML = `<span style="color:#4b5563">${time}</span> ${message}`;
  log.insertBefore(entry, log.firstChild);
  while (log.children.length > 20) log.removeChild(log.lastChild);
}

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  addLogEntry('Flask backend connected. Monitoring active.', '');
});
