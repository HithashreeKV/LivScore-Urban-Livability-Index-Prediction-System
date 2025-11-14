import React, { useState, useEffect, useCallback } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { useNavigate } from 'react-router-dom';
import { CloudSun, FileText, BarChart2, Mail, Github, Heart } from 'lucide-react'; 

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

// NOTE: Ensure your FastAPI is running on this port (e.g., uvicorn app:app --reload --port 8000)
const API_BASE_URL = 'http://localhost:8001/api'; 

const NAV_LINKS = [
    { name: 'Predict Livability', route: '/predict-livability', icon: BarChart2 }, 
    { name: 'Weather Map', route: '/', icon: CloudSun },
    { name: 'Forecasting Trends', route: '/forecast', icon: FileText },
];

/**
 * A reusable, styled Navbar component.
 */
const Navbar = ({ setError }) => { // Accept setError as a prop from parent
    // Use the hook inside the functional component
    const navigate = useNavigate(); 
    
    // Determine the current active link to highlight it in the Navbar
    const currentPath = window.location.pathname; 

    return (
        <nav className="bg-white shadow-xl text-gray-800 p-5 sticky top-0 z-10 border-b-6 border-blue-600"> {/* Updated accent */}
            <div className="max-w-7xl mx-auto flex items-center justify-between w-full"> 
                
                {/* LEFT: Title and Tagline Grouped */}
                <div className="flex flex-col items-start"> 
                    <h1 className="text-4xl font-extrabold tracking-tight text-blue-900 flex items-center gap-3"> 
                        <CloudSun className="w-9 h-9 text-blue-500 animate-pulse" /> LIVSCORE
                    </h1>
                    {/* Tagline below the h1 */}
                    <h2 className="text-md font-medium text-gray-500 tracking-widest uppercase mt-1">
                        “Precision in Every Location”
                    </h2>
                </div>

                {/* RIGHT: Navigation Links */}
                <div className='flex flex-wrap justify-end gap-5 text-lg font-semibold'>
                    {NAV_LINKS.map((link) => (
                        <a
                            key={link.name}
                            href={link.route}
                            className={`flex items-center gap-2 px-5 py-2 rounded-full transition duration-300 ease-in-out ${
                                // Use the route property for comparison
                                link.route === currentPath 
                                    ? 'bg-blue-600 text-white shadow-lg hover:bg-blue-700 transform scale-105'
                                    : 'text-gray-700 hover:text-blue-600 hover:bg-blue-50'
                            }`}
                            onClick={(e) => { 
                                e.preventDefault(); 
                                
                                // Routing Logic: Check if the route is defined and navigate
                                if (link.route && link.route !== '/report') {
                                    navigate(link.route); 
                                } else if (setError) {
                                    // Fallback for non-implemented routes/features
                                    setError(`Feature not yet implemented: ${link.name}`); 
                                }
                            }}
                        >
                            <link.icon className="w-5 h-5" />
                            {link.name}
                        </a>
                    ))}
                </div>
            </div>
        </nav>
    );
};

/**
 * A reusable, simple Footer component.
 */
const Footer = () => {
    return (
        <footer className="bg-gray-800 text-white mt-12 py-4">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                <p className="text-sm text-gray-400">
                    &copy; {new Date().getFullYear()} LIVSCORE Platform. All rights reserved.
                </p>
            </div>
        </footer>
    );
};

/**
 * A utility component to display a beautiful loading state.
 */
const LoadingSpinner = () => (
    <div className="flex justify-center items-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
        <p className="ml-3 text-indigo-600">Calculating Forecast...</p>
    </div>
);

/**
 * Main component for Forecasting Livability Trends.
 */
const ForecastingTrends = () => {
  // State for user inputs
  const [city, setCity] = useState('');
  const [year, setYear] = useState(new Date().getFullYear() + 1); // Default to next year
  
  // State for dynamically fetched data
  const [availableCities, setAvailableCities] = useState([]);
  
  // State for results and UI feedback
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null); // Keep error state here

  const currentYear = new Date().getFullYear();

  /**
   * Fetches the list of available cities from the backend on component mount.
   */
  useEffect(() => {
    const fetchCities = async () => {
        try {
            const response = await fetch(`${API_BASE_URL}/cities`);
            if (!response.ok) {
                // If the response is not 2xx, throw an error
                const errorDetail = await response.json().catch(() => ({ detail: 'Unknown error' }));
                throw new Error(errorDetail.detail || 'Failed to fetch available cities.');
            }
            const data = await response.json();
            setAvailableCities(data);
            if (data.length > 0 && !city) {
                setCity(data[0]); // Set the first city as default if none selected
            }
        } catch (err) {
            console.error("City fetch error:", err);
            setError(`Could not connect to backend API or fetch cities: ${err.message}`);
        }
    };
    fetchCities();
  }, []); // Run only once on mount

  /**
   * Fetches the livability forecast from the backend API.
   */
  const handleForecast = useCallback(async () => {
    if (!city || !year || year <= currentYear) {
      setError(`Please select a city and a forecast year later than ${currentYear}.`);
      return;
    }

    setLoading(true);
    setError(null);
    setForecastData(null);

    try {
      const response = await fetch(`${API_BASE_URL}/forecast?city=${city}&year=${year}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.detail || 'Failed to fetch forecast data.');
      }

      const data = await response.json();
      setForecastData(data);
    } catch (err) {
      setError(err.message || 'An unknown error occurred during forecasting.');
    } finally {
      setLoading(false);
    }
  }, [city, year, currentYear]);

  /**
   * Transforms the raw data into a format suitable for the Line chart.
   */
  const getChartData = () => {
    if (!forecastData || !forecastData.historical_data) return { labels: [], datasets: [] };

    const historical = forecastData.historical_data;
    const labels = historical.map(d => d.year.toString());
    const dataPoints = historical.map(d => d.score);

    // Add the predicted year to the chart data
    labels.push(year.toString());
    dataPoints.push(forecastData.prediction_score);

    return {
      labels,
      datasets: [
        {
          label: 'Livability Score',
          data: dataPoints,
          borderColor: 'rgb(54, 162, 235)',
          backgroundColor: 'rgba(54, 162, 235, 0.5)',
          tension: 0.1,
          pointBackgroundColor: (context) => 
            context.dataIndex === dataPoints.length - 1 ? 'rgb(255, 99, 132)' : 'rgb(54, 162, 235)',
          pointRadius: (context) => 
            context.dataIndex === dataPoints.length - 1 ? 6 : 3, // Larger point for the forecast
          // Dotted line starts on the last historical point and connects to the forecast point
          borderDash: (context) => 
            context.dataIndex >= historical.length - 1 ? [5, 5] : [], 
        },
      ],
    };
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { position: 'top' },
      title: { display: true, text: `Livability Score Trend for ${city}` },
    },
    scales: {
        y: { 
            min: 30, 
            max: 100, 
            title: { display: true, text: 'Livability Score' } 
        },
        x: { 
            title: { display: true, text: 'Year' } 
        }
    }
  };

    return (
        <React.Fragment>
            {/* Pass setError handler to the Navbar for non-implemented route feedback */}
            <Navbar setError={setError} />
            {/* CRITICAL CHANGE: Apply background image and styles to the main wrapper */}
            <div 
                className="min-h-screen pt-10 pb-10" 
                style={{
                    backgroundImage: 'url("https://i.pinimg.com/1200x/e5/7a/e9/e57ae95938be07c183c25c57c30041bb.jpg")',
                    backgroundSize: 'cover',
                    backgroundAttachment: 'fixed',
                    backgroundPosition: 'center',
                }}
            >
                <div className="forecasting-trends p-6 max-w-4xl mx-auto bg-white/95 shadow-2xl rounded-xl backdrop-blur-sm"> {/* Added bg-white/95 and shadow-2xl */}
                    <h1 className="text-3xl font-bold text-center text-indigo-700 mb-6">
                        City Livability Trend Forecast
                    </h1>

                    {/* Input Section */}
                    <div className="flex flex-col md:flex-row gap-4 mb-8 p-4 border rounded-lg bg-gray-50/90"> {/* Slightly opaque background */}
                        <div className="flex-1">
                            <label htmlFor="city-select" className="block text-sm font-medium text-gray-700 mb-1">Select City</label>
                            <select
                                id="city-select"
                                value={city}
                                onChange={(e) => setCity(e.target.value)}
                                className="w-full p-2 border border-gray-300 rounded-md"
                                disabled={loading || availableCities.length === 0}
                            >
                                <option value="" disabled>
                                    {availableCities.length > 0 ? 'Choose a city' : 'Loading cities...'}
                                </option>
                                {availableCities.map((c) => (
                                    <option key={c} value={c}>{c}</option>
                                ))}
                            </select>
                        </div>
                        <div className="flex-1">
                            <label htmlFor="year-input" className="block text-sm font-medium text-gray-700 mb-1">Forecast Year</label>
                            <input
                                id="year-input"
                                type="number"
                                value={year}
                                min={currentYear + 1}
                                max={currentYear + 10}
                                onChange={(e) => setYear(parseInt(e.target.value, 10))}
                                className="w-full p-2 border border-gray-300 rounded-md"
                                disabled={loading}
                            />
                        </div>
                        <div className="md:self-end pt-5 md:pt-0">
                            <button
                                onClick={handleForecast}
                                disabled={loading || !city || year <= currentYear}
                                className={`w-full md:w-auto px-4 py-2 text-white font-semibold rounded-md transition-colors ${
                                    loading || !city || year <= currentYear
                                        ? 'bg-indigo-300 cursor-not-allowed'
                                        : 'bg-indigo-600 hover:bg-indigo-700'
                                    }`}
                            >
                                {loading ? 'Forecasting...' : 'Get Forecast'}
                            </button>
                        </div>
                    </div>

                    <hr className="mb-6"/>

                    {/* Output Section */}
                    {error && (<div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4" role="alert"><strong className="font-bold">Error:</strong><span className="block sm:inline ml-2">{error}</span></div>)}
                    {loading && <LoadingSpinner />}

                    {forecastData && (
                        <div className="results-container">
                            <h2 className="text-2xl font-semibold text-indigo-600 mb-4">
                                Forecast Result for {forecastData.city} in {forecastData.year}
                            </h2>

                            {/* Prediction Score and Information */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                                <div className="bg-green-50 p-4 rounded-lg shadow-md border-l-4 border-green-500">
                                    <p className="text-sm text-gray-500">Predicted Livability Score</p>
                                    <p className="text-3xl font-bold text-green-700">
                                        {forecastData.prediction_score.toFixed(2)}
                                    </p>
                                </div>
                                <div className="bg-blue-50 p-4 rounded-lg shadow-md border-l-4 border-blue-500 md:col-span-2">
                                    <p className="text-sm text-gray-500">Historical Information (Latest Data)</p>
                                    <p className="text-lg font-semibold text-blue-700">
                                        {forecastData.info.latest_year_score.toFixed(2)} (Score in {forecastData.info.latest_year})
                                    </p>
                                    <p className="text-sm text-gray-600 mt-1">
                                        Base Score: {forecastData.info.average_historical_score.toFixed(2)} (Avg. Historical Score)
                                    </p>
                                </div>
                            </div>

                            {/* Graphs (Trend Chart) */}
                            <div className="mb-6 p-4 border rounded-lg shadow-inner bg-white/90"> {/* Added bg-white/90 for chart readability */}
                                <h3 className="text-xl font-medium text-gray-700 mb-3">Livability Score Trend</h3>
                                <div className="chart-container h-80">
                                    <Line data={getChartData()} options={chartOptions} />
                                </div>
                                <p className="text-xs text-center text-gray-500 mt-2">
                                    Note: The final point ({forecastData.year}) is the **forecasted score**, highlighted in red.
                                </p>
                            </div>

                            {/* Summary */}
                            <div className="p-4 border rounded-lg bg-yellow-50/90"> {/* Added bg-yellow-50/90 for summary readability */}
                                <h3 className="text-xl font-medium text-gray-700 mb-2">Summary</h3>
                                {/* The summary uses dangerouslySetInnerHTML to render the bold markdown from the backend */}
                                <p className="text-gray-800 mb-3" dangerouslySetInnerHTML={{ __html: forecastData.summary.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') }} />
                            </div>
                        </div>
                    )}
                </div>
            </div>
            <Footer />
        </React.Fragment>
    );
};

export default ForecastingTrends;