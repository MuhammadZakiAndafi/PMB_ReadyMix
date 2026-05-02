import axios from 'axios';

const api = axios.create({
    baseURL: 'http://127.0.0.1:5000/api',
});

// Add a request interceptor to attach JWT token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export const getFileUrl = (filePath) => {
    if (!filePath) return '#';
    const normalizedPath = filePath.replace(/\\/g, '/');
    const pathPrefix = normalizedPath.startsWith('/') ? '' : '/';
    return `http://127.0.0.1:5000${pathPrefix}${normalizedPath}`;
};

export default api;
