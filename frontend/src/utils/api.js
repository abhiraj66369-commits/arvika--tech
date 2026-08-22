import axios from 'axios';

const API = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'https://arvika-tech-4ttr.onrender.com/api' });

API.interceptors.request.use(cfg => {
  const token = localStorage.getItem('arvika_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

export default API;
