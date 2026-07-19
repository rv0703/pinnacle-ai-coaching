import axios from 'axios';

const configuredApiUrl = import.meta.env.VITE_API_URL;
const apiBaseUrl = configuredApiUrl && !configuredApiUrl.startsWith('http')
  ? `https://${configuredApiUrl}`
  : configuredApiUrl || 'http://localhost:8002';

const api = axios.create({ baseURL: apiBaseUrl });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
