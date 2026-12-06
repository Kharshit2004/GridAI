/**
 * GridAI API Service
 * Centralized API communication layer for the frontend.
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * Makes an API request to the backend.
 * @param {string} endpoint - API endpoint (e.g., '/api/health')
 * @param {object} options - Fetch options
 * @returns {Promise<any>} - Response data
 */
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;

  const defaultHeaders = {
    'Content-Type': 'application/json',
  };

  // Add auth token if available
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('gridai_token');
    if (token) {
      defaultHeaders['Authorization'] = `Bearer ${token}`;
    }
  }

  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };

  const response = await fetch(url, config);

  // Handle non-JSON responses
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || `API Error: ${response.status}`);
    }
    return data;
  }

  if (!response.ok) {
    throw new Error(`API Error: ${response.status}`);
  }

  return response;
}

// API Methods
const api = {
  get: (endpoint) => apiRequest(endpoint, { method: 'GET' }),

  post: (endpoint, body) =>
    apiRequest(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  put: (endpoint, body) =>
    apiRequest(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  delete: (endpoint) => apiRequest(endpoint, { method: 'DELETE' }),

  // For file uploads (no Content-Type header — browser sets it with boundary)
  upload: (endpoint, formData) => {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers = {};
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('gridai_token');
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }
    return fetch(url, {
      method: 'POST',
      headers,
      body: formData,
    }).then(async (response) => {
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || `Upload Error: ${response.status}`);
      }
      return data;
    });
  },

  // Health check
  healthCheck: () => apiRequest('/api/health', { method: 'GET' }),
};

export default api;
export { API_BASE_URL };
