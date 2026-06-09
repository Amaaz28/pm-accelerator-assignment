Full-Stack Weather Intelligence Dashboard

This repository contains the Full-Stack Engineering assessment for the PM Accelerator. It is a fully responsive, single-page web application built with React/Vite (Frontend) and Python/FastAPI (Backend), utilizing a local SQLite database for data persistence.

Features (Mapping to Assessment Requirements)

Tech Assessment #1 (Frontend)

Search & Display: Users can search locations via city name, zip code, or landmarks.

Current Location: Implemented native HTML5 Geolocation API to fetch local weather based on coordinates.

Responsive Design: Fully styled using Tailwind CSS, ensuring usability across mobile, tablet, and desktop views.

Stand Apart (1.1 - 5-Day Forecast): Seamlessly displays a 5-day predictive forecast on the UI.

Stand Apart (1.2 - Error Handling): Graceful error states if a city is not found by the Geocoding API or if the backend server is unreachable.

Tech Assessment #2 (Backend)

Database: Configured a local SQLite database using SQLAlchemy for data persistence.

CRUD Operations (2.1):

CREATE: Takes location string and optional Date Ranges, executes API calls to Open-Meteo, and stores the weather data and coordinates.

READ: API endpoint serves a history of all user searches to populate the dashboard.

UPDATE: Allows users to "Rename" or alias a location name (e.g., renaming "Atlanta" to "Home") testing PUT operations and database edits. Validation included.

DELETE: Users can remove historical records via a DELETE endpoint.

Stand Apart (2.2 - API Integration): Integrated dynamic Google Maps iframes based on the generated coordinates.

Stand Apart (2.3 - Data Export): Includes a frontend JavaScript parser that converts the JSON database state into a downloadable .csv file.

🛠️ Technology Stack

Frontend: React 18, Vite, Tailwind CSS, Lucide React (Icons).

Backend: Python 3, FastAPI, SQLAlchemy, Uvicorn, SQLite.

External APIs: Open-Meteo Weather API & Geocoding API.

💻 How to Run Locally

This project is split into two directories: frontend and backend. You will need two terminal windows open to run them simultaneously.

1. Start the Backend (FastAPI)

Open your first terminal and navigate to the backend folder:

cd backend


Create a virtual environment and activate it:

# On Mac/Linux
python3 -m venv venv
source venv/bin/activate

# On Windows
python -m venv venv
venv\Scripts\activate


Install the required Python dependencies:

pip install -r requirements.txt


Start the FastAPI server:

uvicorn main:app --reload


The API will run on http://127.0.0.1:8000

2. Start the Frontend (React)

Open a second terminal window and navigate to the frontend folder:

cd frontend


Install the Node modules:

npm install


Start the Vite development server:

npm run dev


The UI will run on http://localhost:5173 (or similar port). Click the link in your terminal to open the dashboard.