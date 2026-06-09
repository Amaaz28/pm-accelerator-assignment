import axios from 'axios';

// This points to your FastAPI server
const API_URL = 'http://localhost:8000/api';

export const weatherAPI = {
    // 1. Create a new search (POST)
    searchWeather: async (locationName) => {
        const response = await axios.post(`${API_URL}/weather`, {
            location_name: locationName
        });
        return response.data;
    },

    // 2. Get all history (GET)
    getHistory: async () => {
        const response = await axios.get(`${API_URL}/weather`);
        return response.data;
    },

    // 3. Delete a specific record (DELETE)
    deleteRecord: async (recordId) => {
        const response = await axios.delete(`${API_URL}/weather/${recordId}`);
        return response.data;
    }
};