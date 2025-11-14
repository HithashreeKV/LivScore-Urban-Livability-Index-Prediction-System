// src/App.jsx

import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

// 1. Imports: Using the requested alias IndiaWeatherDashboard for the map component
import IndiaWeatherDashboard from './components/IndiaWeatherMap.jsx'; 

// 2. Imports: Correct file path for the Prediction page
import PredictionLivability from './pages/PredictLivability.jsx'; 
import ForecastingTrends from './pages/ForecastingTrends.jsx';
function App() {
  return (
    <Router>
      <Routes>
        
        {/* CRITICAL CHANGE: Route 1 - Weather Map Dashboard is now the Homepage (/) */}
        <Route path="/" element={<IndiaWeatherDashboard />} />
        
        {/* NEW Route 2: Predict Livability page is moved to its own explicit path */}
        <Route path="/predict-livability" element={<PredictionLivability />} />
        <Route path="/forecast" element={<ForecastingTrends />} /> {/* <-- New Route */}
        {/* Route 3: The Generate Report page placeholder */}
        <Route path="/report" element={
            <div className="p-8 max-w-xl mx-auto mt-20 bg-white rounded-xl shadow-2xl border-t-4 border-blue-500 text-center">
                <h1 className="text-3xl font-extrabold text-gray-800 mb-3">
                    <span className="text-blue-500">Report</span> Generation
                </h1>
                <p className="text-gray-600">
                    This feature is currently under development. Please check back later!
                </p>
            </div>
        } />
      </Routes>
    </Router>
  );
}

export default App;