# Ipil Air & Weather Dashboard

## Project Overview

The Ipil Air & Weather Dashboard is a web application that displays weather and air quality forecast information for Ipil, Zamboanga Sibugay.

It uses two public APIs to collect data and presents the information through three interactive charts.

## Research Question

**How do weather conditions and air quality change in Ipil, Zamboanga Sibugay?**

## APIs Used

### 1. Open-Meteo Weather Forecast API

**Purpose:** Provides hourly temperature and relative humidity forecast data.

**Variables:**
- `temperature_2m`
- `relative_humidity_2m`

**Example Request URL:**

https://api.open-meteo.com/v1/forecast?latitude=7.78&longitude=122.59&hourly=temperature_2m,relative_humidity_2m&forecast_days=1&timezone=Asia%2FManila

### 2. Open-Meteo Air Quality API

**Purpose:** Provides hourly PM2.5 and PM10 forecast data.

**Variables:**
- `pm2_5`
- `pm10`

**Example Request URL:**

https://air-quality-api.open-meteo.com/v1/air-quality?latitude=7.78&longitude=122.59&hourly=pm2_5,pm10&forecast_days=1&timezone=Asia%2FManila

## Charts

1. **Temperature Forecast** – Displays hourly temperature in degrees Celsius (°C).
2. **Relative Humidity Forecast** – Displays hourly relative humidity in percentage (%).
3. **Air Quality Forecast** – Compares PM2.5 and PM10 concentrations in µg/m³.

## Technologies Used

- HTML
- CSS
- JavaScript
- Chart.js
- Open-Meteo Weather Forecast API
- Open-Meteo Air Quality API

## Live Website



