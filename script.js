
let temperatureUnit = "C";
let weatherData = null;
let currentLocation = null;
let favoriteCities = [];
let currentRequest = 0;

const FAVORITES_KEY = "weathernow_favorites";
const LAST_CITY_KEY = "weathernow_last_city";
const UNIT_KEY = "weathernow_temperature_unit";

function loadSavedData() {
    try {
        const savedUnit = localStorage.getItem(UNIT_KEY);
        temperatureUnit = savedUnit === "F" ? "F" : "C";
    } catch {
        temperatureUnit = "C";
    }

    try {
        const savedFavorites = JSON.parse(
            localStorage.getItem(FAVORITES_KEY) || "[]"
        );

        if (Array.isArray(savedFavorites)) {
            favoriteCities = savedFavorites.filter(function(city) {
                return city &&
                    typeof city.name === "string" &&
                    Number.isFinite(Number(city.latitude)) &&
                    Number.isFinite(Number(city.longitude));
            });
        }
    } catch {
        favoriteCities = [];
    }
}

function saveFavorites() {
    try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoriteCities));
    } catch {
        showFavoritesMessage("Unable to save favorites in this browser.");
    }
}

function saveLastCity(city) {
    try {
        localStorage.setItem(LAST_CITY_KEY, JSON.stringify(city));
    } catch {
        showFavoritesMessage("Unable to remember your last city.");
    }
}

function saveTemperatureUnit() {
    try {
        localStorage.setItem(UNIT_KEY, temperatureUnit);
    } catch {
        showFavoritesMessage("Unable to save your temperature setting.");
    }
}

function loadLastCity() {
    try {
        const savedCity = JSON.parse(localStorage.getItem(LAST_CITY_KEY));

        if (
            savedCity &&
            typeof savedCity.name === "string" &&
            Number.isFinite(Number(savedCity.latitude)) &&
            Number.isFinite(Number(savedCity.longitude))
        ) {
            return savedCity;
        }
    } catch {
        return null;
    }

    return null;
}

async function getCoordinates(city) {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");

    url.search = new URLSearchParams({
        name: city,
        count: "1",
        language: "en",
        format: "json"
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to search for this city. Please try again.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        return null;
    }

    const location = data.results[0];

    const locationParts = [
        location.name,
        location.admin1,
        location.country
    ].filter(Boolean);

    return {
        name: locationParts.filter(function(part, index) {
            return locationParts.indexOf(part) === index;
        }).join(", "),
        latitude: location.latitude,
        longitude: location.longitude
    };
}

async function getWeather(lat, lon) {
    const url = new URL("https://api.open-meteo.com/v1/forecast");

    url.search = new URLSearchParams({
        latitude: lat,
        longitude: lon,
        current: "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m",
        daily: "weather_code,temperature_2m_max,temperature_2m_min",
        temperature_unit: "celsius",
        wind_speed_unit: "kmh",
        timezone: "auto",
        forecast_days: "7"
    });

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to load weather information. Please try again.");
    }

    const data = await response.json();

    if (!data.current || !data.daily || !data.daily.time) {
        throw new Error("Weather information is currently unavailable.");
    }

    return data;
}

function getWeatherCondition(code) {
    const conditions = {
        0: "Clear sky",
        1: "Mainly clear",
        2: "Partly cloudy",
        3: "Overcast",
        45: "Fog",
        48: "Rime fog",
        51: "Light drizzle",
        53: "Moderate drizzle",
        55: "Dense drizzle",
        56: "Freezing drizzle",
        57: "Dense freezing drizzle",
        61: "Slight rain",
        63: "Moderate rain",
        65: "Heavy rain",
        66: "Light freezing rain",
        67: "Heavy freezing rain",
        71: "Slight snow",
        73: "Moderate snow",
        75: "Heavy snow",
        77: "Snow grains",
        80: "Slight rain showers",
        81: "Moderate rain showers",
        82: "Heavy rain showers",
        85: "Slight snow showers",
        86: "Heavy snow showers",
        95: "Thunderstorm",
        96: "Thunderstorm with hail",
        99: "Thunderstorm with heavy hail"
    };

    return conditions[code] || "Unknown conditions";
}

function getWeatherEmoji(code) {
    if (code === 0) return "☀️";
    if (code === 1) return "🌤️";
    if (code === 2) return "⛅";
    if (code === 3) return "☁️";
    if (code === 45 || code === 48) return "🌫️";
    if (code >= 51 && code <= 67) return "🌧️";
    if (code >= 71 && code <= 77) return "❄️";
    if (code >= 80 && code <= 82) return "🌦️";
    if (code === 85 || code === 86) return "🌨️";
    if (code >= 95) return "⛈️";

    return "🌡️";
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
        weekday: "short"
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
        Math.round(data.current.wind) + " km/h";

    updateSaveButton();
}

function renderForecast(days) {
    const forecastContainer = document.getElementById("forecast-container");

    forecastContainer.innerHTML = "";

    days.forEach(function(day) {
        const forecastCard = document.createElement("div");
        forecastCard.className = "forecast-card";

        forecastCard.innerHTML = `
            <p class="day">${formatDate(day.date)}</p>
            <p class="icon">${getWeatherEmoji(day.code)}</p>
            <p>${getWeatherCondition(day.code)}</p>
            <p class="high">Highest: ${convertTemperature(day.high)}°${temperatureUnit}</p>
            <p class="low">Lowest: ${convertTemperature(day.low)}°${temperatureUnit}</p>
        `;

        forecastContainer.appendChild(forecastCard);
    });
}

function updateWeather() {
    if (!weatherData) return;

    renderCurrent(weatherData);
    renderForecast(weatherData.daily);
    updateTemperatureButtons();
}

function updateTemperatureButtons() {
    const celsiusButton = document.getElementById("celsius-btn");
    const fahrenheitButton = document.getElementById("fahrenheit-btn");

    celsiusButton.setAttribute("aria-pressed", String(temperatureUnit === "C"));
    fahrenheitButton.setAttribute("aria-pressed", String(temperatureUnit === "F"));

    celsiusButton.classList.toggle("active", temperatureUnit === "C");
    fahrenheitButton.classList.toggle("active", temperatureUnit === "F");
}

function showFavoritesMessage(message) {
    const messageElement = document.getElementById("favorites-message");

    messageElement.textContent = message;

    clearTimeout(showFavoritesMessage.timeoutId);

    showFavoritesMessage.timeoutId = setTimeout(function() {
        messageElement.textContent = "";
    }, 3000);
}

function isFavorite(city) {
    return favoriteCities.some(function(favorite) {
        const sameName = favorite.name.trim().toLowerCase() ===
            city.name.trim().toLowerCase();

        const sameCoordinates =
            Math.abs(Number(favorite.latitude) - Number(city.latitude)) < 0.001 &&
            Math.abs(Number(favorite.longitude) - Number(city.longitude)) < 0.001;

        return sameName || sameCoordinates;
    });
}

function updateSaveButton() {
    const saveButton = document.getElementById("save-city-btn");

    if (!currentLocation) {
        saveButton.disabled = true;
        saveButton.textContent = "☆ Save city";
        saveButton.setAttribute("aria-pressed", "false");
        return;
    }

    const saved = isFavorite(currentLocation);

    saveButton.disabled = false;
    saveButton.textContent = saved ? "★ Saved" : "☆ Save city";
    saveButton.setAttribute("aria-pressed", String(saved));
}

function renderFavorites() {
    const container = document.getElementById("favorites-container");

    container.replaceChildren();

    if (favoriteCities.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.id = "favorites-empty";
        emptyMessage.textContent = "No favorite cities saved yet.";
        container.appendChild(emptyMessage);
    }

    favoriteCities.forEach(function(city, index) {
        const chip = document.createElement("div");
        chip.className = "favorite-chip";

        const cityButton = document.createElement("button");
        cityButton.type = "button";
        cityButton.className = "favorite-city";
        cityButton.textContent = city.name;
        cityButton.setAttribute("aria-label", "Load weather for " + city.name);

        cityButton.addEventListener("click", function() {
            loadFavoriteCity(city);
        });

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-favorite";
        removeButton.textContent = "×";
        removeButton.setAttribute("aria-label", "Remove " + city.name + " from favorites");

        removeButton.addEventListener("click", function() {
            removeFavorite(index);
        });

        chip.appendChild(cityButton);
        chip.appendChild(removeButton);
        container.appendChild(chip);
    });

    updateSaveButton();
}

function addFavorite() {
    if (!currentLocation) return;

    if (isFavorite(currentLocation)) {
        showFavoritesMessage("This city is already in your favorites.");
        return;
    }

    favoriteCities.push({
        name: currentLocation.name,
        latitude: Number(currentLocation.latitude),
        longitude: Number(currentLocation.longitude)
    });

    saveFavorites();
    renderFavorites();
    showFavoritesMessage(currentLocation.name + " added to favorites.");
}

function removeFavorite(index) {
    const removedCity = favoriteCities[index];

    if (!removedCity) return;

    favoriteCities.splice(index, 1);

    saveFavorites();
    renderFavorites();
    showFavoritesMessage(removedCity.name + " removed from favorites.");
}

async function loadFavoriteCity(city) {
    await loadWeatherByCoordinates(city);
}

async function loadWeatherByCoordinates(location) {
    const requestId = ++currentRequest;
    const loading = document.getElementById("loading");
    const errorMessage = document.getElementById("error-message");
    const searchButton = document.getElementById("search-btn");
    const saveButton = document.getElementById("save-city-btn");

    loading.hidden = false;
    errorMessage.hidden = true;
    searchButton.disabled = true;
    saveButton.disabled = true;

    try {
        const result = await getWeather(location.latitude, location.longitude);

        if (requestId !== currentRequest) return;

        currentLocation = {
            name: location.name,
            latitude: Number(location.latitude),
            longitude: Number(location.longitude)
        };

        weatherData = {
            city: currentLocation.name,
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

        saveLastCity(currentLocation);
        updateWeather();
        renderFavorites();

    } catch (error) {
        if (requestId === currentRequest) {
            errorMessage.textContent =
                "Unable to load weather. Please check your internet connection and try again.";
            errorMessage.hidden = false;
        }

    } finally {
        if (requestId === currentRequest) {
            loading.hidden = true;
            searchButton.disabled = false;
            saveButton.disabled = !currentLocation;
        }
    }
}

async function searchWeather(cityName) {
    const loading = document.getElementById("loading");
    const errorMessage = document.getElementById("error-message");
    const searchButton = document.getElementById("search-btn");
    const saveButton = document.getElementById("save-city-btn");

    const requestId = ++currentRequest;

    loading.hidden = false;
    errorMessage.hidden = true;
    searchButton.disabled = true;
    searchButton.textContent = "Searching...";
    saveButton.disabled = true;

    try {
        const location = await getCoordinates(cityName);

        if (requestId !== currentRequest) return;

        if (!location) {
            errorMessage.textContent = "City not found. Please enter a valid city name.";
            errorMessage.hidden = false;
            return;
        }

        const result = await getWeather(
            location.latitude,
            location.longitude
        );

        if (requestId !== currentRequest) return;

        currentLocation = location;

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

        saveLastCity(currentLocation);
        updateWeather();
        renderFavorites();

        document.getElementById("city-input").value = "";

    } catch (error) {
        if (requestId === currentRequest) {
            console.error(error);
            errorMessage.textContent =
                error.message || "Unable to load weather. Please try again.";
            errorMessage.hidden = false;
        }

    } finally {
        if (requestId === currentRequest) {
            loading.hidden = true;
            searchButton.disabled = false;
            searchButton.textContent = "Search";
            saveButton.disabled = !currentLocation;
        }
    }
}

document.getElementById("search-form").addEventListener("submit", function(event) {
    event.preventDefault();

    const cityName = document.getElementById("city-input").value.trim();

    if (cityName === "") return;

    searchWeather(cityName);
});

document.getElementById("save-city-btn").addEventListener("click", addFavorite);

document.getElementById("celsius-btn").addEventListener("click", function() {
    temperatureUnit = "C";
    saveTemperatureUnit();
    updateWeather();
});

document.getElementById("fahrenheit-btn").addEventListener("click", function() {
    temperatureUnit = "F";
    saveTemperatureUnit();
    updateWeather();
});

async function initializeApp() {
    loadSavedData();
    renderFavorites();
    updateTemperatureButtons();

    const lastCity = loadLastCity();

    if (lastCity) {
        await loadWeatherByCoordinates(lastCity);
    } else {
        await searchWeather("Goose Creek");
    }
}

initializeApp();