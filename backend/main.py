from fastapi import FastAPI, HTTPException, APIRouter # <-- ADD APIRouter
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import pandas as pd
import numpy as np
import os
from typing import List

# ----------------------------------------------------------------------
# Configuration and Setup
# ----------------------------------------------------------------------

app = FastAPI(
    title="LIVSCORE Formula Prediction API",
    description="API for calculating the Formula-Derived Livability Score (Correctly Scaled) with Feature Breakdown."
)

# CRITICAL FIX: Define the API router with the prefix
router = APIRouter(prefix="/api") 

origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:8000",
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA_PATH = 'livscore_with_target.csv' 
NUMERICAL_FEATURES = [
    'Temperature', 'AQI', 'WQI', 'Crime_Rate', 'Pollution_Index', 
    'Education_Index', 'Employment_Index', 'Cost_of_Living', 
    'Healthcare_Index', 'Green_Cover'
]

FORMULA_COEFFICIENTS = {
    'WQI': 0.15, 'Education_Index': 0.12, 'Employment_Index': 0.10, 'Healthcare_Index': 0.10, 
    'Green_Cover': 0.08, 'Pollution_Index': -0.10, 'AQI': -0.10 / 2, 'Crime_Rate': -0.10 / 10, 
    'Cost_of_Living': -0.05, 'Temperature': -0.10 / 2 
}

# Global variables for MinMax Scaling parameters and data
MIN_RAW_SCORE = None
MAX_RAW_SCORE = None
data_df = None

# ----------------------------------------------------------------------
# UTILITY FUNCTIONS
# ----------------------------------------------------------------------

def calculate_raw_score(row: pd.Series) -> float:
    """Calculates the weighted raw score for a single row of data."""
    raw_score = 0
    for feature, coefficient in FORMULA_COEFFICIENTS.items():
        # Ensure we only use features that exist in the row to prevent KeyError on startup
        if feature in row:
            raw_score += row[feature] * coefficient
    return raw_score

def normalize_score(raw_score: float) -> float:
    """Applies the MinMax normalization to the raw score (scaling to 1-100)."""
    if MAX_RAW_SCORE is None or MIN_RAW_SCORE is None:
        return 1.0 # Should not happen if startup succeeded
        
    if MAX_RAW_SCORE == MIN_RAW_SCORE:
        return 1.0 # Avoid division by zero, return minimum scaled value
        
    # MinMax scaling formula: 1 + (Raw - Min) * (Range / (Max - Min))
    scaled_score = 1 + (raw_score - MIN_RAW_SCORE) * (99 / (MAX_RAW_SCORE - MIN_RAW_SCORE))
    
    # Clip the final result to ensure it stays strictly within the 1 to 100 range
    return np.clip(scaled_score, 1.0, 100.0).item()


# ----------------------------------------------------------------------
# STARTUP LOGIC (Runs once when server starts)
# ----------------------------------------------------------------------
try:
    data_df = pd.read_csv(DATA_PATH)
    data_df['City_Lower'] = data_df['City'].str.lower().str.strip()

    # CRITICAL: Calculate global Min/Max based on all Raw Scores in the data
    data_df['Raw_Score'] = data_df.apply(calculate_raw_score, axis=1)
    
    MIN_RAW_SCORE = data_df['Raw_Score'].min()
    MAX_RAW_SCORE = data_df['Raw_Score'].max()
    
    # Pre-calculate the final Livability_Score column for easy Min/Max City lookup
    data_df['Calculated_Livability_Score'] = data_df['Raw_Score'].apply(normalize_score)

    print(f"Successfully loaded data and calculated MinMax bounds (Min: {MIN_RAW_SCORE:.4f}, Max: {MAX_RAW_SCORE:.4f})")

except Exception as e:
    print(f"CRITICAL ERROR: Failed to load data or calculate MinMax bounds. API will be disabled: {e}")
    data_df = None
    MIN_RAW_SCORE = None
    MAX_RAW_SCORE = None


# ----------------------------------------------------------------------
# PYDANTIC MODELS
# ----------------------------------------------------------------------

class FeatureContribution(BaseModel):
    feature: str
    contribution: float # The raw weighted value (e.g., 11.976)
    coefficient: float

class CityPredictRequest(BaseModel):
    city_name: str

class LivabilityScoreResponse(BaseModel):
    city: str
    livability_score: float
    breakdown: List[FeatureContribution] 
    max_score_city: str 
    min_score_city: str 


# ----------------------------------------------------------------------
# ENDPOINTS (Routes now defined on the 'router' object)
# ----------------------------------------------------------------------

@router.get("/cities", response_model=List[str]) # <-- Uses router
async def get_valid_cities():
    """Returns a list of all unique city names available in the dataset."""
    if data_df is None:
        return JSONResponse(status_code=503, content={"message": "Data or Scaling bounds not loaded."})

    valid_cities = sorted(data_df['City'].unique().tolist())
    return valid_cities

@router.post("/predict-livability", response_model=LivabilityScoreResponse) # <-- Uses router
async def predict_livability_score(request: CityPredictRequest):
    """Calculates the formula-derived livability score with feature breakdown."""
    if data_df is None or MIN_RAW_SCORE is None or MAX_RAW_SCORE is None: 
        raise HTTPException(status_code=503, detail="Data or Scaling bounds not loaded. Check server logs.")

    # CRITICAL: Frontend is now sending a trimmed city_name, so we just use it.
    city_lookup = request.city_name.lower().strip() 
    city_rows = data_df[data_df['City_Lower'] == city_lookup]
    
    if city_rows.empty:
        raise HTTPException(status_code=404, detail=f"Features for city '{request.city_name}' not found in the dataset.")

    original_city_name = city_rows['City'].iloc[0].strip()

    # 1. Calculate the average of the *numerical* features
    avg_numerical_features = city_rows[NUMERICAL_FEATURES].mean()
    
    raw_score = 0
    feature_breakdown = []
    
    try:
        # 2. Calculate raw score and contribution for each feature
        for feature, coefficient in FORMULA_COEFFICIENTS.items():
            contribution = avg_numerical_features[feature] * coefficient
            raw_score += contribution
            
            # Store the contribution for the frontend
            feature_breakdown.append({
                "feature": feature,
                "contribution": contribution,
                "coefficient": coefficient
            })
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Internal Error during formula calculation: {e}")

    # 3. Apply the CRITICAL normalization step
    final_livability_score = normalize_score(raw_score)
    
    # 4. Get min/max comparison cities from the pre-calculated column
    max_score = data_df['Calculated_Livability_Score'].max()
    min_score = data_df['Calculated_Livability_Score'].min()
    
    # Use the 'Calculated_Livability_Score' column for accurate lookup
    max_city_name = data_df[data_df['Calculated_Livability_Score'] == max_score]['City'].iloc[0]
    min_city_name = data_df[data_df['Calculated_Livability_Score'] == min_score]['City'].iloc[0]

    # 5. Return the result
    return {
        "city": original_city_name,
        "livability_score": final_livability_score,
        "breakdown": feature_breakdown,
        "max_score_city": f"{max_city_name} ({max_score:.2f})",
        "min_score_city": f"{min_city_name} ({min_score:.2f})",
    }
    
# ----------------------------------------------------------------------
# Register the router with the main app
# ----------------------------------------------------------------------

app.include_router(router) # <-- CRITICAL: Include the router at the end