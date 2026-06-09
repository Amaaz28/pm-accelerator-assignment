"""
Main application entry point for the Weather API backend.
Handles API routing, external API orchestration, and database persistence.
"""
from fastapi import FastAPI, Depends, HTTPException, Path
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import requests
from datetime import datetime

import models
import schemas
from database import engine, get_db

# Initialize database tables on startup. 
# In a production environment, Alembic migrations would be used instead.
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Weather Assessment API",
    description="Backend service for fetching external weather data and persisting search history.",
    version="1.0.0"
)

# Configure CORS to explicitly allow the Vite dev server to make requests.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    """Health check endpoint to verify the API is running."""
    return {"status": "Backend is running smoothly!"}

@app.post("/api/weather", response_model=schemas.WeatherResponse)
def create_weather_record(weather_request: schemas.WeatherCreate, db: Session = Depends(get_db)):
    """
    Core Controller for creating weather records.
    Handles the business logic of resolving a location, fetching 3rd-party data, 
    and persisting the result to the local database.
    """
    location = weather_request.location_name

    # Step 1: Handle Coordinates vs Text Search
    # If the frontend sent exact coordinates (from the Geolocation API), bypass the Geocoding step entirely.
    if weather_request.latitude and weather_request.longitude:
        lat = weather_request.latitude
        lon = weather_request.longitude
        actual_location_name = location 
    else:
        # Step 1b: If we only have text (e.g., "Atlanta"), use Open-Meteo's Geocoding API 
        # to translate the string into latitude/longitude for the weather API.
        geo_url = f"https://geocoding-api.open-meteo.com/v1/search?name={location}&count=1&language=en&format=json"
        geo_response = requests.get(geo_url)
        
        # Graceful error handling if the API fails or the city isn't found
        if geo_response.status_code != 200 or not geo_response.json().get("results"):
            raise HTTPException(status_code=404, detail=f"Location '{location}' not found.")
            
        geo_data = geo_response.json()["results"][0]
        lat = geo_data["latitude"]
        lon = geo_data["longitude"]
        actual_location_name = geo_data["name"]

    # Step 2: Fetch Weather Data (Now includes the 5-Day Forecast via the &daily= parameter)
    weather_url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&timezone=auto"
    weather_response = requests.get(weather_url)

    if weather_response.status_code != 200:
        raise HTTPException(status_code=500, detail="Failed to fetch weather data from external API.")

    data = weather_response.json()
    weather_data = data["current"]
    daily_forecast = data.get("daily", {})
    
    # Step 3: Save to Database
    db_record = models.WeatherRecord(
        location_name=actual_location_name,
        latitude=lat,
        longitude=lon,
        temperature_f=weather_data["temperature_2m"],
        weather_condition=weather_data["weather_code"],
        start_date=weather_request.start_date or datetime.utcnow(),
        end_date=weather_request.end_date
    )
    
    db.add(db_record)
    db.commit()
    db.refresh(db_record)

    # Step 4: Attach the forecast dynamically before returning
    db_record.forecast = daily_forecast

    # Step 5: Return data to the frontend
    return db_record

@app.get("/api/weather", response_model=list[schemas.WeatherResponse])
def get_weather_history(db: Session = Depends(get_db)):
    """
    READ Operation: Retrieves all historical weather searches.
    """
    records = db.query(models.WeatherRecord).all()
    return records

@app.delete("/api/weather/{record_id}")
def delete_weather_record(
    record_id: int = Path(..., description="The ID of the record to delete"),
    db: Session = Depends(get_db)
):
    """
    DELETE: Removes a specific weather search from the database.
    """
    record = db.query(models.WeatherRecord).filter(models.WeatherRecord.id == record_id).first()
    
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
        
    db.delete(record)
    db.commit()
    
    return {"message": f"Record {record_id} successfully deleted"}

@app.put("/api/weather/{record_id}", response_model=schemas.WeatherResponse)
def update_weather_record(
    weather_update: schemas.WeatherUpdate,
    record_id: int = Path(..., description="The ID of the record to update"),
    db: Session = Depends(get_db)
):
    """
    UPDATE (PUT): Allows users to rename a saved location alias in their history.
    """
    record = db.query(models.WeatherRecord).filter(models.WeatherRecord.id == record_id).first()
    
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
        
    # Update the name and save to database
    record.location_name = weather_update.location_name
    db.commit()
    db.refresh(record)
    
    return record