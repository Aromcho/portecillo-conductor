import axios from 'axios';
import io from 'socket.io-client';

export const API_URL = 'https://api.portesillo.com';
export const socket = io(API_URL);

export const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
});

// ...existing code...
api.interceptors.request.use((config) => {
  console.log('[API][REQ]', config.method?.toUpperCase(), `${config.baseURL}${config.url}`);
  return config;
});

api.interceptors.response.use(
  (response) => {
    console.log('[API][RES]', response.status, response.config.url);
    return response;
  },
  (error) => {
    console.log(
      '[API][ERR]',
      error?.response?.status,
      error?.config?.url,
      error?.response?.data || error.message
    );
    return Promise.reject(error);
  }
);