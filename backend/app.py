import pandas as pd
import numpy as np
import os
import pickle
from sklearn.linear_model import LinearRegression
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import Dict, Any, List

# --- Configuration ---
# Assuming livscore_with_target.csv and scaler.pkl are in the same directory as app.py
DATA_PATH = 'livscore_with_target.csv'
SCALER_PATH = 'scaler.pkl'
MIN_LIVSCORE = 30.0
MAX_LIVSCORE = 95.0

app = FastAPI(
    title="LIVSCORE Trend Forecasting API",
    description="API for fetching city list and forecasting livability scores."
)

# Configure CORS to allow your React frontend (running on default ports) to access the API
origins = [
    "http://localhost:5173", # Default Vite port
    "http://127.0.0.1:5173",
    "http://localhost:3000",  # Default React port
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables to cache data and models
data_df = None
# scaler = None # Placeholder for when scaler is used for feature prediction

# --- Data Loading and Caching ---
def load_data():
    """Load and cache the CSV data and the scaler model."""
    global data_df #, scaler
    
    if data_df is None:
        if not os.path.exists(DATA_PATH):
            raise FileNotFoundError(f"Data file not found at {DATA_PATH}")
        data_df = pd.read_csv(DATA_PATH)
        data_df['Year'] = data_df['Year'].astype(int) # Ensure Year is integer
        
    # if scaler is None:
    #     if os.path.exists(SCALER_PATH):
    #         with open(SCALER_PATH, 'rb') as f:
    #             scaler = pickle.load(f)
    #     else:
    #         # NOTE: For trend forecasting, the scaler is not strictly needed, 
    #         # but in a complete ML pipeline, this is where it would load.
    #         print(f"Warning: Scaler file not found at {SCALER_PATH}")

@app.on_event("startup")
async def startup_event():
    """Load data when the application starts."""
    try:
        load_data()
    except Exception as e:
        print(f"FATAL ERROR: Failed to load data: {e}")
        # Optionally, you might want to shutdown the app if data loading fails
        
# --- API Endpoints ---

@app.get("/api/cities", response_model=List[str])
async def get_available_cities():
    """Returns a sorted list of unique cities available in the dataset."""
    if data_df is None:
        raise HTTPException(status_code=503, detail="Data is not yet loaded.")
    return sorted(data_df['City'].unique().tolist())


@app.get("/api/forecast")
async def get_city_forecast(city: str, year: int) -> Dict[str, Any]:
    """
    Calculates the forecasted livability score for a specific city and future year
    using Linear Trend Extrapolation based on historical annual average scores.
    """
    if data_df is None:
        raise HTTPException(status_code=503, detail="Data is not yet loaded.")

    # 1. Filter and Aggregate Historical Data
    city_data = data_df[data_df['City'].str.lower() == city.lower()]
    if city_data.empty:
        raise HTTPException(status_code=404, detail=f"No historical data found for city: {city}")

    # Aggregate monthly data to average annual score
    annual_avg_scores = city_data.groupby('Year')['Livability_Score'].mean().reset_index()
    
    # Check for sufficient data
    if len(annual_avg_scores) < 2:
        raise HTTPException(status_code=400, detail="Insufficient historical data (less than 2 years) for trend forecasting.")

    latest_historical_year = annual_avg_scores['Year'].max()
    if year <= latest_historical_year:
         raise HTTPException(status_code=400, detail=f"Forecast year ({year}) must be after the latest historical year ({latest_historical_year}).")

    # 2. Train the Trend Model
    # X_train = Historical Years, y_train = Annual Average Livability Scores
    X_train = annual_avg_scores['Year'].values.reshape(-1, 1)
    y_train = annual_avg_scores['Livability_Score'].values
    
    trend_model = LinearRegression()
    trend_model.fit(X_train, y_train)
    
    # 3. Predict the Forecasted Score
    X_predict = np.array([[year]])
    predicted_score_raw = trend_model.predict(X_predict)[0]
    
    # 4. Apply Min-Max capping for realistic score range
    final_predicted_score = np.clip(predicted_score_raw, MIN_LIVSCORE, MAX_LIVSCORE)
    
    # 5. Generate Summary and Historical Data for Frontend
    latest_score = annual_avg_scores[annual_avg_scores['Year'] == latest_historical_year]['Livability_Score'].iloc[0]
    avg_historical_score = annual_avg_scores['Livability_Score'].mean()
    
    # Format historical data for the chart
    historical_chart_data = [{'year': int(row['Year']), 'score': float(row['Livability_Score'])} 
                             for index, row in annual_avg_scores.iterrows()]

    # Generate a textual summary
    trend_coef = trend_model.coef_[0]
    trend = "increasing" if trend_coef > 0 else "decreasing"
    trend_strength = abs(trend_coef)
    
    summary = (
        f"The livability score for **{city.title()}** in **{year}** is forecasted to be **{final_predicted_score:.2f}**. "
        f"Based on historical data (from {annual_avg_scores['Year'].min()} to {latest_historical_year}), the city's average annual score has been generally **{trend}** "
        f"at an estimated annual rate of {trend_strength:.2f} points. "
        f"This prediction is an extrapolation of this established long-term trend."
    )
    
    return {
        "city": city.title(),
        "year": year,
        "prediction_score": float(final_predicted_score),
        "historical_data": historical_chart_data,
        "summary": summary,
        "info": {
            "latest_year": int(latest_historical_year),
            "latest_year_score": float(latest_score),
            "average_historical_score": float(avg_historical_score)
        }
    }

# To run this file: uvicorn app:app --reload