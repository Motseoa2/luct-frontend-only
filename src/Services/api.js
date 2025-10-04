import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
});

export const userService = {
    login: (email, password) => 
        api.post('/login', { email, password }),
    
    getUsers: () => 
        api.get('/users'),
};

export const reportService = {
    getReports: () => 
        api.get('/reports'),
    
    createReport: (reportData) => 
        api.post('/reports', reportData),
};

export default api;