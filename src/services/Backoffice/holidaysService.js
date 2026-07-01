import axios from 'axios';

const API_BASE_URL = 'http://localhost:3001/api/holidays';

export const holidaysService = {
  // Get all holidays
  getAll() {
    return axios.get(API_BASE_URL);
  },

  // Get single holiday by ID
  getById(id) {
    return axios.get(`${API_BASE_URL}/${id}`);
  },

  // Create new holiday
  create(holiday) {
    return axios.post(API_BASE_URL, holiday);
  },

  // Update holiday
  update(id, holiday) {
    return axios.put(`${API_BASE_URL}/${id}`, holiday);
  },

  // Delete holiday
  delete(id) {
    return axios.delete(`${API_BASE_URL}/${id}`);
  }
};
