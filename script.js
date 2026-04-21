// 1. Setup variables
// IMPORTANT: To get real live data, sign up at openweathermap.org and paste your API key below.
const apiKey = "d77a22308c1ad669f7795a707e48f94a"; 

const btn = document.getElementById("search-btn");
const input = document.getElementById("city-input");
const suggestionsBox = document.getElementById("suggestions-box");

const weatherInfo = document.getElementById("weather-info");
const loading = document.getElementById("loading");
const errorMessage = document.getElementById("error-message");
const errorText = document.getElementById("error-text");

// -------------------------------------------------------------------
// THEME TOGGLE LOGIC (Light / Dark Mode Bonus)
// -------------------------------------------------------------------
const themeToggle = document.getElementById('theme-toggle');
const htmlEl = document.documentElement;

// Function to initialize the theme from LocalStorage or System Preferences
function initTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
        htmlEl.setAttribute('data-theme', savedTheme);
    } else {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        htmlEl.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    }
}

// Toggle theme on button click
themeToggle.addEventListener('click', () => {
    const currentTheme = htmlEl.getAttribute('data-theme') || 'light';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    htmlEl.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
});

// Run theme init immediately
initTheme();

// -------------------------------------------------------------------
// WEATHER FETCHING LOGIC ("The Brain")
// -------------------------------------------------------------------

async function checkWeather() {
  const city = input.value.trim();
  
  if (!city) {
      showError("Please enter a city name.");
      return;
  }

  // 1. Reset UI State (Hide previous data/errors, show loading spinner)
  weatherInfo.classList.add('hidden');
  errorMessage.classList.add('hidden');
  loading.classList.remove('hidden');

  // The URL address where the weather data lives
  const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${apiKey}`;

  try {
    // Handling the case where the user hasn't added their API Key yet
    if (apiKey === "PASTE_YOUR_API_KEY_HERE" || !apiKey) {
        throw new Error("MISSING_API_KEY");
    }

    // AWAIT: Stop and wait for the server to answer
    const response = await fetch(url);
    const data = await response.json(); // AWAIT: Convert data to JSON
    
    loading.classList.add('hidden');

    // Error Handling based on API Response
    if (!response.ok) {
        if (data.cod == "404") {
            throw new Error(`City "${city}" not found. Check your spelling.`);
        } else if (data.cod == 401) {
            throw new Error("Invalid API Key. Please verify your OpenWeatherMap key.");
        } else {
            throw new Error(data.message || "Something went wrong fetching data.");
        }
    }

    // 3. Update the HTML elements with live real data
    updateUI(data);

  } catch (error) {
    loading.classList.add('hidden');
    
    if (error.message === "MISSING_API_KEY") {
        // Suppress the error message as requested (remove note in demo mode)
        errorMessage.classList.add('hidden');
        showMockData(city); 
    } else {
        showError(error.message);
    }
  }
}

// Helper to update DOM
function updateUI(data) {
  document.getElementById("city").innerText = data.name;
  
  // Math.round removes decimals
  document.getElementById("temp").innerHTML = `${Math.round(data.main.temp)}°<span>C</span>`;
  document.getElementById("desc").innerText = data.weather[0].description;
  document.getElementById("humidity").innerText = `${data.main.humidity}%`;
  
  // Convert m/s to km/h if needed, but OpenWeatherMap returns m/s for metric speed.
  // Using simple rounding. If it is m/s, let's just display it.
  // Or we can convert: data.wind.speed * 3.6 for km/h
  const speedKmH = Math.round(data.wind.speed * 3.6);
  document.getElementById("wind").innerText = `${speedKmH} km/h`;

  // Fetch High Quality Weather Icon
  const iconCode = data.weather[0].icon;
  document.getElementById("weather-icon").src = `https://openweathermap.org/img/wn/${iconCode}@4x.png`;
  document.getElementById("weather-icon").alt = data.weather[0].description;

  // Show container with subtle fade in animation
  triggerFadeIn();
}

// Show error messages gracefully
function showError(msg) {
    errorText.innerText = msg;
    errorMessage.classList.remove('hidden');
}

// Function to provide a beautiful Mock response if API key is missing
function showMockData(city) {
    document.getElementById("city").innerText = city.charAt(0).toUpperCase() + city.slice(1).toLowerCase();
    
    // Pick a random temp to simulate functionality
    const randomTemp = Math.floor(Math.random() * 15) + 15; 
    document.getElementById("temp").innerHTML = `${randomTemp}°<span>C</span>`;
    
    document.getElementById("desc").innerText = "Sunny";
    document.getElementById("humidity").innerText = "65%";
    document.getElementById("wind").innerText = "12 km/h";
    
    // Default sunny/partly cloudy icon
    document.getElementById("weather-icon").src = "https://openweathermap.org/img/wn/02d@4x.png";
    document.getElementById("weather-icon").alt = "Cloudy Demo";

    triggerFadeIn();
}

// Triggers CSS Fade-In Re-flow
function triggerFadeIn() {
    weatherInfo.classList.remove('hidden');
    weatherInfo.classList.remove('fade-in');
    void weatherInfo.offsetWidth; // Trigger reflow for animation restart
    weatherInfo.classList.add('fade-in');
}

// 4. Input Triggers
btn.addEventListener("click", checkWeather);

// Allow users to press "Enter" on their keyboard to search
input.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        checkWeather();
        suggestionsBox.classList.add('hidden');
    }
});

// -------------------------------------------------------------------
// AUTOCOMPLETE SUGGESTIONS LOGIC
// -------------------------------------------------------------------
let debounceTimer;

input.addEventListener("input", (e) => {
    const query = e.target.value.trim();
    clearTimeout(debounceTimer);
    
    if (query.length < 2) {
        suggestionsBox.classList.add('hidden');
        suggestionsBox.innerHTML = "";
        return;
    }

    debounceTimer = setTimeout(() => {
        fetchSuggestions(query);
    }, 300);
});

async function fetchSuggestions(query) {
    try {
        const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
        const res = await fetch(url);
        const data = await res.json();
        
        suggestionsBox.innerHTML = "";
        
        if (data.results && data.results.length > 0) {
            data.results.forEach(cityData => {
                const li = document.createElement("li");
                
                const locationText = cityData.admin1 
                    ? `${cityData.name}, ${cityData.admin1}, ${cityData.country}` 
                    : `${cityData.name}, ${cityData.country}`;
                    
                li.innerText = locationText;
                
                li.addEventListener("click", () => {
                    input.value = cityData.name;
                    suggestionsBox.classList.add('hidden');
                    checkWeather(); // Auto trigger search
                });
                
                suggestionsBox.appendChild(li);
            });
            suggestionsBox.classList.remove('hidden');
        } else {
            suggestionsBox.classList.add('hidden');
        }
    } catch (e) {
        console.error("Failed to fetch suggestions:", e);
    }
}

// Hide suggestions when clicking outside
document.addEventListener('click', (e) => {
    if (!input.contains(e.target) && !suggestionsBox.contains(e.target)) {
        suggestionsBox.classList.add('hidden');
    }
});
