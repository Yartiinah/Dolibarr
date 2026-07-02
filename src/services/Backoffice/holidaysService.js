import axios from 'axios';

const API_BASE_URL = 'http://localhost:3001/api/holidays';

export const holidaysService = {
  // get rehetraa
  getAll() {
    return axios.get(API_BASE_URL);
  },

  // get par id
  getById(id) {
    return axios.get(`${API_BASE_URL}/${id}`);
  },

  // mcreer
  create(holiday) {
    return axios.post(API_BASE_URL, holiday);
  },

  // modif
  update(id, holiday) {
    return axios.put(`${API_BASE_URL}/${id}`, holiday);
  },

  // msupprim
  delete(id) {
    return axios.delete(`${API_BASE_URL}/${id}`);
  }
};
