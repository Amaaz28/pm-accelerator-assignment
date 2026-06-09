"""
SQLAlchemy ORM Models.
Defines the database schema for data persistence.
"""
from sqlalchemy import Column, Integer, String, Float, DateTime
from database import Base
import datetime

class WeatherRecord(Base):
    """
    Represents a historical weather search requested by a user.
    Stores both the geographical data and the specific weather conditions 
    returned by the Open-Meteo API at the time of the search.
    """
    __tablename__ = "weather_records"

    id = Column(Integer, primary_key=True, index=True)
    location_name = Column(String, index=True)
    latitude = Column(Float)
    longitude = Column(Float)
    
    # Snapshot of the current conditions from the API fetch
    temperature_f = Column(Float)
    
    # Stored as an integer based on the World Meteorological Organization (WMO) codes
    # The frontend will map this integer (e.g., 0, 3, 95) to the correct UI icon
    weather_condition = Column(Integer) 
    
    # Date range fields to satisfy the assessment's CRUD validation requirements
    start_date = Column(DateTime, default=datetime.datetime.utcnow)
    end_date = Column(DateTime, nullable=True)