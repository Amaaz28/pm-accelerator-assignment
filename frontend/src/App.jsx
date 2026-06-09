import React, { useState, useEffect } from 'react';

import { Search, MapPin, Cloud, Sun, CloudRain, Trash2, Download, Navigation, Pencil, Check, X, Calendar } from 'lucide-react';

const API_URL = 'http://localhost:8000/api';

/**
 * Centralized API Wrapper.
 * Abstracts the network logic away from the UI components. This makes the code cleaner
 * and easier to maintain if we decide to swap out `fetch` for `axios` later.
 */
const weatherAPI = {
  
  searchWeather: async (locationName, lat, lon, startDate, endDate) => {
    // If we have coordinates (from Geolocation), send them. Otherwise, just send the text.
    // Also attach the optional date range parameters
    const payload = locationName 
        ? { location_name: locationName, start_date: startDate || null, end_date: endDate || null } 
        : { location_name: "Current Location", latitude: lat, longitude: lon, start_date: startDate || null, end_date: endDate || null };
    
    const response = await fetch(`${API_URL}/weather`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Failed to fetch weather data. Please try again.');
    }
    return response.json();
  },
  getHistory: async () => {
    const response = await fetch(`${API_URL}/weather`);
    if (!response.ok) throw new Error('Failed to fetch history');
    return response.json();
  },
  deleteRecord: async (recordId) => {
    const response = await fetch(`${API_URL}/weather/${recordId}`, { method: 'DELETE' });
    if (!response.ok) throw new Error('Failed to delete record');
    return response.json();
  },
  // Added the PUT request abstraction
  updateRecord: async (recordId, newName) => {
    const response = await fetch(`${API_URL}/weather/${recordId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ location_name: newName })
    });
    if (!response.ok) throw new Error('Failed to update record');
    return response.json();
  }
};

function App() {
  // State Management: Stores the data required to drive the UI.
  const [location, setLocation] = useState('');
  
  // State variables for the new date inputs
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  const [currentWeather, setCurrentWeather] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // New State for Inline Editing
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');

  // Component Lifecycle: Fetch the database history immediately when the page first loads.
  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const data = await weatherAPI.getHistory();
      setHistory(data);
    } catch (err) {
      console.error("Failed to fetch history", err);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!location.trim()) return;

    // Validate that start date is not after end date
    if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
      setError("Start date cannot be after end date.");
      return;
    }

    // Lock the UI while fetching to prevent duplicate submissions
    setLoading(true);
    setError('');
    
    try {
      // Pass the dates to our API wrapper
      const newRecord = await weatherAPI.searchWeather(location, null, null, startDate, endDate);
      setCurrentWeather(newRecord);
      
      // Clear the input fields after success
      setLocation(''); 
      setStartDate('');
      setEndDate('');
      
      fetchHistory(); // Refresh the database table view
    } catch (err) {
      setError(err.message || 'Failed to fetch weather data. Please try again.');
    } finally {
      setLoading(false); // Unlock the UI
    }
  };

  const handleCurrentLocation = () => {
    // Error handling if the user's browser blocks or doesn't support geolocation
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    
    setLoading(true);
    setError('');
    
    // Uses the browser's native Geolocation API to grab exact GPS coordinates
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const lat = position.coords.latitude;
          const lon = position.coords.longitude;
          // Pass the coordinates directly to the API wrapper, along with any entered dates
          const newRecord = await weatherAPI.searchWeather(null, lat, lon, startDate, endDate);
          setCurrentWeather(newRecord);
          
          setStartDate('');
          setEndDate('');
          
          fetchHistory();
        } catch (err) {
          setError(err.message || 'Failed to fetch weather data for current location.');
        } finally {
          setLoading(false);
        }
      },
      (err) => {
        setError("Unable to retrieve your location. Please allow location access.");
        setLoading(false);
      }
    );
  };

  const handleDelete = async (id) => {
    try {
      await weatherAPI.deleteRecord(id);
      fetchHistory(); 
      // If the user deletes the record they are currently viewing, clear the top card
      if (currentWeather?.id === id) {
        setCurrentWeather(null);
      }
    } catch (err) {
      console.error("Failed to delete record", err);
    }
  };

  
  const handleEditStart = (record) => {
    setEditingId(record.id);
    setEditValue(record.location_name);
  };

  const handleEditCancel = () => {
    setEditingId(null);
    setEditValue('');
  };

  const handleEditSave = async (id) => {
    if (!editValue.trim()) return;
    try {
      await weatherAPI.updateRecord(id, editValue);
      setEditingId(null);
      fetchHistory();
      
      // Update top card if we renamed the active location
      if (currentWeather?.id === id) {
        setCurrentWeather(prev => ({ ...prev, location_name: editValue }));
      }
    } catch (err) {
      console.error("Failed to update record", err);
    }
  };
  // ------------------------------------

  const exportToCSV = () => {
    if (history.length === 0) return;
    
    // Format the JSON data into raw CSV string text
    const headers = ['Location,Temperature (F),Latitude,Longitude,Date Searched'];
    const csvData = history.map(row => 
      `"${row.location_name}",${Math.round(row.temperature_f)},${row.latitude},${row.longitude},"${new Date(row.start_date).toLocaleDateString()}"`
    );
    
    // Create a Blob (Binary Large Object) to trigger a native browser file download
    const blob = new Blob([headers.concat(csvData).join('\n')], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'weather_history.csv';
    a.click();
  };

  // Helper function to pick an icon based on Open-Meteo's WMO codes
  
  const getWeatherIcon = (code, sizeClass = "w-16 h-16") => {
    if (code === undefined) return <Sun className={`${sizeClass} text-yellow-400`} />;
    if (code <= 3) return <Cloud className={`${sizeClass} text-gray-400`} />;
    if (code >= 51) return <CloudRain className={`${sizeClass} text-blue-500`} />;
    return <Sun className={`${sizeClass} text-yellow-400`} />;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 p-4 md:p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header - Satisfies the "Stand Apart" informational requirement */}
        <header className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-slate-800">Weather Intelligence</h1>
          <p className="text-slate-500">Developed by Amaaz Lakhani</p>
          <div className="max-w-2xl mx-auto bg-blue-50 border border-blue-100 p-4 rounded-xl text-blue-900 text-sm leading-relaxed">
            <strong>About PM Accelerator:</strong> The Product Manager Accelerator Program is designed to support PM professionals through every stage of their careers. From students looking for entry-level jobs to Directors looking to take on a leadership role, our program has helped over hundreds of students fulfill their career aspirations.
          </div>
        </header>

        {/* Search Section */}
        <section className="max-w-xl mx-auto">
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="relative flex items-center">
              <MapPin className="absolute left-4 text-slate-400 w-6 h-6 z-10" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Enter a city, zip code, or landmark..."
                className="w-full pl-12 pr-32 py-4 rounded-xl border border-slate-200 shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                disabled={loading}
              />
              <div className="absolute right-2 flex items-center gap-2">
                 {/* Stand Apart Requirement: Fetch current browser geolocation */}
                 <button
                  type="button"
                  onClick={handleCurrentLocation}
                  disabled={loading}
                  title="Use Current Location"
                  className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
                >
                  <Navigation className="w-5 h-5" />
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:bg-blue-300"
                >
                  {loading ? '...' : 'Search'}
                </button>
              </div>
            </div>

            {/* Date Range Inputs to fulfill CREATE requirement */}
            <div className="flex gap-4">
              <div className="flex-1 relative">
                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Trip Start Date (Optional)</label>
                <div className="relative mt-1">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input 
                    type="date" 
                    value={startDate} 
                    onChange={(e) => setStartDate(e.target.value)} 
                    className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all" 
                    disabled={loading} 
                  />
                </div>
              </div>
              <div className="flex-1 relative">
                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Trip End Date (Optional)</label>
                <div className="relative mt-1">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <input 
                    type="date" 
                    value={endDate} 
                    onChange={(e) => setEndDate(e.target.value)} 
                    className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500 outline-none transition-all" 
                    disabled={loading} 
                  />
                </div>
              </div>
            </div>
          </form>
          {/* Error Handling UI Requirement */}
          {error && (
            <div className="mt-4 p-4 bg-red-50 text-red-700 border border-red-200 rounded-lg text-sm text-center">
              {error}
            </div>
          )}
        </section>

        <div className="grid md:grid-cols-3 gap-8">
          
          {/* Left Column: Current Weather & Map */}
          <div className="md:col-span-1 space-y-6">
            <div>
              <h2 className="text-xl font-bold mb-4 text-slate-700">Current Conditions</h2>
              {currentWeather ? (
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center text-center space-y-4">
                  <div className="p-4 bg-slate-50 rounded-full">
                    {getWeatherIcon(currentWeather.weather_condition)}
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-800">{currentWeather.location_name}</h3>
                    <p className="text-5xl font-black text-slate-900 mt-2">{Math.round(currentWeather.temperature_f)}°F</p>
                  </div>

                  {/* Stand Apart Feature: 5-Day Forecast */}
                  {currentWeather.forecast && (
                    <div className="w-full mt-6 pt-6 border-t border-slate-100">
                      <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 text-left">5-Day Forecast</h4>
                      <div className="space-y-4">
                        {/* Open-Meteo returns 7 days. We slice 1 to 6 to get the next 5 days. */}
                        {currentWeather.forecast.time.slice(1, 6).map((date, index) => (
                          <div key={date} className="flex justify-between items-center">
                            <span className="text-slate-700 font-medium w-12 text-left">
                              {/* Gets the short day name (e.g., Mon, Tue) */}
                              {new Date(date).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })}
                            </span>
                            
                            {/* Use the smaller size class for the list */}
                            {getWeatherIcon(currentWeather.forecast.weather_code[index + 1], "w-6 h-6")}
                            
                            <div className="flex gap-3 text-sm font-medium w-20 justify-end">
                              <span className="text-slate-800" title="High">{Math.round(currentWeather.forecast.temperature_2m_max[index + 1])}°</span>
                              <span className="text-slate-400" title="Low">{Math.round(currentWeather.forecast.temperature_2m_min[index + 1])}°</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                </div>
              ) : (
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center text-slate-400 h-48 flex flex-col items-center justify-center border-dashed">
                  <Search className="w-8 h-8 mb-2 opacity-50" />
                  <p>Search for a location to see conditions</p>
                </div>
              )}
            </div>

            {/* Stand Apart Feature: Google Maps Integration */}
            {currentWeather && (
              <div>
                <h2 className="text-xl font-bold mb-4 text-slate-700">Location Map</h2>
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden h-64 p-2">
                  <iframe
                    title="Location Map"
                    width="100%"
                    height="100%"
                    style={{ border: 0, borderRadius: '0.75rem' }}
                    loading="lazy"
                    allowFullScreen
                    src={`https://maps.google.com/maps?q=${currentWeather.latitude},${currentWeather.longitude}&z=11&output=embed`}
                  ></iframe>
                </div>
              </div>
            )}
          </div>

          {/* Database History / CRUD Table */}
          <div className="md:col-span-2">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-slate-700">Search History & Database</h2>
              <button 
                onClick={exportToCSV}
                disabled={history.length === 0}
                className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white text-sm font-medium rounded-lg hover:bg-slate-700 transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
            </div>
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-slate-500 text-sm">
                      <th className="p-4 font-medium">Location</th>
                      <th className="p-4 font-medium">Temp</th>
                      <th className="p-4 font-medium hidden sm:table-cell">Coordinates</th>
                      <th className="p-4 font-medium hidden md:table-cell">Date Searched</th>
                      <th className="p-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {history.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="p-8 text-center text-slate-400">
                          No database records found.
                        </td>
                      </tr>
                    ) : (
                      history.map((record) => (
                        <tr key={record.id} className="hover:bg-slate-50 transition-colors">
                          <td className="p-4 font-medium text-slate-800">
                            {/* Toggle between text and an input field if this row is being edited */}
                            {editingId === record.id ? (
                              <input 
                                type="text"
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                className="border border-blue-300 rounded px-2 py-1 text-sm w-full max-w-[150px] focus:outline-none focus:ring-2 focus:ring-blue-500"
                                autoFocus
                                onKeyDown={(e) => e.key === 'Enter' && handleEditSave(record.id)}
                              />
                            ) : (
                              record.location_name
                            )}
                          </td>
                          <td className="p-4 text-slate-600">{Math.round(record.temperature_f)}°F</td>
                          <td className="p-4 text-slate-500 text-sm hidden sm:table-cell">
                            {record.latitude.toFixed(2)}, {record.longitude.toFixed(2)}
                          </td>
                          <td className="p-4 text-slate-500 text-sm hidden md:table-cell">
                            {new Date(record.start_date).toLocaleDateString()}
                          </td>
                          <td className="p-4 text-right flex justify-end gap-1">
                            {/* Toggle buttons based on edit mode */}
                            {editingId === record.id ? (
                              <>
                                <button onClick={() => handleEditSave(record.id)} className="p-2 text-green-600 hover:bg-green-50 rounded-lg" title="Save">
                                  <Check className="w-5 h-5" />
                                </button>
                                <button onClick={handleEditCancel} className="p-2 text-slate-400 hover:bg-slate-50 rounded-lg" title="Cancel">
                                  <X className="w-5 h-5" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button onClick={() => handleEditStart(record)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors" title="Edit Alias">
                                  <Pencil className="w-5 h-5" />
                                </button>
                                <button onClick={() => handleDelete(record.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Delete Record">
                                  <Trash2 className="w-5 h-5" />
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;