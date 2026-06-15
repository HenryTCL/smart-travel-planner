const db = require('../models/db');
const axios = require('axios');

const createTrip = (req, res, next) => {
  try {
    const { destination, country, start_date, end_date, notes, rating } = req.body;
    const userId = req.user.id;

    if (!destination || !country) {
      return res.status(400).json({ success: false, message: 'Destination and country are required.' });
    }

    const stmt = db.prepare(`
      INSERT INTO trips (user_id, destination, country, start_date, end_date, notes, rating)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(userId, destination, country, start_date, end_date, notes, rating);
    const newTrip = db.prepare('SELECT * FROM trips WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json({ success: true, message: 'Trip created successfully.', data: newTrip });
  } catch (error) {
    next(error);
  }
};

const getAllTrips = (req, res, next) => {
  try {
    const trips = db.prepare('SELECT * FROM trips WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
    res.status(200).json({ success: true, count: trips.length, data: trips });
  } catch (error) {
    next(error);
  }
};

const getTripById = (req, res, next) => {
  try {
    const trip = db.prepare('SELECT * FROM trips WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found.' });
    res.status(200).json({ success: true, data: trip });
  } catch (error) {
    next(error);
  }
};

const updateTrip = (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { destination, country, start_date, end_date, notes, rating } = req.body;

    const existingTrip = db.prepare('SELECT * FROM trips WHERE id = ? AND user_id = ?').get(id, userId);
    if (!existingTrip) return res.status(404).json({ success: false, message: 'Trip not found.' });

    db.prepare(`
      UPDATE trips SET destination=?, country=?, start_date=?, end_date=?, notes=?, rating=?, updated_at=CURRENT_TIMESTAMP
      WHERE id=? AND user_id=?
    `).run(
      destination || existingTrip.destination,
      country || existingTrip.country,
      start_date !== undefined ? start_date : existingTrip.start_date,
      end_date !== undefined ? end_date : existingTrip.end_date,
      notes !== undefined ? notes : existingTrip.notes,
      rating !== undefined ? rating : existingTrip.rating,
      id, userId
    );

    const updatedTrip = db.prepare('SELECT * FROM trips WHERE id = ?').get(id);
    res.status(200).json({ success: true, message: 'Trip updated successfully.', data: updatedTrip });
  } catch (error) {
    next(error);
  }
};

const deleteTrip = (req, res, next) => {
  try {
    const trip = db.prepare('SELECT * FROM trips WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found.' });

    db.prepare('DELETE FROM trips WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.status(200).json({ success: true, message: 'Trip deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

const getWeather = async (req, res, next) => {
  try {
    const { city } = req.params;
    const apiKey = process.env.OPENWEATHER_API_KEY;
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${apiKey}&units=metric`;

    const response = await axios.get(url);
    const data = response.data;

    res.status(200).json({
      success: true,
      data: {
        city: data.name,
        country: data.sys.country,
        temperature: data.main.temp,
        feels_like: data.main.feels_like,
        humidity: data.main.humidity,
        description: data.weather[0].description,
        icon: `https://openweathermap.org/img/wn/${data.weather[0].icon}@2x.png`,
        wind_speed: data.wind.speed
      }
    });
  } catch (error) {
    if (error.response?.status === 404) {
      return res.status(404).json({ success: false, message: `City "${req.params.city}" not found.` });
    }
    next(error);
  }
};

const getTripWithWeather = async (req, res, next) => {
  try {
    const trip = db.prepare('SELECT * FROM trips WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!trip) return res.status(404).json({ success: false, message: 'Trip not found.' });

    let weatherData = null;
    try {
      const apiKey = process.env.OPENWEATHER_API_KEY;
      const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(trip.destination)}&appid=${apiKey}&units=metric`;
      const weatherResponse = await axios.get(url);
      const w = weatherResponse.data;
      weatherData = {
        temperature: w.main.temp,
        feels_like: w.main.feels_like,
        humidity: w.main.humidity,
        description: w.weather[0].description,
        icon: `https://openweathermap.org/img/wn/${w.weather[0].icon}@2x.png`
      };
    } catch {
      weatherData = { error: 'Weather data currently unavailable.' };
    }

    res.status(200).json({ success: true, data: { trip, weather: weatherData } });
  } catch (error) {
    next(error);
  }
};

module.exports = { createTrip, getAllTrips, getTripById, updateTrip, deleteTrip, getWeather, getTripWithWeather };