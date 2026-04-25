import api from './axios'

// ─── Auth ─────────────────────────────────────────────────────────────────
export const authAPI = {
  sendOTP:        (phone, purpose) => api.post('/auth/send-otp', { phone, purpose }),
  verifyOTP:      (phone, otp, purpose) => api.post('/auth/verify-otp', { phone, otp, purpose }),
  register:       (data) => api.post('/auth/register', data),
  login:          (data) => api.post('/auth/login', data),
  loginOTP:       (data) => api.post('/auth/login-otp', data),
  logout:         ()     => api.post('/auth/logout'),
  me:             ()     => api.get('/auth/me'),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword:  (data) => api.post('/auth/reset-password', data),
  changePassword: (data) => api.patch('/auth/change-password', data),
}

// ─── Users ────────────────────────────────────────────────────────────────
export const userAPI = {
  getMe:       ()     => api.get('/users/me'),
  updateMe:    (data) => api.patch('/users/me', data),
  listFarmers: (p)    => api.get('/users/farmers', { params: p }),
}

// ─── Farm ─────────────────────────────────────────────────────────────────
export const farmAPI = {
  getMyFarm:       ()     => api.get('/farms/my'),
  createMyFarm:    (data) => api.post('/farms/my', data),
  updateMyFarm:    (data) => api.patch('/farms/my', data),
  manageCrops:     (data) => api.patch('/farms/my/crops', data),
  updateLocation:  (data) => api.patch('/farms/my/location', data),
  listFarms:       (p)    => api.get('/farms', { params: p }),
  getNearbyFarms:  (p)    => api.get('/farms/nearby', { params: p }),
}

// ─── Crops ────────────────────────────────────────────────────────────────
export const cropAPI = {
  list:            (p)    => api.get('/crops', { params: p }),
  getById:         (id)   => api.get(`/crops/${id}`),
  create:          (data) => api.post('/crops', data),
  update:          (id, data) => api.patch(`/crops/${id}`, data),
  delete:          (id)   => api.delete(`/crops/${id}`),
  addSchedule:     (id, data) => api.patch(`/crops/${id}/schedule`, data),
}

// ─── AI Advisor ───────────────────────────────────────────────────────────
export const aiAPI = {
  ask: async (data) => {
    // Handle file attachments with FormData
    if (data.attachments && data.attachments.length > 0) {
      const formData = new FormData();
      formData.append("question", data.question);
      formData.append("language", data.language || "en");
      if (data.sessionId) formData.append("sessionId", data.sessionId);
      if (data.cropId) formData.append("cropId", data.cropId);
      data.attachments.forEach((a) => {
        if (a.file) formData.append("files", a.file);
      });
      const response = await api.post('/ai/ask', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return response.data;
    }
    // Regular JSON request
    const response = await api.post('/ai/ask', data);
    return response.data;
  },
  getSessions:     (p)    => api.get('/ai/sessions', { params: p }),
  getSession:      (id)   => api.get(`/ai/sessions/${id}`),
  deleteSession:   (id)   => api.delete(`/ai/sessions/${id}`),
  getHistory:      (p)    => api.get('/ai/history', { params: p }),
  rateAdvice:      (id, rating) => api.patch(`/ai/advice/${id}/rate`, { rating }),
  seasonalTips:    ()     => api.get('/ai/seasonal-tips'),
}

// ─── Finance ──────────────────────────────────────────────────────────────
export const financeAPI = {
  getTransactions: (p)    => api.get('/finance/transactions', { params: p }),
  addTransaction:  (data) => api.post('/finance/transactions', data),
  updateTxn:       (id, data) => api.patch(`/finance/transactions/${id}`, data),
  deleteTxn:       (id)   => api.delete(`/finance/transactions/${id}`),
  getSummary:      (p)    => api.get('/finance/summary', { params: p }),
  downloadPDF:     (p)    => api.get('/finance/report/pdf', { params: p, responseType: 'blob' }),
  getLoans:        (p)    => api.get('/finance/loans', { params: p }),
  addLoan:         (data) => api.post('/finance/loans', data),
  getLoan:         (id)   => api.get(`/finance/loans/${id}`),
  updateLoan:      (id, data) => api.patch(`/finance/loans/${id}`, data),
  addRepayment:    (id, data) => api.post(`/finance/loans/${id}/repayment`, data),
  deleteLoan:      (id)   => api.delete(`/finance/loans/${id}`),
}

// ─── Market ───────────────────────────────────────────────────────────────
export const marketAPI = {
  getPrices:      (p)             => api.get('/market/prices',                   { params: p }),
  getTrend:       (commodity, p)  => api.get(`/market/prices/${commodity}/trend`, { params: p }),
  getNearby:      (p)             => api.get('/market/nearby',                   { params: p }),
  getCommodities: ()              => api.get('/market/commodities'),

  // NEW — fetch live prices directly from data.gov.in via backend
  // params: { state, district?, commodity? }
  getLive:        (p)             => api.get('/market/live',                     { params: p }),

  // Admin
  triggerSync:    ()              => api.post('/market/sync'),
}

// ─── Community ────────────────────────────────────────────────────────────
export const communityAPI = {
  getPosts:        (p)    => api.get('/community/posts', { params: p }),
  getPost:         (id)   => api.get(`/community/posts/${id}`),
  createPost:      (data) => api.post('/community/posts', data),
  updatePost:      (id, data) => api.patch(`/community/posts/${id}`, data),
  deletePost:      (id)   => api.delete(`/community/posts/${id}`),
  toggleLike:      (id)   => api.post(`/community/posts/${id}/like`),
  addComment:      (id, data) => api.post(`/community/posts/${id}/comments`, data),
  deleteComment:   (id)   => api.delete(`/community/comments/${id}`),
}

// ─── Land ─────────────────────────────────────────────────────────────────
export const landAPI = {
  getMyLands:      (p)    => api.get('/land/my', { params: p }),
  getLand:         (id)   => api.get(`/land/${id}`),
  createLand:      (data) => api.post('/land', data),
  updateLand:      (id, data) => api.patch(`/land/${id}`, data),
  deleteLand:      (id)   => api.delete(`/land/${id}`),
}

// ─── Land Sale ────────────────────────────────────────────────────────────
export const landSaleAPI = {
  getListings:     (p)    => api.get('/land-sale', { params: p }),
  getListing:      (id)   => api.get(`/land-sale/${id}`),
  createListing:   (data) => api.post('/land-sale', data),
  negotiate:       (id, data) => api.post(`/land-sale/${id}/negotiate`, data),
  closeListing:    (id, data) => api.patch(`/land-sale/${id}/close`, data),
  withdraw:        (id)   => api.patch(`/land-sale/${id}/withdraw`),
}

// ─── Equipment ────────────────────────────────────────────────────────────
export const equipmentAPI = {
  list:            (p)    => api.get('/equipment', { params: p }),
  getById:         (id)   => api.get(`/equipment/${id}`),
  create:          (data) => api.post('/equipment', data),
  update:          (id, data) => api.patch(`/equipment/${id}`, data),
  delete:          (id)   => api.delete(`/equipment/${id}`),
  book:            (id, data) => api.post(`/equipment/${id}/book`, data),
  getMyBookings:   (p)    => api.get('/equipment/bookings/my', { params: p }),
  getReceived:     (p)    => api.get('/equipment/bookings/received', { params: p }),
  confirm:         (id)   => api.patch(`/equipment/bookings/${id}/confirm`),
  cancel:          (id, data) => api.patch(`/equipment/bookings/${id}/cancel`, data),
  complete:        (id, data) => api.patch(`/equipment/bookings/${id}/complete`, data),
}

// ─── Weather ──────────────────────────────────────────────────────────────
export const weatherAPI = {
  getCurrent:      (p)    => api.get('/weather/current', { params: p }),
  getForecast:     (p)    => api.get('/weather/forecast', { params: p }),
  getAlerts:       ()     => api.get('/weather/alerts'),
  markAlertRead:   (id)   => api.patch(`/weather/alerts/${id}/read`),
}

// ─── Notifications ────────────────────────────────────────────────────────
export const notificationAPI = {
  list:            (p)    => api.get('/notifications', { params: p }),
  markRead:        (id)   => api.patch(`/notifications/${id}/read`),
  markAllRead:     ()     => api.patch('/notifications/read-all'),
  delete:          (id)   => api.delete(`/notifications/${id}`),
}

// ─── Chat ─────────────────────────────────────────────────────────────────
export const chatAPI = {
  getHistory:      (room, p) => api.get(`/chat/${room}`, { params: p }),
  send:            (room, data) => api.post(`/chat/${room}`, data),
  deleteMsg:       (id)   => api.delete(`/chat/messages/${id}`),
}
