"""
Database Configuration Module.
Establishes the SQLite connection engine and session dependency for FastAPI.
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

SQLALCHEMY_DATABASE_URL = "sqlite:///./weather_app.db"

# check_same_thread=False is required for SQLite in FastAPI because FastAPI 
# can route concurrent requests from different threads to the same database connection.
engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)

# SessionLocal represents an individual database transaction
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    """
    Dependency function to yield a database session for a single request.
    Ensures the connection is safely closed after the request finishes, 
    preventing connection leaks.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()