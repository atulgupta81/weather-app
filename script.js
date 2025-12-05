// Weather API base URL
const API_BASE = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_API = 'https://api.open-meteo.com/v1/forecast';

// DOM Elements
const searchInput = document.getElementById('searchInput');
const suggestions = document.getElementById('suggestions');
const error = document.getElementById('error');
const loading = document.getElementById('loading');
const weatherContent = document.getElementById('weatherContent');
const defaultState = document.getElementById('defaultState');

// Weather code to emoji mapping
const weatherEmojis = {
    0: '☀️',    // Clear sky
    1: '🌤️',   // Mainly clear
    2: '⛅',    // Partly cloudy
    3: '☁️',    // Overcast
    45: '🌫️',  // Foggy
    48: '🌫️',  // Depositing rime fog
    51: '🌧️',  // Light drizzle
    53: '🌧️',  // Moderate drizzle
    55: '🌧️',  // Dense drizzle
    61: '🌧️',  // Slight rain
    63: '🌧️',  // Moderate rain
    65: '⛈️',  // Heavy rain
    71: '❄️',  // Slight snow
    73: '❄️',  // Moderate snow
    75: '❄️',  // Heavy snow
    80: '🌦️',  // Slight rain showers
    81: '🌧️',  // Moderate rain showers
    82: '⛈️',  // Violent rain showers
    85: '❄️',  // Slight snow showers
    86: '❄️',  // Heavy snow showers
    95: '⛈️',  // Thunderstorm
    96: '⛈️',  // Thunderstorm with slight hail
    97: '⛈️',  // Thunderstorm with heavy hail
};

// Weather code to description mapping
const weatherDescriptions = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Foggy',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    80: 'Rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with hail',
    97: 'Thunderstorm with heavy hail',
};

// Search for cities
searchInput.addEventListener('input', async (e) => {
    const query = e.target.value.trim();
    
    if (query.length < 2) {
        suggestions.style.display = 'none';
        return;
    }

    try {
        const response = await fetch(`${API_BASE}?name=${query}&count=5&language=en&format=json`);
        const data = await response.json();

        if (data.results && data.results.length > 0) {
            suggestions.innerHTML = data.results
                .map(city => `
                    <div class="suggestion-item" onclick="selectCity('${city.name}', ${city.latitude}, ${city.longitude})">
                        <strong>${city.name}</strong>${city.admin1 ? ', ' + city.admin1 : ''}
                        ${city.country ? ', ' + city.country : ''}
                    </div>
                `)
                .join('');
            suggestions.style.display = 'block';
        } else {
            suggestions.style.display = 'none';
        }
    } catch (err) {
        console.error('Error searching cities:', err);
        suggestions.style.display = 'none';
    }
});

// Select city from suggestions
function selectCity(cityName, lat, lon) {
    searchInput.value = cityName;
    suggestions.style.display = 'none';
    fetchWeather(lat, lon, cityName);
}

// Search weather
function searchWeather() {
    const query = searchInput.value.trim();
    if (!query) return;

    const item = document.querySelector('.suggestion-item');
    if (item) {
        item.click();
    }
}

// Fetch weather data
async function fetchWeather(lat, lon, cityName) {
    try {
        hideError();
        showLoading(true);
        defaultState.style.display = 'none';

        const response = await fetch(
            `${WEATHER_API}?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature_2m,weather_code,wind_speed_10m,pressure_msl,weather_code&hourly=weather_code,temperature_2m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,wind_speed_10m_max,uv_index_max&timezone=auto`
        );

        if (!response.ok) throw new Error('Weather data not found');

        const data = await response.json();
        displayWeather(data, cityName, lat, lon);
    } catch (err) {
        showError('Unable to fetch weather data. Please try again.');
        showLoading(false);
        defaultState.style.display = 'flex';
    }
}

// Display weather data
function displayWeather(data, cityName, lat, lon) {
    const current = data.current;
    const hourly = data.hourly;
    const daily = data.daily;

    // Current weather
    const weatherCode = current.weather_code;
    const emoji = weatherEmojis[weatherCode] || '🌤️';
    const description = weatherDescriptions[weatherCode] || 'Unknown';

    document.getElementById('cityName').textContent = cityName;
    document.getElementById('temperature').textContent = Math.round(current.temperature_2m);
    document.getElementById('weatherDesc').textContent = description;
    document.getElementById('weatherIcon').textContent = emoji;
    document.getElementById('feelsLike').textContent = Math.round(current.apparent_temperature_2m);
    document.getElementById('humidity').textContent = current.relative_humidity_2m;
    document.getElementById('windSpeed').textContent = Math.round(current.wind_speed_10m);
    document.getElementById('pressure').textContent = Math.round(current.pressure_msl);
    document.getElementById('uvIndex').textContent = Math.round(daily.uv_index_max[0] * 10) / 10;
    
    // Visibility (approximate from humidity)
    const visibility = current.relative_humidity_2m < 50 ? 10 : current.relative_humidity_2m < 70 ? 7 : 5;
    document.getElementById('visibility').textContent = visibility;

    // Date and time
    const now = new Date();
    document.getElementById('dateTime').textContent = now.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    // 7-day forecast
    const forecastContainer = document.getElementById('forecastContainer');
    forecastContainer.innerHTML = daily.time.slice(0, 7)
        .map((date, index) => {
            const weatherCode = daily.weather_code[index];
            const maxTemp = daily.temperature_2m_max[index];
            const minTemp = daily.temperature_2m_min[index];
            const emoji = weatherEmojis[weatherCode] || '🌤️';
            const description = weatherDescriptions[weatherCode] || 'Unknown';
            const dateObj = new Date(date);
            const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' });

            return `
                <div class="forecast-card">
                    <div class="forecast-date">${dayName}</div>
                    <div class="forecast-icon">${emoji}</div>
                    <div class="forecast-temp">${Math.round(maxTemp)}°</div>
                    <div style="font-size: 0.85rem; color: #ccc; margin-bottom: 4px;">${Math.round(minTemp)}°</div>
                    <div class="forecast-condition">${description}</div>
                </div>
            `;
        })
        .join('');

    showLoading(false);
    weatherContent.style.display = 'block';
}

// Show/hide loading
function showLoading(show) {
    loading.style.display = show ? 'block' : 'none';
}

// Show error
function showError(message) {
    error.textContent = message;
    error.style.display = 'block';
}

// Hide error
function hideError() {
    error.style.display = 'none';
}

// Allow Enter key to search
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchWeather();
    }
});

// Close suggestions when clicking outside
document.addEventListener('click', (e) => {
    if (!e.target.matches('.search-input') && !e.target.matches('.suggestion-item')) {
        suggestions.style.display = 'none';
    }
});