import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import axios from 'axios';
// <-- CRITICAL CHANGE 1: Import useNavigate from react-router-dom
import { useNavigate } from 'react-router-dom'; 
// import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'; // ❌ REMOVED: Recharts imports
import {
    Search,
    CloudSun,
    MapPin,
    Wind,
    Droplet,
    Sunrise,
    Sunset,
    Thermometer,
    Cloud,
    CheckCircle,
    AlertTriangle,
    Loader,
    XCircle,
    BarChart2,
    Eye,
    Zap,
    FileText,
    User,
    Waves,
    AirVent, 
    MessageSquare, 
    // BarChart2, // ❌ REMOVED: BarChart2 import for chart icon
} from 'lucide-react';
import 'leaflet/dist/leaflet.css';

// ----------------------------------------------------
// ✅ Leaflet icon fix and Global Constants
// ----------------------------------------------------
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const DEFAULT_CENTER = [22.0, 79.0];
const DEFAULT_ZOOM = 5;
const OWM_KEY = import.meta.env.VITE_OWM_API_KEY;

// 🎯 UPDATED: Mangalore added and set as default city
const PRESET_LOCATIONS = [
    { id: 'delhi', name: 'New Delhi', lat: 28.6139, lon: 77.209 },
    { id: 'mumbai', name: 'Mumbai', lat: 19.076, lon: 72.8777 },
    { id: 'bangalore', name: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
    { id: 'mangalore', name: 'Mangalore', lat: 12.87, lon: 74.85 }, // 👈 NEW DEFAULT
    { id: 'kolkata', name: 'Kolkata', lat: 22.5726, lon: 88.3639 },
];
// ----------------------------------------------------


// ----------------------------------------------------
// ☁️ Utility Functions for Weather Data
// ----------------------------------------------------
function formatWeatherData(data) {
    if (!data) return null;
    const { name, main, weather, wind, sys, visibility } = data;
    return {
        place: name || 'Unknown',
        country: sys?.country || '',
        temp: main?.temp ?? null,
        feels_like: main?.feels_like ?? null,
        humidity: main?.humidity ?? null,
        pressure: main?.pressure ?? null,
        wind_speed: wind?.speed ?? null,
        wind_deg: wind?.deg ?? 0,
        visibility: visibility ?? null,
        description: weather?.[0]?.description || '',
        icon: weather?.[0]?.icon || null,
        sunrise: sys?.sunrise ? new Date(sys.sunrise * 1000) : null,
        sunset: sys?.sunset ? new Date(sys.sunset * 1000) : null,
    };
}

// 🆕 NEW: Function to format Air Quality Data
function formatAirQualityData(data) {
    if (!data || !data.list || data.list.length === 0) return null;
    const { main, components } = data.list[0];

    // AQI based on the OpenWeatherMap standard (1=Good, 5=Very Poor)
    const aqi = main.aqi; 

    const aqiDescriptions = {
        1: "Good",
        2: "Fair",
        3: "Moderate",
        4: "Poor",
        5: "Very Poor"
    };

    return {
        aqi: aqi,
        aqi_description: aqiDescriptions[aqi] || 'Unknown',
        components: {
            co: components.co,
            no: components.no,
            no2: components.no2,
            o3: components.o3,
            so2: components.so2,
            pm2_5: components.pm2_5,
            pm10: components.pm10,
            nh3: components.nh3,
        }
    };
}


async function fetchWeatherByLatLon(lat, lon) {
    if (!OWM_KEY) throw new Error('VITE_OWM_API_KEY not set.');
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${OWM_KEY}&units=metric`;
    const res = await axios.get(url);
    return res.data;
}

// 🆕 NEW: Function to fetch Air Quality Data
async function fetchAirQualityByLatLon(lat, lon) {
    if (!OWM_KEY) throw new Error('VITE_OWM_API_KEY not set.');
    // Using the specific Air Pollution endpoint
    const url = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${OWM_KEY}`;
    const res = await axios.get(url);
    return res.data;
}


async function fetchWeatherByCity(city) {
    if (!OWM_KEY) throw new Error('VITE_OWM_API_KEY not set.');
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${OWM_KEY}&units=metric`;
    const res = await axios.get(url);
    return res.data;
}

// ----------------------------------------------------
// 📍 Map Component Helper (Same as before)
// ----------------------------------------------------
function MapClickHandler({ onMapClick }) {
    useMapEvents({ click: (e) => onMapClick(e.latlng) });
    return null;
}

// ----------------------------------------------------
// 📦 Skeleton Loader Component (Same as before)
// ----------------------------------------------------
const SkeletonCard = () => (
    <div className="bg-gray-200 p-4 rounded-xl shadow-inner animate-pulse">
        <div className="h-4 bg-gray-300 rounded w-1/2 mb-2"></div>
        <div className="h-6 bg-gray-400 rounded w-3/4"></div>
    </div>
);

const WeatherDetailsSkeleton = () => (
    <div className="bg-white p-6 rounded-xl shadow-2xl border border-gray-100 animate-pulse">
        <div className="flex justify-between items-center gap-6 mb-6">
            <div className="space-y-2">
                <div className="h-8 bg-gray-300 rounded w-48"></div>
                <div className="h-4 bg-gray-200 rounded w-32"></div>
            </div>
            <div className="flex items-center gap-4">
                <div className="w-24 h-24 bg-gray-300 rounded-full"></div>
                <div className="space-y-2">
                    <div className="h-12 bg-gray-400 rounded w-28"></div>
                    <div className="h-4 bg-gray-200 rounded w-20"></div>
                </div>
            </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(9)].map((_, i) => (
                <SkeletonCard key={i} />
            ))}
        </div>
    </div>
);

// ----------------------------------------------------
// 🌤️ Core Component: WeatherDetails
// ----------------------------------------------------

// 📦 Metric Card - UPDATED STYLES FOR TRANSPARENCY
function Card({ title, value, icon, colorClass = 'text-blue-600', iconBgClass = 'bg-blue-100' }) {
    return (
        <div className="bg-white/70 backdrop-blur-sm rounded-xl p-5 flex flex-col items-start shadow-lg hover:shadow-xl transition duration-300
                        border border-gray-200 relative overflow-hidden">
            
            <div className={`p-2 rounded-full mb-2 ${iconBgClass}`}>
                <div className={`w-6 h-6 ${colorClass}`}>{icon}</div>
            </div>

            {/* Title has transparent background naturally with parent container being transparent */}
            <p className="text-gray-600 text-xs uppercase font-semibold tracking-widest mb-1">{title}</p>
            
            <p className="font-extrabold text-2xl text-gray-800 leading-snug">{value}</p>
        </div>
    );
}

// 🧭 Wind Arrow (Same as before)
function WindArrow({ deg }) {
    return <Wind className="w-6 h-6" style={{ transform: `rotate(${deg}deg)` }} />;
}

// 🆕 NEW: Utility for getting AQI color and class
const getAqiColor = (aqi) => {
    switch (aqi) {
        case 1: return { text: 'text-green-600', bg: 'bg-green-100' }; // Good
        case 2: return { text: 'text-yellow-600', bg: 'bg-yellow-100' }; // Fair
        case 3: return { text: 'text-orange-600', bg: 'bg-orange-100' }; // Moderate
        case 4: return { text: 'text-red-600', bg: 'bg-red-100' }; // Poor
        case 5: return { text: 'text-purple-600', bg: 'bg-purple-100' }; // Very Poor
        default: return { text: 'text-gray-600', bg: 'bg-gray-100' };
    }
}

// 🆕 NEW: Summary Component
function WeatherSummary({ loc }) {
    const { weather, airQuality } = loc;
    
    if (!weather && !airQuality) return null;

    // --- Weather Summary ---
    const tempStatus = weather.temp > 30 ? 'high temperature' : weather.temp < 15 ? 'low temperature' : 'comfortable temperature';
    const windStatus = weather.wind_speed > 10 ? 'strong winds' : 'light to moderate winds';
    const visibilityStatus = (weather.visibility / 1000) < 5 ? 'poor visibility' : 'good visibility';

    // --- AQI Summary ---
    const aqi = airQuality?.aqi;
    const aqiDesc = airQuality?.aqi_description;
    const pm25 = airQuality?.components.pm2_5;
    let aqiSummary = 'Air quality data is unavailable.';
    
    if (aqi && aqiDesc) {
        aqiSummary = `The Air Quality Index (AQI) is **${aqi} (${aqiDesc})**. The primary concern is ${pm25 > 25 ? 'Particulate Matter (PM2.5)' : 'current pollutant levels are acceptable'}.`;
    }

    // --- Combined Summary ---
    let combinedSummary = `The current conditions in **${loc.name}** show **${weather.description}** with a ${tempStatus} of **${Math.round(weather.temp)}°C**. We are experiencing ${windStatus}. ${aqiSummary}`;


    return (
        <div className="mt-6 pt-6 border-t border-gray-200 bg-blue-50/80 backdrop-blur-sm p-6 rounded-xl shadow-inner border-2 border-blue-300">
            <h3 className="font-extrabold text-2xl text-blue-800 mb-4 flex items-center gap-2">
                <MessageSquare className="w-6 h-6" /> Comprehensive Summary
            </h3>
            <p className='text-gray-700 leading-relaxed text-lg'>
                {combinedSummary.split('\n').map((line, index) => (
                    <span key={index} className='block py-1' dangerouslySetInnerHTML={{__html: line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}}></span>
                ))}
            </p>
        </div>
    );
}


function WeatherDetails({ loc }) {
    if (loc.loading) {
        return <WeatherDetailsSkeleton />;
    }
    if (!loc.weather) {
        return (
            <div className="p-6 bg-yellow-50 border border-yellow-200 text-yellow-700 rounded-xl flex items-center gap-3">
                <AlertTriangle className="w-6 h-6" />
                <p>Weather data for **{loc.name}** is not available.</p>
            </div>
        );
    }

    const { weather, airQuality } = loc;
    const aqiColors = getAqiColor(airQuality?.aqi);

    return (
        <div className="bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-2xl border border-gray-100"> 
            
            {/* Header with Title and Current Temp */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-6 pb-6 border-b border-gray-200">
                <div>
                    <h2 className="text-4xl font-extrabold text-gray-900 flex items-center gap-2">
                        <MapPin className="text-blue-600 w-7 h-7" /> {loc.name}
                    </h2>
                    <p className="capitalize text-xl font-medium text-gray-600 mt-2">{weather.description}</p>
                </div>
                <div className="flex items-center gap-6">
                    {weather.icon && (
                        <img
                            src={`https://openweathermap.org/img/wn/${weather.icon}@4x.png`}
                            alt={weather.description}
                            className="w-28 h-28 flex-shrink-0" 
                        />
                    )}
                    <div>
                        <p className="text-7xl font-black text-blue-600 leading-none">
                            {Math.round(weather.temp)}°C
                        </p>
                        <p className="text-gray-600 text-base mt-2">
                            Feels like {Math.round(weather.feels_like)}°C
                        </p>
                    </div>
                </div>
            </div>

            {/* Metric Cards Grid - NOW WITH AQI */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                <Card
                    title="Temperature"
                    value={`${Math.round(weather.temp)}°C`}
                    icon={<Thermometer />}
                    colorClass="text-red-600"
                    iconBgClass="bg-red-100"
                />
                <Card
                    title="Humidity"
                    value={`${weather.humidity}%`}
                    icon={<Droplet />}
                    colorClass="text-cyan-600"
                    iconBgClass="bg-cyan-100"
                />
                <Card
                    title="Wind Speed"
                    value={`${weather.wind_speed.toFixed(1)} m/s`}
                    icon={<WindArrow deg={weather.wind_deg} />}
                    colorClass="text-green-600"
                    iconBgClass="bg-green-100"
                />
                <Card
                    title="Pressure"
                    value={`${weather.pressure} hPa`}
                    icon={<Waves />} 
                    colorClass="text-orange-600"
                    iconBgClass="bg-orange-100"
                />
                <Card
                    title="Visibility"
                    value={`${(weather.visibility / 1000).toFixed(1)} km`}
                    icon={<Eye />}
                    colorClass="text-purple-600"
                    iconBgClass="bg-purple-100"
                />
                {/* 🆕 NEW AQI CARD */}
                <Card
                    title="Air Quality (AQI)"
                    value={airQuality ? `${airQuality.aqi} (${airQuality.aqi_description})` : 'N/A'}
                    icon={<AirVent />}
                    colorClass={aqiColors.text}
                    iconBgClass={aqiColors.bg}
                />
            </div>

            {/* 🆕 NEW: Air Pollutant Details Section */}
            {airQuality && (
                <div className='mt-8 pt-6 border-t border-gray-200'>
                    <h3 className="font-bold text-xl text-gray-800 mb-4 flex items-center gap-2">
                        <AirVent className="w-5 h-5 text-teal-600" /> Key Air Pollutants (μg/m³)
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">
                        {/* Note: OWM air quality components are in μg/m³ for PM, SO2, NO2, O3, NH3, and in μmol/m³ for CO and NO */}
                        <Card title="PM2.5" value={`${airQuality.components.pm2_5.toFixed(1)}`} icon={<Cloud />} colorClass="text-teal-600" iconBgClass="bg-teal-100" />
                        <Card title="PM10" value={`${airQuality.components.pm10.toFixed(1)}`} icon={<Cloud />} colorClass="text-teal-600" iconBgClass="bg-teal-100" />
                        <Card title="NO₂" value={`${airQuality.components.no2.toFixed(1)}`} icon={<Cloud />} colorClass="text-teal-600" iconBgClass="bg-teal-100" />
                        <Card title="SO₂" value={`${airQuality.components.so2.toFixed(1)}`} icon={<Cloud />} colorClass="text-teal-600" iconBgClass="bg-teal-100" />
                        <Card title="O₃" value={`${airQuality.components.o3.toFixed(1)}`} icon={<Cloud />} colorClass="text-teal-600" iconBgClass="bg-teal-100" />
                        <Card title="CO" value={`${airQuality.components.co.toFixed(1)}`} icon={<Cloud />} colorClass="text-teal-600" iconBgClass="bg-teal-100" />
                        <Card title="NH₃" value={`${airQuality.components.nh3.toFixed(1)}`} icon={<Cloud />} colorClass="text-teal-600" iconBgClass="bg-teal-100" />
                        <Card
                            title="Sunset"
                            value={weather.sunset?.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) || '-'}
                            icon={<Sunset />}
                            colorClass="text-yellow-600"
                            iconBgClass="bg-yellow-100"
                        />
                    </div>
                </div>
            )}

            {/* ❌ REMOVED: Temperature Trend Chart (Existing) */}
            
            {/* 🆕 NEW: Summary at the bottom of the details card */}
            <WeatherSummary loc={loc} />

        </div>
    );
}


// ----------------------------------------------------
// 🎯 Component: Compare Cities Section (Same as before)
// ----------------------------------------------------
function CompareCitiesPanel({
    compareSearch,
    setCompareSearch,
    handleCompareSearch,
    compareCandidates,
    handleSelectForCompare,
    compareSelection,
    handleCompareNow,
    compareSummary,
    setError
}) {

    const handleRemoveSelected = (id) => {
        const remaining = compareSelection.filter(c => c.id !== id);
        setCompareSelection(remaining);
        if (remaining.length < 2) {
            setError(null);
            // Clear summary if only one city remains or none
            if (remaining.length < 2) setCompareSummary('');
        }
    }

    return (
        // ✅ MODIFIED: Added w-full class to ensure the card takes full width
        <section className="w-full bg-white/80 backdrop-blur-sm p-6 rounded-xl shadow-2xl border border-gray-100">
            <h3 className="text-xl font-bold mb-5 text-purple-700 flex items-center gap-2 border-b pb-3 border-gray-200">
                <BarChart2 className="w-5 h-5" /> City Comparison Tool
            </h3>

            {/* 1. Search for comparison city */}
            <form onSubmit={handleCompareSearch} className="flex items-center gap-2 mb-4">
                <input
                    type="text"
                    value={compareSearch}
                    onChange={(e) => setCompareSearch(e.target.value)}
                    placeholder="Search city to add for comparison..."
                    className="px-4 py-2 rounded-xl border-2 border-gray-300 bg-white/80 text-gray-800 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 w-full transition"
                />
                <button
                    type="submit"
                    className="p-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition duration-150 flex-shrink-0 shadow-md"
                >
                    <Search className='w-5 h-5' />
                </button>
            </form>

            {/* 2. Selected Cities */}
            <div className='mb-4 border-b pb-4 border-gray-200'>
                <h4 className="font-bold text-gray-700 mb-3 flex items-center justify-between">
                    Selected Cities <span className={`text-base font-extrabold ${compareSelection.length === 2 ? 'text-green-600' : 'text-orange-500'}`}>({compareSelection.length}/2)</span>
                </h4>
                <div className="flex flex-wrap gap-3 min-h-[40px]">
                    {compareSelection.map(c => (
                        <div key={c.id} className='bg-purple-100 border border-purple-400 p-2 rounded-xl flex items-center gap-2 text-sm font-semibold shadow-sm'>
                            {c.name}
                            <XCircle className='w-4 h-4 text-purple-700 cursor-pointer hover:text-red-500' onClick={() => handleRemoveSelected(c.id)} />
                        </div>
                    ))}
                    {compareSelection.length === 0 && <p className='text-gray-500 text-sm italic'>Select cities from the search results.</p>}
                </div>
            </div>


            {/* 3. Candidates List and Compare Button */}
            <div className="flex flex-col gap-3 max-h-40 overflow-y-auto pr-2 pb-4">
                <h4 className="font-semibold text-gray-700">Search Results:</h4>
                {compareCandidates.length === 0 ? (
                    <p className='text-gray-500 text-sm italic'>Search a city to see candidates here.</p>
                ) : (
                    compareCandidates.map((c) => (
                        <div
                            key={c.id}
                            className={`p-3 rounded-xl flex justify-between items-center transition cursor-pointer shadow-md ${
                                compareSelection.find((x) => x.id === c.id) ? 'bg-green-50 border-green-400 border-2' : 'bg-white/80 border border-gray-200 hover:bg-gray-100/80'
                                }`}
                            onClick={() => handleSelectForCompare(c)}
                        >
                            <div className='flex-1'>
                                <h4 className="font-semibold text-gray-800">{c.name}</h4>
                                <p className="text-sm text-gray-600">{Math.round(c.weather.temp)}°C, {c.weather.description}</p>
                            </div>
                            {compareSelection.find((x) => x.id === c.id) ? (
                                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                            ) : (
                                <span className="text-xs font-semibold text-purple-600 border border-purple-600 px-3 py-1 rounded-full flex-shrink-0 hover:bg-purple-600 hover:text-white transition">Select</span>
                            )}
                        </div>
                    ))
                )}
            </div>

            {/* 4. Comparison Summary & Button */}
            <div className='mt-2 border-t pt-4 border-gray-200'>
                <button
                    onClick={handleCompareNow}
                    disabled={compareSelection.length !== 2}
                    className={`w-full px-4 py-3 rounded-xl font-bold transition duration-150 text-lg ${
                        compareSelection.length === 2
                            ? 'bg-purple-600 text-white hover:bg-purple-700 shadow-xl'
                            : 'bg-gray-300 text-gray-600 cursor-not-allowed shadow-none'
                        }`}
                >
                    Analyse Weather Comparison
                </button>

                {compareSummary && (
                    <div className="mt-4 bg-purple-50 border-2 border-purple-300 p-5 rounded-xl text-sm shadow-inner">
                        <h4 className="font-bold text-lg text-purple-800 mb-2 flex items-center gap-2"><BarChart2 className='w-5 h-5' /> Comparison Results</h4>
                        {compareSummary.split('\n').map((line, index) => (
                            // ✅ CRITICAL FIX: Use dangerouslySetInnerHTML to render the bold HTML tags.
                            <p key={index} className='text-gray-700 py-1 flex items-start'>
                                <span className='text-purple-600 font-extrabold mr-1 pt-[2px]'>•</span>
                                <span 
                                    className='flex-1' 
                                    // Use replace to convert Markdown ** to HTML <strong> tags, then render with dangerouslySetInnerHTML
                                    dangerouslySetInnerHTML={{__html: line.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}}
                                >
                                </span>
                            </p>
                        ))}
                    </div>
                )}
            </div>
        </section>
    )
}

// ----------------------------------------------------
// 💻 Main Component: IndiaWeatherDashboard
// ----------------------------------------------------

/**
 * 🔗 Navigation Links Configuration 
 */
// <-- CRITICAL CHANGE 2: Added 'route' property to NAV_LINKS
const NAV_LINKS = [
    { name: 'Predict Livability', icon: Zap, route: '/predict-livability' }
];

// Custom Background Image URL for the main content area
const MAIN_CONTENT_BACKGROUND_URL = 'https://www.cmv360.com/tractors/news/5-day-weather-forecast-heat-to-rise-in-plains-rain-expected-in-mountains';


export default function IndiaWeatherDashboard() {
    // <-- CRITICAL CHANGE 3: Initialize the useNavigate hook
    const navigate = useNavigate(); 

    const [locations, setLocations] = useState(
        // 🆕 NEW: Added 'airQuality' and 'airQualityError' to the state structure
        PRESET_LOCATIONS.map((p) => ({ 
            ...p, 
            weather: null, 
            airQuality: null, // 🆕
            loading: false, 
            lastFetchedAt: null, 
            tempHistory: [], // ⚠️ KEPT: The history array is still present but will not be used in rendering
            airQualityError: null, // 🆕
        }))
    );
    // 🎯 UPDATED: Set the default selected city to Mangalore's ID
    const [selectedIds, setSelectedIds] = useState(['mangalore']);
    const [searchQuery, setSearchQuery] = useState('');
    const [error, setError] = useState(null);
    const mapRef = useRef(null);

    // 🆕 Compare-related state (Same as before)
    const [compareSearch, setCompareSearch] = useState('');
    const [compareCandidates, setCompareCandidates] = useState([]);
    const [compareSelection, setCompareSelection] = useState([]);
    const [compareSummary, setCompareSummary] = useState('');

    const updateLocation = useCallback((id, patch) => {
        setLocations((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    }, []);

    // 🔄 Initial fetch for preset cities and setting default view
    useEffect(() => {
        const fetchAll = async () => {
            await Promise.all(
                locations.map(async (loc) => {
                    const updates = { loading: false };
                    
                    // 1. Fetch Weather Data
                    try {
                        updates.loading = true;
                        const raw = await fetchWeatherByLatLon(loc.lat, loc.lon);
                        updates.weather = formatWeatherData(raw);
                        updates.lastFetchedAt = new Date().toISOString();
                        // ❌ REMOVED: Initial tempHistory update logic
                        // updates.tempHistory = [{ time: new Date().toLocaleTimeString('en-IN'), temp: raw.main.temp }]; 
                    } catch {
                        updates.weather = null;
                    }
                    
                    // 2. Fetch Air Quality Data
                    try {
                        const rawAQ = await fetchAirQualityByLatLon(loc.lat, loc.lon);
                        updates.airQuality = formatAirQualityData(rawAQ);
                        updates.airQualityError = null;
                    } catch {
                        updates.airQuality = null;
                        updates.airQualityError = "Failed to fetch AQI.";
                    }

                    updates.loading = false;
                    updateLocation(loc.id, updates);
                })
            );

            // 🎯 NEW: After all data is fetched, ensure Mangalore is selected and centered on map
            const mangalore = locations.find(l => l.id === 'mangalore');
            if (mangalore && mapRef.current) {
                mapRef.current.setView([mangalore.lat, mangalore.lon], 9, { animate: true });
                setSelectedIds(['mangalore']);
            }
        };
        fetchAll();
    }, [updateLocation]); // Removed 'locations' from dependency array to avoid infinite loop, relying on 'updateLocation'

    // 🖱️ Handle Marker Click (Logic updated to remove tempHistory update)
    const handleMarkerClick = useCallback(async (loc) => {
        setError(null);
        updateLocation(loc.id, { loading: true });

        const updates = { loading: false };

        try {
            // Fetch Weather
            const raw = await fetchWeatherByLatLon(loc.lat, loc.lon);
            updates.weather = formatWeatherData(raw);
            updates.lastFetchedAt = new Date().toISOString();
            // ❌ REMOVED: tempHistory update logic
            // updates.tempHistory = [...(loc.tempHistory || []), { time: new Date().toLocaleTimeString('en-IN'), temp: raw.main.temp }]; 
        } catch (err) {
            setError('Failed to fetch weather data for marker. Please try again.');
            updates.weather = null;
        }

        try {
            // Fetch Air Quality
            const rawAQ = await fetchAirQualityByLatLon(loc.lat, loc.lon);
            updates.airQuality = formatAirQualityData(rawAQ);
            updates.airQualityError = null;
        } catch {
            updates.airQuality = null;
            updates.airQualityError = "Failed to fetch AQI.";
        }

        updateLocation(loc.id, updates);
        setSelectedIds([loc.id]);

    }, [updateLocation]);

    // 📌 Handle Map Click (Logic updated to remove tempHistory update)
    const handleMapClick = useCallback(async (latlng) => {
        setError(null);
        const id = `p_${latlng.lat.toFixed(4)}_${latlng.lng.toFixed(4)}`;
        const newLoc = {
            id,
            name: `Pinned ${latlng.lat.toFixed(3)},${latlng.lng.toFixed(3)}`,
            lat: latlng.lat,
            lon: latlng.lng,
            loading: true,
            weather: null,
            airQuality: null, // 🆕
            airQualityError: null, // 🆕
            tempHistory: [], // ⚠️ KEPT: State structure keeps the array, but it won't be used
        };
        
        if (!locations.find(l => l.id === id)) {
            setLocations((prev) => [newLoc, ...prev]);
        } else {
            updateLocation(id, { loading: true });
        }
        
        const updates = { loading: false };
        let success = false;

        try {
            // Fetch Weather
            const raw = await fetchWeatherByLatLon(latlng.lat, latlng.lng);
            updates.weather = formatWeatherData(raw);
            updates.lat = raw.coord.lat;
            updates.lon = raw.coord.lon;
            // ❌ REMOVED: tempHistory update logic
            // updates.tempHistory = [{ time: new Date().toLocaleTimeString('en-IN'), temp: raw.main.temp }];
            success = true;
            if (mapRef.current) mapRef.current.setView([raw.coord.lat, raw.coord.lon], 9, { animate: true });
        } catch {
            updates.weather = null;
            setError('Failed to fetch pinned location weather. Check coordinates or API key.');
        }

        try {
            // Fetch Air Quality
            const rawAQ = await fetchAirQualityByLatLon(latlng.lat, latlng.lng);
            updates.airQuality = formatAirQualityData(rawAQ);
            updates.airQualityError = null;
        } catch {
            updates.airQuality = null;
            updates.airQualityError = "Failed to fetch AQI.";
        }
        
        updateLocation(id, updates);
        setSelectedIds([id]);

        if (!success) {
            // Clean up if the initial weather fetch failed
            setLocations(prev => prev.filter(l => l.id !== id));
        }

    }, [updateLocation, locations]);

    // 🔍 Handle City Search (Logic updated to remove tempHistory update)
    const handleSearchSubmit = async (e) => {
        e.preventDefault();
        if (!searchQuery) return;
        setError(null);

        const cityToSearch = searchQuery.trim();
        const id = `search_${cityToSearch.toLowerCase().replace(/\s+/g, "_")}`;

        // Check if city is already loaded
        const existingLoc = locations.find((l) => l.id === id);
        if (existingLoc && existingLoc.weather) {
            setSelectedIds([id]);
            if (mapRef.current && existingLoc.lat && existingLoc.lon) {
                mapRef.current.setView([existingLoc.lat, existingLoc.lon], 9, { animate: true });
            }
            setSearchQuery('');
            return;
        }

        // New or failed-to-load location
        const newLoc = { id, name: cityToSearch, loading: true, tempHistory: [], lat: null, lon: null, weather: null, airQuality: null, airQualityError: null };
        if (!existingLoc) setLocations((prev) => [newLoc, ...prev]);

        const updates = { loading: false };
        let success = false;
        
        try {
            // Fetch Weather
            const raw = await fetchWeatherByCity(cityToSearch);
            updates.weather = formatWeatherData(raw);
            updates.lat = raw.coord.lat;
            updates.lon = raw.coord.lon;
            // ❌ REMOVED: tempHistory update logic
            // updates.tempHistory = [{ time: new Date().toLocaleTimeString('en-IN'), temp: raw.main.temp }];
            success = true;
            if (mapRef.current) mapRef.current.setView([raw.coord.lat, raw.coord.lon], 9, { animate: true });
        } catch (err) {
            setError(`City "${cityToSearch}" not found or API error. Check the spelling.`);
            updates.weather = null;
        }
        
        if (success) {
            try {
                // Fetch Air Quality - only if weather fetch was successful to get coordinates
                const rawAQ = await fetchAirQualityByLatLon(updates.lat, updates.lon);
                updates.airQuality = formatAirQualityData(rawAQ);
                updates.airQualityError = null;
            } catch {
                updates.airQuality = null;
                updates.airQualityError = "Failed to fetch AQI.";
            }
        }
        
        updateLocation(id, updates);
        setSelectedIds([id]);
        setSearchQuery('');
        
        if (!success && !existingLoc) {
            setLocations(prev => prev.filter(l => l.id !== id));
        }
    };


    // 🧭 Compare city search (Same as before)
    const handleCompareSearch = async (e) => {
        e.preventDefault();
        if (!compareSearch) return;
        setError(null);
        try {
            const cityToSearch = compareSearch.trim();
            const raw = await fetchWeatherByCity(cityToSearch);

            // Check if candidate is already in the list to prevent duplicates from the search bar
            if (compareCandidates.some(c => c.id === raw.id)) {
                setCompareSearch('');
                return;
            }
            // Check if candidate is already in the selection
            if (compareSelection.some(c => c.id === raw.id)) {
                setCompareSearch('');
                return;
            }


            const cityData = {
                id: raw.id,
                name: raw.name,
                weather: formatWeatherData(raw),
                coord: raw.coord,
            };
            setCompareCandidates((prev) => [cityData, ...prev]);
            setCompareSearch('');
        } catch {
            setError('City not found for comparison. Please ensure correct spelling.');
        }
    };

    const handleSelectForCompare = (city) => {
        setError(null);
        // Deselect if already selected
        if (compareSelection.find((c) => c.id === city.id)) {
            setCompareSelection(prev => prev.filter(c => c.id !== city.id));
            setCompareSummary('');
            return;
        }
        // Select if less than 2 are selected
        if (compareSelection.length < 2) {
            setCompareSelection((prev) => [...prev, city]);
            setCompareSummary('');
        } else {
            setError('Maximum two cities selected for comparison. Please deselect one first.');
        }
    };

    // 📊 Core Comparison Logic (Same as before)
    const handleCompareNow = () => {
        if (compareSelection.length !== 2) {
            setError('Please select exactly two cities to compare.');
            return;
        }
        const [a, b] = compareSelection;
        const weatherA = a.weather;
        const weatherB = b.weather;

        const summaryLines = [];

        // --- 1. Temperature Comparison ---
        const tempA = weatherA.temp;
        const tempB = weatherB.temp;
        const diffTemp = (tempA - tempB).toFixed(1);
        summaryLines.push(
            Math.abs(diffTemp) < 1.5 ?
                `Temperature: ${a.name} and ${b.name} have **similar temperatures** (${tempA}°C vs ${tempB}°C).` :
                `Temperature: **${diffTemp > 0 ? a.name : b.name}** is **warmer** than ${diffTemp > 0 ? b.name : a.name} by ${Math.abs(diffTemp)}°C.`
        );

        // --- 2. Humidity Comparison ---
        const humA = weatherA.humidity;
        const humB = weatherB.humidity;
        const humDiff = (humA - humB);
        summaryLines.push(
            Math.abs(humDiff) > 15 ?
                `Humidity: **${humDiff > 0 ? a.name : b.name}** is **significantly more humid** (${Math.abs(humDiff)}% difference).` :
                `Humidity: Levels are **comparable** (${humA}% vs ${humB}%).`
        );

        // --- 3. Wind Speed Comparison ---
        const windA = weatherA.wind_speed;
        const windB = weatherB.wind_speed;
        const windDiff = (windA - windB);
        summaryLines.push(
            Math.abs(windDiff) > 2 ?
                `Wind Speed: **${windDiff > 0 ? a.name : b.name}** has **stronger winds** (${windA.toFixed(1)} m/s vs ${windB.toFixed(1)} m/s).` :
                `Wind Speed: Wind conditions are **similar**.`
        );

        // --- 4. Visibility Comparison ---
        const visA = (weatherA.visibility / 1000); // in km
        const visB = (weatherB.visibility / 1000);
        const visDiff = (visA - visB);
        summaryLines.push(
            Math.abs(visDiff) > 5 ?
                `Visibility: **${visDiff > 0 ? a.name : b.name}** has **better visibility** (${visA.toFixed(1)} km vs ${visB.toFixed(1)} km).` :
                `Visibility: Conditions are **comparable**.`
        );


        setCompareSummary(summaryLines.join('\n'));
    };

    // 🗺️ Marker elements for map (Same logic)
    const markerElements = useMemo(
        () =>
            locations.filter(loc => loc.lat && loc.lon).map(
                (loc) => (
                    <Marker key={loc.id} position={[loc.lat, loc.lon]} eventHandlers={{ click: () => handleMarkerClick(loc) }}>
                        <Popup>
                            <div className="text-sm">
                                <h3 className="font-bold text-lg text-blue-700">{loc.name}</h3>
                                {loc.loading ? (
                                    <p className="flex items-center gap-1 text-gray-500"><Loader className="w-4 h-4 animate-spin" /> Loading...</p>
                                ) : loc.weather ? (
                                    <>
                                        <p className="capitalize text-gray-700">{loc.weather.description}</p>
                                        <p className="mt-1 font-semibold text-xl">{Math.round(loc.weather.temp)}°C</p>
                                        <p className="text-sm text-gray-500">Humidity: {loc.weather.humidity}%</p>
                                    </>
                                ) : (
                                    <p className="text-red-500">No data</p>
                                )}
                            </div>
                        </Popup>
                    </Marker>
                )
            ),
        [locations, handleMarkerClick]
    );

    return (
        // Site-wide background (Original)
        <div 
            className="flex flex-col min-h-screen font-sans bg-cover-fixed" 
            style={{ 
                backgroundImage: `url('https://images.pexels.com/photos/1107717/pexels-photo-1107717.jpeg?auto=compress&cs=tinysrgb&w=1260&h=750&dpr=2')`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundAttachment: 'fixed',
            }}
        >
            {/* 🚢 Corporate Navbar (Tagline placement fixed) */}
            <nav className="bg-white shadow-xl text-gray-800 p-4 sticky top-0 z-10 border-b border-gray-100">
                <div className="max-w-7xl mx-auto flex items-center justify-between w-full"> 
                    
                    {/* LEFT: Title and Tagline Grouped */}
                    <div className="flex flex-col items-start"> 
                        <h1 className="text-3xl font-extrabold tracking-tight text-blue-800 flex items-center gap-2"> 
                            <CloudSun className="w-8 h-8 text-blue-600" /> LIVSCORE
                        </h1>
                        {/* Tagline below the h1 */}
                        <h2 className="text-sm font-medium text-gray-500 tracking-wider uppercase mt-1">
                            “Precision in Every Location”
                        </h2>
                    </div>

                    {/* RIGHT: Navigation Links (Same as before) */}
                    <div className='flex flex-wrap justify-end gap-3 text-sm font-medium'>
                        {NAV_LINKS.map((link) => (
                            <a
                                key={link.name}
                                href='#'
                                className={`flex items-center gap-1 px-3 py-2 rounded-full font-semibold transition ${
                                    link.name === 'Predict Livability' || link.name === 'Generate Report' 
                                        ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                                        : 'text-gray-600 hover:text-blue-700 hover:bg-gray-100'
                                }`}
                                // <-- CRITICAL CHANGE 4: Use useNavigate for the Predict Livability button
                                onClick={(e) => { 
                                    e.preventDefault(); 
                                    if (link.name === 'Predict Livability') {
                                        navigate(link.route); 
                                    } else {
                                        setError(`Feature not yet implemented: ${link.name}`); 
                                    }
                                }}
                            >
                                <link.icon className="w-4 h-4" />
                                {link.name}
                            </a>
                        ))}
                    </div>
                </div>
            </nav>

            {/* Main Content Area: Dashboard and Map */}
            {/* ✅ CRITICAL CHANGE 1: Removed max-w-7xl and mx-auto to allow full width flow. Retained horizontal padding. */}
            <div 
                className="flex-1 w-full flex flex-col lg:flex-row overflow-hidden px-4 py-4 md:px-8 lg:gap-8 bg-cover-fixed"
                style={{
                    backgroundImage: `url('${MAIN_CONTENT_BACKGROUND_URL}')`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    backgroundAttachment: 'fixed',
                    paddingTop: '1rem',
                    paddingBottom: '1rem'
                }}
            >

                {/* 📊 Dashboard Panel - (Main) */}
                <main className="flex-1 space-y-6 overflow-y-auto mb-6 lg:mb-0">

                    {error && (
                        <div className="p-4 bg-red-50/80 border border-red-300 text-red-700 rounded-xl flex items-center gap-3 shadow-md backdrop-blur-sm">
                            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                            <p className="font-medium">{error}</p>
                        </div>
                    )}

                    {/* 1. Primary Weather Details */}
                    {selectedIds.length === 0 ? (
                        <div className="min-h-[40vh] flex flex-col items-center justify-center text-gray-800 text-xl bg-white/80 rounded-xl shadow-2xl border border-gray-100 p-12 text-center backdrop-blur-sm">
                            <MapPin className="w-8 h-8 text-blue-600 mb-3" />
                            <p>Click a **map marker**, **pin a location**, or use the **search bar** to view weather details.</p>
                        </div>
                    ) : (
                        // Renders weather for the selected city (Mangalore by default)
                        selectedIds.map((id) => {
                            const loc = locations.find((l) => l.id === id);
                            if (!loc) return null;
                            return <WeatherDetails key={id} loc={loc} />;
                        })
                    )}

                    {/* 2. City Comparison Tool (Now below main details) - Full width ensured by parent flow and w-full class on component */}
                    <CompareCitiesPanel
                        compareSearch={compareSearch}
                        setCompareSearch={setCompareSearch}
                        handleCompareSearch={handleCompareSearch}
                        compareCandidates={compareCandidates}
                        handleSelectForCompare={handleSelectForCompare}
                        compareSelection={compareSelection}
                        handleCompareNow={handleCompareNow}
                        compareSummary={compareSummary}
                        setError={setError}
                    />

                </main>

                {/* 🌍 Map Sidebar - (Aside) */}
                <aside className="w-full lg:w-96 h-[50vh] lg:h-auto sticky top-20 flex flex-col gap-4 flex-shrink-0">

                    {/* City Search Above Map */}
                    <div className='bg-white/80 backdrop-blur-sm p-4 rounded-xl shadow-2xl border border-gray-100'>
                        <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                            <MapPin className='w-5 h-5 text-blue-600'/> Pin City on Map
                        </h3>
                        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-500" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search city..."
                                    className="pl-10 pr-3 py-2 rounded-xl border-2 border-gray-300 w-full bg-white text-gray-800 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500 transition"
                                />
                            </div>
                            <button className="px-4 py-2 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition duration-150 flex-shrink-0 shadow-md">
                                Go
                            </button>
                        </form>
                    </div>

                    {/* Map Container */}
                    <div className="flex-1 bg-white/80 backdrop-blur-sm rounded-xl shadow-2xl border border-gray-100 p-4 min-h-[300px]">
                        <h3 className="text-xl font-bold text-gray-800 mb-3">Weather Map</h3>
                        <MapContainer
                            center={DEFAULT_CENTER}
                            zoom={DEFAULT_ZOOM}
                            className="rounded-xl shadow-inner border border-gray-300"
                            style={{ height: '660px', width: '100%' }}
                            whenCreated={(mapInstance) => (mapRef.current = mapInstance)}
                        >
                            <TileLayer
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            <MapClickHandler onMapClick={handleMapClick} />
                            {markerElements}
                        </MapContainer>
                    </div>
                </aside>
            </div>

            {/* 🦶 Corporate Footer (Same as before) */}
            <footer className="bg-gray-800 text-gray-300 p-4 text-sm mt-auto shadow-inner">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
                    <p>© {new Date().getFullYear()} LIVSCORE Platform. All rights reserved.</p>
                    <div className="flex items-center gap-4">
                        <p></p>
                        <p className='font-mono text-xs'>API Key: {OWM_KEY ? '✅ Active' : '❌ Missing'}</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}