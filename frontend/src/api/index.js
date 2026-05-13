import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000
})

export const userApi = {
  getUser: (id) => api.get(`/user/${id}`),
  getDailyProgress: (id) => api.get(`/user/${id}/daily-progress`)
}

export const productApi = {
  getProducts: () => api.get('/products')
}

export const browseApi = {
  startBrowse: (data) => api.post('/browse/start', data),
  endBrowse: (data) => api.post('/browse/end', data),
  getRecords: (userId, params) => api.get(`/browse-records/${userId}`, { params })
}

export const coinApi = {
  getTransactions: (userId, params) => api.get(`/coin-transactions/${userId}`, { params })
}

export const ruleApi = {
  getRules: () => api.get('/rules')
}

export default api
