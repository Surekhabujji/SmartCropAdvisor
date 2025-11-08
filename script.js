// 🌾 Smart Crop Advisor - Hybrid Version (Code-only Fix)
// Developed by Surekha 🌿

const OPENWEATHER_KEY = "c525ea31442e4c56cf872e656b4c4892";

// When page loads
window.addEventListener("load", getLocation);

function getLocation() {
  const resultDiv = document.getElementById("weather-result");

  if (navigator.geolocation) {
    resultDiv.innerHTML = "<p>📡 Detecting location...</p>";
    navigator.geolocation.getCurrentPosition(successCallback, geoError, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    });
  } else {
    askForVillage();
  }
}

// ✅ Success: got coordinates
async function successCallback(position) {
  const lat = position.coords.latitude.toFixed(5);
  const lon = position.coords.longitude.toFixed(5);
  const acc = position.coords.accuracy;

  const resultDiv = document.getElementById("weather-result");

  // If accuracy is poor (>2000 meters), ask for village instead
  if (acc > 2000) {
    resultDiv.innerHTML = `
      <p>⚠️ GPS accuracy is low (±${acc}m).</p>
      <p>Please enter your village/town name for better results:</p>
      <input type="text" id="villageInput" placeholder=" ">
      <button onclick="useVillage()">Get Weather</button>
    `;
  } else {
    const locationName = await getExactPlace(lat, lon);
    await getWeather(lat, lon, locationName);
  }
}

// ⚠️ Geolocation failed
function geoError() {
  askForVillage();
}

// 🌾 Ask user for village manually
function askForVillage() {
  const resultDiv = document.getElementById("weather-result");
  resultDiv.innerHTML = `
    <p>⚠️ Location not available. Please enter your village/town name:</p>
    <input type="text" id="villageInput" placeholder="e.g., Angallu">
    <button onclick="useVillage()">Get Weather</button>
  `;
}

// 📍 Use village name directly
async function useVillage() {
  const village = document.getElementById("villageInput").value.trim();
  const resultDiv = document.getElementById("weather-result");

  if (!village) {
    alert("Please enter a village name!");
    return;
  }

  resultDiv.innerHTML = "<p>⏳ Fetching location for " + village + "...</p>";

  try {
    const res = await fetch(
      `https://api.openweathermap.org/geo/1.0/direct?q=${village},IN&limit=1&appid=${OPENWEATHER_KEY}`
    );
    const data = await res.json();

    if (!data || data.length === 0) {
      resultDiv.innerHTML = `<p>❌ Couldn't find location "${village}". Try again.</p>`;
      return;
    }

    const { lat, lon, name, state } = data[0];
    await getWeather(lat, lon, `${name}, ${state || ""}`);
  } catch (err) {
    resultDiv.innerHTML = "<p>❌ Error finding village location.</p>";
  }
}

// 🌦️ Fetch weather details
async function getWeather(lat, lon, locationName) {
  const resultDiv = document.getElementById("weather-result");
  try {
    const res = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_KEY}&units=metric`
    );
    const data = await res.json();

    if (data.cod !== 200) {
      resultDiv.innerHTML = `<p>❌ Weather error: ${data.message}</p>`;
      return;
    }

    const temp = data.main.temp;
    const humidity = data.main.humidity;
    const condition = data.weather[0].description;
    const icon = data.weather[0].icon;
    const suggestion = suggestCrop(temp, humidity);

    resultDiv.innerHTML = `
      <h3>📍 ${locationName}</h3>
      <img src="https://openweathermap.org/img/wn/${icon}@2x.png" class="weather-icon">
      <p><strong>🌡️ Temp:</strong> ${temp.toFixed(1)}°C</p>
      <p><strong>💧 Humidity:</strong> ${humidity}%</p>
      <p><strong>🌤️ Condition:</strong> ${condition}</p>
      <hr>
      <h4>${suggestion}</h4>
    `;
  } catch (err) {
    resultDiv.innerHTML = "<p>❌ Failed to fetch weather.</p>";
  }
}

// 🌍 Get place name automatically (for GPS)
async function getExactPlace(lat, lon) {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
    );
    const data = await res.json();
    return (
      data.locality ||
      data.city ||
      data.principalSubdivision ||
      "Unknown Location"
    );
  } catch {
    return "Unknown Location";
  }
}

// 🌾 Crop recommendation logic
function suggestCrop(temp, hum) {
  if (temp > 30 && hum < 50) return "🌾 Millets, Maize, or Cotton (Hot & Dry)";
  if (temp >= 25 && hum > 60) return "🌾 Rice, Sugarcane, or Paddy (Warm & Humid)";
  if (temp < 20) return "🌾 Wheat, Barley, or Mustard (Cool Climate)";
  return "🌾 Vegetables or Pulses (Moderate Climate)";
}
