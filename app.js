// Map weather codes from Open-Meteo to readable text strings
const weatherCodeMap = {
    0: "Clear sky",
    1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
    45: "Fog", 48: "Depositing rime fog",
    51: "Light drizzle", 53: "Moderate drizzle", 55: "Dense drizzle",
    61: "Slight rain", 63: "Moderate rain", 65: "Heavy rain",
    71: "Slight snow fall", 73: "Moderate snow fall", 75: "Heavy snow fall",
    80: "Slight rain showers", 81: "Moderate rain showers", 82: "Violent rain showers",
    95: "Thunderstorm"
};

// DOM Elements
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');
const statusMessage = document.getElementById('status-message');
const weatherCard = document.getElementById('weather-card');

const locationName = document.getElementById('location-name');
const tempVal = document.getElementById('temp-val');
const humidityVal = document.getElementById('humidity-val');
const windVal = document.getElementById('wind-val');
const conditionVal = document.getElementById('condition-val');

// Event Listeners
searchBtn.addEventListener('click', handleSearch);
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSearch();
});

// Main orchestrator function using async/await
async function handleSearch() {
    const query = cityInput.value.trim();
    if (!query) {
        showStatus("Please enter a city name.", "error");
        return;
    }

    showStatus("Fetching location and weather data...", "loading");
    weatherCard.classList.add('hidden');

    try {
        // Step 1: Resolve City Name to Coordinates (Geocoding API)
        const geoUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`;
        const geoResponse = await fetch(geoUrl, {
            headers: { 'User-Agent': 'WeatherDashboardAssignment/1.0' }
        });

        if (!geoResponse.ok) {
            throw new Error(`Geocoding server error: ${geoResponse.status}`);
        }

        const geoData = await geoResponse.json();
        
        // Error handling if city isn't found
        if (geoData.length === 0) {
            throw new Error("City not found. Please try another search terms.");
        }

        // Parsing nested data from geocoding object
        const { lat, lon, display_name } = geoData[0];

        // Step 2: Fetch weather metrics using coordinates (Weather REST API)
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`;
        const weatherResponse = await fetch(weatherUrl);

        if (!weatherResponse.ok) {
            throw new Error(`Weather data server error: ${weatherResponse.status}`);
        }

        const weatherData = await weatherResponse.json();

        // Step 3: Dynamically render complex nested JSON objects to the UI
        renderWeatherData(display_name, weatherData);
        clearStatus();

    } catch (error) {
        // Comprehensive Error Handling
        console.error("Dashboard Error:", error);
        showStatus(error.message || "An unexpected network error occurred.", "error");
    }
}

// Function to safely extract nested JSON fields and update DOM
function renderWeatherData(displayName, data) {
    // Navigating complex nested JSON structure: data -> current -> metrics
    const currentMetrics = data.current;
    const units = data.current_units;

    if (!currentMetrics) {
        throw new Error("Weather data format invalid.");
    }

    // Extracting nested primitives
    const temp = `${currentMetrics.temperature_2m}${units.temperature_2m || '°C'}`;
    const humidity = `${currentMetrics.relative_humidity_2m}${units.relative_humidity_2m || '%'}`;
    const windSpeed = `${currentMetrics.wind_speed_10m} ${units.wind_speed_10m || 'km/h'}`;
    const code = currentMetrics.weather_code;
    const conditionText = weatherCodeMap[code] || "Unknown conditions";

    // Updating DOM
    locationName.textContent = displayName.split(',')[0] + ', ' + (displayName.split(',').slice(-1)[0] || '');
    tempVal.textContent = temp;
    humidityVal.textContent = humidity;
    windVal.textContent = windSpeed;
    conditionVal.textContent = conditionText;

    // Reveal Dashboard Metrics Card
    weatherCard.classList.remove('hidden');
}

// UI helper functions for messaging
function showStatus(message, type) {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
    statusMessage.classList.remove('hidden');
}

function clearStatus() {
    statusMessage.classList.add('hidden');
    statusMessage.textContent = "";
}