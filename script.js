
// ==========================================
// 1. API URL BUILDERS
// ==========================================

function buildWeatherURL(days) {
    return `https://api.open-meteo.com/v1/forecast?latitude=7.78&longitude=122.59&hourly=temperature_2m,relative_humidity_2m&forecast_days=${days}&timezone=Asia%2FManila`;
}

function buildAirQualityURL(days) {
    return `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=7.78&longitude=122.59&hourly=pm2_5,pm10&forecast_days=${days}&timezone=Asia%2FManila`;
}


// ==========================================
// 2. HTML ELEMENTS
// ==========================================

const temperatureCanvas = document.getElementById("temperatureChart");
const humidityCanvas = document.getElementById("humidityChart");
const airQualityCanvas = document.getElementById("airQualityChart");

const statusMessage = document.getElementById("status");
const forecastSelect = document.getElementById("forecastDays");


// ==========================================
// 3. CHART VARIABLES
// ==========================================

let temperatureChart = null;
let humidityChart = null;
let airQualityChart = null;

let latestRequestId = 0;
let activeRequestController = null;

const VALID_FORECAST_DAYS = [1, 3, 7];


// ==========================================
// 4. DATA HELPER FUNCTIONS
// ==========================================

function normalizeForecastValue(value) {
    if (value === null || value === undefined) {
        return null;
    }

    const number = Number(value);

    return Number.isFinite(number) ? number : null;
}

function formatForecastTime(time) {
    if (typeof time !== "string") {
        return String(time);
    }

    const [date, hour] = time.split("T");

    if (!date || !hour) {
        return time;
    }

    return `${date.slice(5)} ${hour.slice(0, 5)}`;
}


// ==========================================
// 5. FETCH API DATA
// ==========================================

async function fetchAPI(url, signal) {
    const response = await fetch(url, {
        signal: signal
    });

    if (!response.ok) {
        throw new Error(`API request failed (${response.status}).`);
    }

    const data = await response.json();

    if (data.error) {
        throw new Error(data.reason || "The API returned an error.");
    }

    return data;
}


// ==========================================
// 6. COMMON CHART OPTIONS
// ==========================================

function createChartOptions(yAxisTitle) {
    return {
        responsive: true,
        maintainAspectRatio: false,

        plugins: {
            legend: {
                display: true
            }
        },

        scales: {
            x: {
                title: {
                    display: true,
                    text: "Date and Time (Asia/Manila)"
                },

                ticks: {
                    autoSkip: true,
                    maxTicksLimit: 12
                }
            },

            y: {
                title: {
                    display: true,
                    text: yAxisTitle
                }
            }
        }
    };
}


// ==========================================
// 7. LOAD WEATHER AND AIR QUALITY DATA
// ==========================================

async function loadDashboardData(days) {

    if (!VALID_FORECAST_DAYS.includes(days)) {
        if (statusMessage) {
            statusMessage.textContent =
                "Please select a valid forecast period.";
        }

        return;
    }

    const requestId = ++latestRequestId;

    // Cancel the previous request if still running.
    if (activeRequestController) {
        activeRequestController.abort();
    }

    const controller = new AbortController();
    activeRequestController = controller;

    try {

        if (statusMessage) {
            statusMessage.textContent =
                "Loading weather and air quality data...";
        }

        // Build both API URLs.
        const weatherURL = buildWeatherURL(days);
        const airQualityURL = buildAirQualityURL(days);

        console.log("Weather API URL:", weatherURL);
        console.log("Air Quality API URL:", airQualityURL);

        // Fetch both APIs at the same time.
        const [weatherData, airQualityData] = await Promise.all([
            fetchAPI(weatherURL, controller.signal),
            fetchAPI(airQualityURL, controller.signal)
        ]);

        // Ignore results from an older request.
        if (requestId !== latestRequestId) {
            return;
        }

        console.log("Weather API response:", weatherData);
        console.log("Air Quality API response:", airQualityData);


        // ======================================
        // 8. EXTRACT WEATHER DATA
        // ======================================

        const weatherTimes = weatherData?.hourly?.time;
        const temperatures = weatherData?.hourly?.temperature_2m;
        const humidity = weatherData?.hourly?.relative_humidity_2m;

        // ======================================
        // 9. EXTRACT AIR QUALITY DATA
        // ======================================

        const airQualityTimes = airQualityData?.hourly?.time;
        const pm25 = airQualityData?.hourly?.pm2_5;
        const pm10 = airQualityData?.hourly?.pm10;


        // ======================================
        // 10. VALIDATE API DATA
        // ======================================

        if (
            !Array.isArray(weatherTimes) ||
            !Array.isArray(temperatures) ||
            !Array.isArray(humidity)
        ) {
            throw new Error("Invalid weather data received.");
        }

        if (
            !Array.isArray(airQualityTimes) ||
            !Array.isArray(pm25) ||
            !Array.isArray(pm10)
        ) {
            throw new Error("Invalid air quality data received.");
        }

        const numberOfHours = days * 24;

        // Weather chart labels and values.
        const weatherLabels = weatherTimes
            .slice(0, numberOfHours)
            .map(formatForecastTime);

        const temperatureValues = temperatures
            .slice(0, numberOfHours)
            .map(normalizeForecastValue);

        const humidityValues = humidity
            .slice(0, numberOfHours)
            .map(normalizeForecastValue);

        // Air quality chart labels and values.
        const airQualityLabels = airQualityTimes
            .slice(0, numberOfHours)
            .map(formatForecastTime);

        const pm25Values = pm25
            .slice(0, numberOfHours)
            .map(normalizeForecastValue);

        const pm10Values = pm10
            .slice(0, numberOfHours)
            .map(normalizeForecastValue);


        // Check that all three charts have usable data.
        if (
            weatherLabels.length === 0 ||
            airQualityLabels.length === 0 ||
            !temperatureValues.some(value => value !== null) ||
            !humidityValues.some(value => value !== null) ||
            !pm25Values.some(value => value !== null) ||
            !pm10Values.some(value => value !== null)
        ) {
            throw new Error("The APIs returned no usable forecast data.");
        }

        if (
            !temperatureCanvas ||
            !humidityCanvas ||
            !airQualityCanvas
        ) {
            throw new Error("One or more chart canvases were not found.");
        }

        if (typeof Chart === "undefined") {
            throw new Error("Chart.js is not available.");
        }


        // ======================================
        // 11. DESTROY OLD CHARTS
        // ======================================

        if (temperatureChart) {
            temperatureChart.destroy();
        }

        if (humidityChart) {
            humidityChart.destroy();
        }

        if (airQualityChart) {
            airQualityChart.destroy();
        }


        // ======================================
        // 12. TEMPERATURE CHART
        // ======================================

        temperatureChart = new Chart(temperatureCanvas, {
            type: "line",

            data: {
                labels: weatherLabels,

                datasets: [{
                    label: "Temperature (°C)",
                    data: temperatureValues,
                    borderColor: "#16a34a",
                    backgroundColor: "rgba(22, 163, 74, 0.12)",
                    borderWidth: 3,
                    fill: true,
                    tension: 0.3,
                    pointRadius: 2
                }]
            },

            options: createChartOptions("Temperature (°C)")
        });


        // ======================================
        // 13. HUMIDITY CHART
        // ======================================

        humidityChart = new Chart(humidityCanvas, {
            type: "line",

            data: {
                labels: weatherLabels,

                datasets: [{
                    label: "Relative Humidity (%)",
                    data: humidityValues,
                    borderColor: "#0284c7",
                    backgroundColor: "rgba(2, 132, 199, 0.12)",
                    borderWidth: 3,
                    fill: true,
                    tension: 0.3,
                    pointRadius: 2
                }]
            },

            options: createChartOptions("Relative Humidity (%)")
        });


        // ======================================
        // 14. AIR QUALITY CHART
        // ======================================

        airQualityChart = new Chart(airQualityCanvas, {
            type: "line",

            data: {
                labels: airQualityLabels,

                datasets: [
                    {
                        label: "PM2.5 (µg/m³)",
                        data: pm25Values,
                        borderColor: "#ea580c",
                        backgroundColor: "rgba(234, 88, 12, 0.10)",
                        borderWidth: 3,
                        tension: 0.3,
                        pointRadius: 2
                    },

                    {
                        label: "PM10 (µg/m³)",
                        data: pm10Values,
                        borderColor: "#9333ea",
                        backgroundColor: "rgba(147, 51, 234, 0.10)",
                        borderWidth: 3,
                        tension: 0.3,
                        pointRadius: 2
                    }
                ]
            },

            options: createChartOptions("Particulate Matter (µg/m³)")
        });


        // ======================================
        // 15. SUCCESS MESSAGE
        // ======================================

        if (statusMessage) {
            statusMessage.textContent =
                "Weather and air quality data loaded successfully!";
        }

        console.log("All three charts created successfully.");

    } catch (error) {

        // Ignore errors from older requests.
        if (requestId !== latestRequestId) {
            return;
        }

        console.error("Dashboard loading error:", error);

        if (statusMessage) {
            if (error.name === "AbortError") {
                statusMessage.textContent =
                    "Loading the selected forecast...";
            } else {
                statusMessage.textContent =
                    "Unable to load weather and air quality data. Please try again later.";
            }
        }

    } finally {

        if (activeRequestController === controller) {
            activeRequestController = null;
        }
    }
}


// ==========================================
// 16. FORECAST SELECTOR
// ==========================================

if (forecastSelect) {

    const initialDays = Number(forecastSelect.value);

    loadDashboardData(initialDays);

    forecastSelect.addEventListener("change", function () {

        const selectedDays = Number(forecastSelect.value);

        loadDashboardData(selectedDays);
    });

}
