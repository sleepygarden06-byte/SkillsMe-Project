
let temperatureUnit = "C";
let weatherData = null;

async function getCoordinates(city) {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to find city information.");
    }

    const data = await response.json();

    console.log("Geocoding data:", data);

    if (!data.results || data.results.length === 0) {
        return null;
    }

    return data.results[0];
}

async function getWeather(lat, lon) {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=7`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to fetch weather information.");
    }

    const data = await response.json();

    console.log("Weather data:", data);

    return data;
}

function getWeatherCondition(code) {
    if (code === 0) return "Clear sky";
    if (code === 1) return "Mainly clear";
    if (code === 2) return "Partly cloudy";
    if (code === 3) return "Overcast";
    if (code === 45 || code === 48) return "Foggy";
    if (code >= 51 && code <= 57) return "Drizzle";
    if (code >= 61 && code <= 67) return "Rain";
    if (code >= 71 && code <= 77) return "Snow";
    if (code >= 80 && code <= 82) return "Rain showers";
    if (code >= 85 && code <= 86) return "Snow showers";
    if (code >= 95 && code <= 99) return "Thunderstorm";

    return "Unknown";
}

function getWeatherEmoji(code) {
    if (code === 0) return "☀️";
    if (code === 1 || code === 2) return "🌤️";
    if (code === 3) return "☁️";
    if (code === 45 || code === 48) return "🌫️";
    if (code >= 51 && code <= 57) return "🌦️";
    if (code >= 61 && code <= 67) return "🌧️";
    if (code >= 71 && code <= 77) return "❄️";
    if (code >= 80 && code <= 82) return "🌧️";
    if (code >= 85 && code <= 86) return "🌨️";
    if (code >= 95 && code <= 99) return "⛈️";

    return "🌤️";
}

function convertTemperature(celsius) {
    if (temperatureUnit === "F") {
        return Math.round((celsius * 9 / 5) + 32);
    }

    return Math.round(celsius);
}

function formatDate(dateString) {
    const date = new Date(dateString + "T12:00:00");

    return date.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric"
    });
}

function renderCurrent(data) {
    document.getElementById("city").textContent = data.city;

    document.getElementById("current-temp").textContent =
        convertTemperature(data.current.temperature) + "°" + temperatureUnit;

    document.getElementById("condition").textContent =
        getWeatherEmoji(data.current.code) + " " +
        getWeatherCondition(data.current.code);

    document.getElementById("humidity").textContent =
        data.current.humidity + "%";

    document.getElementById("wind").textContent =
        data.current.wind + " km/h";
}

function renderForecast(days) {
    const forecastContainer = document.getElementById("forecast-container");

    forecastContainer.innerHTML = "";

    days.forEach(function(day) {
        forecastContainer.innerHTML += `
            <div class="forecast-card">
                <p class="day">${formatDate(day.date)}</p>
                <p class="icon">${getWeatherEmoji(day.code)}</p>
                <p>${getWeatherCondition(day.code)}</p>
                <p class="high">Highest: ${convertTemperature(day.high)}°${temperatureUnit}</p>
                <p class="low">Lowest: ${convertTemperature(day.low)}°${temperatureUnit}</p>
            </div>
        `;
    });
}

function updateWeather() {
    if (!weatherData) return;

    renderCurrent(weatherData);
    renderForecast(weatherData.daily);
}

async function searchWeather(cityName) {
    const loading = document.getElementById("loading");
    const errorMessage = document.getElementById("error-message");
    const searchButton = document.getElementById("search-btn");

    loading.hidden = false;
    errorMessage.hidden = true;
    searchButton.disabled = true;
    searchButton.textContent = "Searching...";

    try {
        const location = await getCoordinates(cityName);

        if (!location) {
            errorMessage.textContent = "City not found. Please enter a valid city name.";
            errorMessage.hidden = false;
            return;
        }

        const result = await getWeather(
            location.latitude,
            location.longitude
        );

        weatherData = {
            city: location.name,
            current: {
                temperature: result.current.temperature_2m,
                code: result.current.weather_code,
                humidity: result.current.relative_humidity_2m,
                wind: result.current.wind_speed_10m
            },
            daily: result.daily.time.map(function(date, index) {
                return {
                    date: date,
                    code: result.daily.weather_code[index],
                    high: result.daily.temperature_2m_max[index],
                    low: result.daily.temperature_2m_min[index]
                };
            })
        };

        updateWeather();

    } catch (error) {
        console.error(error);
        errorMessage.textContent =
            "Unable to load weather. Please check your internet connection and try again.";
        errorMessage.hidden = false;

    } finally {
        loading.hidden = true;
        searchButton.disabled = false;
        searchButton.textContent = "Search";
    }
}

document.getElementById("search-form").addEventListener("submit", function(event) {
    event.preventDefault();

    const cityName = document.getElementById("city-input").value.trim();

    if (cityName === "") {
        return;
    }

    searchWeather(cityName);
});

document.getElementById("celsius-btn").addEventListener("click", function() {
    temperatureUnit = "C";
    updateWeather();
});

document.getElementById("fahrenheit-btn").addEventListener("click", function() {
    temperatureUnit = "F";
    updateWeather();
});

searchWeather("Goose Creek");
