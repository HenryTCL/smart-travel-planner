// app.js - Frontend logic
const API = 'http://localhost:5000/api';
let token = localStorage.getItem('token') || null;

// Show main app if already logged in
window.onload = () => {
  if (token) showMainSection();
};

function showMsg(id, text, isError = false) {
  const el = document.getElementById(id);
  el.textContent = text;
  el.className = isError ? 'msg error' : 'msg';
}

// ─── AUTH ───────────────────────────────────────────────────────────────────
async function register() {
  const username = document.getElementById('username').value;
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  try {
    const res = await fetch(`${API}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password })
    });
    const data = await res.json();
    showMsg('auth-msg', data.message, !data.success);
  } catch (err) {
    showMsg('auth-msg', 'Network error. Is the server running?', true);
  }
}

async function login() {
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  try {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();

    if (data.success) {
      token = data.data.token;
      localStorage.setItem('token', token);
      localStorage.setItem('username', data.data.user.username);
      showMainSection();
    } else {
      showMsg('auth-msg', data.message, true);
    }
  } catch (err) {
    showMsg('auth-msg', 'Network error. Is the server running?', true);
  }
}

function logout() {
  token = null;
  localStorage.clear();
  document.getElementById('auth-section').style.display = 'block';
  document.getElementById('main-section').style.display = 'none';
}

function showMainSection() {
  document.getElementById('auth-section').style.display = 'none';
  document.getElementById('main-section').style.display = 'block';
  document.getElementById('welcome-msg').textContent =
    `👋 Welcome, ${localStorage.getItem('username')}!`;
  loadTrips();
}

// Helper: attach token to every request
function authHeaders() {
  return { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };
}

// ─── TRIPS ──────────────────────────────────────────────────────────────────
async function addTrip() {
  const body = {
    destination: document.getElementById('destination').value,
    country: document.getElementById('country').value,
    start_date: document.getElementById('start_date').value,
    end_date: document.getElementById('end_date').value,
    notes: document.getElementById('notes').value,
    rating: document.getElementById('rating').value
  };

  try {
    const res = await fetch(`${API}/trips`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body)
    });
    const data = await res.json();
    showMsg('trip-msg', data.message, !data.success);
    if (data.success) loadTrips();
  } catch (err) {
    showMsg('trip-msg', 'Network error.', true);
  }
}

async function loadTrips() {
  try {
    const res = await fetch(`${API}/trips`, { headers: authHeaders() });
    const data = await res.json();
    const list = document.getElementById('trips-list');

    if (!data.success || data.count === 0) {
      list.innerHTML = '<p>No trips yet. Add your first trip above!</p>';
      return;
    }

    list.innerHTML = data.data.map(trip => `
      <div class="trip-item">
        <h3>📍 ${trip.destination}, ${trip.country}</h3>
        <p><strong>Dates:</strong> ${trip.start_date || 'N/A'} → ${trip.end_date || 'N/A'}</p>
        <p><strong>Notes:</strong> ${trip.notes || '—'}</p>
        <p><strong>Rating:</strong> ${'⭐'.repeat(trip.rating || 0)}</p>
        <button onclick="getWeatherForTrip(${trip.id}, '${trip.destination}')">🌤️ Weather</button>
        <button onclick="deleteTrip(${trip.id})" class="btn-danger">Delete</button>
        <div id="weather-${trip.id}"></div>
      </div>
    `).join('');
  } catch (err) {
    document.getElementById('trips-list').innerHTML = '<p>Error loading trips.</p>';
  }
}

async function deleteTrip(id) {
  if (!confirm('Delete this trip?')) return;
  try {
    const res = await fetch(`${API}/trips/${id}`, {
      method: 'DELETE', headers: authHeaders()
    });
    const data = await res.json();
    if (data.success) loadTrips();
  } catch (err) {
    alert('Error deleting trip.');
  }
}

// ─── WEATHER ────────────────────────────────────────────────────────────────
async function checkWeather() {
  const city = document.getElementById('weather-city').value;
  const result = document.getElementById('weather-result');
  result.innerHTML = 'Fetching weather...';

  try {
    const res = await fetch(`${API}/weather/${encodeURIComponent(city)}`, {
      headers: authHeaders()
    });
    const data = await res.json();

    if (data.success) {
      const w = data.data;
      result.innerHTML = `
        <div class="weather-card">
          <h3>${w.city}, ${w.country} <img src="${w.icon}" style="height:40px"/></h3>
          <p>🌡️ Temperature: <b>${w.temperature}°C</b> (Feels like ${w.feels_like}°C)</p>
          <p>💧 Humidity: ${w.humidity}%</p>
          <p>🌬️ Wind: ${w.wind_speed} m/s</p>
          <p>☁️ ${w.description}</p>
        </div>`;
    } else {
      result.innerHTML = `<p class="msg error">${data.message}</p>`;
    }
  } catch (err) {
    result.innerHTML = '<p class="msg error">Error fetching weather.</p>';
  }
}

async function getWeatherForTrip(tripId, destination) {
  const el = document.getElementById(`weather-${tripId}`);
  el.innerHTML = 'Loading weather...';

  try {
    const res = await fetch(`${API}/weather/${encodeURIComponent(destination)}`, {
      headers: authHeaders()
    });
    const data = await res.json();

    if (data.success) {
      const w = data.data;
      el.innerHTML = `
        <div class="weather-card" style="margin-top:8px">
          <b>Current Weather:</b> ${w.temperature}°C, ${w.description}
          <img src="${w.icon}" style="height:30px;vertical-align:middle"/>
        </div>`;
    } else {
      el.innerHTML = `<p style="color:red">${data.message}</p>`;
    }
  } catch (err) {
    el.innerHTML = '<p style="color:red">Weather unavailable.</p>';
  }
}