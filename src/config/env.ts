/** The API address, for example https://your-api.onrender.com/api/v1 (no slash at the end). */
const configured = (import.meta.env?.VITE_API_URL ?? '').trim().replace(/\/+$/, '');

if (!configured && import.meta.env?.PROD) {
  console.error('VITE_API_URL is not set. The website cannot reach the API.');
}

export const API_URL = configured || 'http://localhost:8000/api/v1';
