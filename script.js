
const sampleWeather = {
    city: "Goose Creek",
    current: {
        temperature: 18,
        condition: "sunny",
        humidity: 65,
        wind: 12
    },
    daily: [
        { date: "2026-12-18", condition: "sunny", high: 20, low: 12 },
        { date: "2026-12-19", condition: "cloudy", high: 18, low: 11 },
        { date: "2026-12-20", condition: "rain", high: 16, low: 10 },
        { date: "2026-12-21", condition: "sunny", high: 21, low: 13 },
        { date: "2026-12-22", condition: "cloudy", high: 19, low: 12 },
        { date: "2026-12-23", condition: "sunny", high: 22, low: 14 },
        { date: "2026-12-24", condition: "rain", high: 17, low: 9 }
    ]
};

let temperatureUnit = "C";

function convertTemperature(celsius) {
    if (temperatureUnit === "F") {
        return Math.round((celsius * 9 / 5) + 32);
    }

    return Math.round(celsius);
}

function getWeatherEmoji(condition) {
    if (condition === "sunny") {
        return "☀️";
    } else if (condition === "cloudy") {
        return "☁️";
    } else if (condition === "rain") {
        return "🌧️";
    } else {
        return "🌤️";
    }
}

function renderCurrent(data) {
    document.getElementById("city").textContent = data.city;

    document.getElementById("current-temp").textContent =
        convertTemperature(data.current.temperature) + "°" + temperatureUnit;

    document.getElementById("condition").textContent =
        getWeatherEmoji(data.current.condition) + " " + data.current.condition;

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
                <p class="day">${day.date}</p>
                <p class="icon">${getWeatherEmoji(day.condition)}</p>
                <p class="high">Highest: ${convertTemperature(day.high)}°${temperatureUnit}</p>
                <p class="low">Lowest: ${convertTemperature(day.low)}°${temperatureUnit}</p>
            </div>
        `;
    });
}

function updateWeather() {
    renderCurrent(sampleWeather);
    renderForecast(sampleWeather.daily);
}

document.getElementById("celsius-btn").addEventListener("click", function() {
    temperatureUnit = "C";
    updateWeather();
});

document.getElementById("fahrenheit-btn").addEventListener("click", function() {
    temperatureUnit = "F";
    updateWeather();
});

const searchForm = document.querySelector("form");
const cityInput = searchForm.querySelector("input");

searchForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const cityName = cityInput.value.trim();

    if (cityName === "") {
        alert("Please enter a city name.");
        return;
    }

    alert("You searched for " + cityName + ". Live weather search will be added later.");
    cityInput.value = "";
});

updateWeather();