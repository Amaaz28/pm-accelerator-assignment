"""
Pydantic Schemas.
Acts as the gatekeeper for our API. It strictly validates incoming JSON from the frontend
and formats outgoing SQLAlchemy database records into clean JSON.
"""
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime

class WeatherCreate(BaseModel):
    """ Validates the POST request body sent from the React frontend. """
    location_name: str = Field(..., description="The city, zip code, or landmark entered by the user.")
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None

class WeatherUpdate(BaseModel):
    """ Validates the PUT request when a user renames a saved location. """
    location_name: str = Field(..., description="The new custom name for the location.")

class WeatherResponse(BaseModel):
    """ Formats the data being sent back to the frontend. """
    id: int
    location_name: str
    latitude: float
    longitude: float
    temperature_f: float
    weather_condition: int
    start_date: datetime
    end_date: Optional[datetime] = None
    forecast: Optional[dict] = None

    class Config:
        # Allows Pydantic to read directly from the SQLAlchemy database models
        from_attributes = True