import api from './axios'

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  loginWithId: (data) => api.post('/auth/login-with-id', data),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  requestOtp: (data) => api.post('/auth/request-otp', data),
  verifyOtp: (data) => api.post('/auth/verify-otp', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  changePassword: (data) => api.post('/auth/change-password', data),
}

export const internAPI = {
  stats: (courseId) => api.get('/intern/stats', { params: { courseId } }),
  messages: () => api.get('/intern/messages'),
  certificate: (courseId) => api.get('/intern/certificate', { params: { courseId } }),
  downloadCert: (courseId) => api.get('/intern/certificate/download', { params: { courseId }, responseType: 'blob' }),
  submitProject: (data) => api.post('/intern/projects', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  quizAttempt: (data) => api.post('/intern/quiz-attempt', data),
  submitFeedback: (data) => api.post('/intern/feedback', data),
}

export const courseAPI = {
  myCourse: (courseId) => api.get('/courses/my', { params: { courseId } }),
  weeks: (courseId) => api.get(`/courses/${courseId}/weeks`),
  completeModule: (courseId, week) => api.post(`/courses/${courseId}/modules/${week}/complete`),
  upsertModule: (courseId, data) => api.put(`/courses/${courseId}/modules`, data),
}

export const discussionAPI = {
  list: (params) => api.get('/discussion/posts', { params }),
  create: (data) => api.post('/discussion/posts', data),
  vote: (id, data) => api.post(`/discussion/posts/${id}/vote`, data),
  reply: (id, data) => api.post(`/discussion/posts/${id}/replies`, data),
}

export const mentorAPI = {
  dashboard: () => api.get('/mentor/dashboard'),
  getInterns: (courseId) => api.get(`/mentor/${courseId}/interns`),
  searchInterns: (courseId, q) => api.get(`/mentor/${courseId}/interns/search`, { params: { q } }),
  uploadInterns: (courseId, csv) => api.post(`/mentor/${courseId}/interns/upload`, { csv }),
  approveIntern: (enrollmentId) => api.put(`/mentor/interns/${enrollmentId}/approve`),
  suspendIntern: (enrollmentId) => api.put(`/mentor/interns/${enrollmentId}/suspend`),
  reactivateIntern: (enrollmentId) => api.put(`/mentor/interns/${enrollmentId}/reactivate`),
  removeIntern: (enrollmentId) => api.delete(`/mentor/interns/${enrollmentId}/remove`),
  accessStatus: (courseId) => api.get(`/mentor/interns/${courseId}/access-status`),
  getBatches: () => api.get('/mentor/batches'),
  getCourses: () => api.get('/mentor/courses'),
}

export const certificateAPI = {
  getMy: (courseId) => api.get(`/certificates/my/${courseId}`),
  grantEligibility: (enrollmentId) => api.put(`/certificates/grant/${enrollmentId}`),
  revokeEligibility: (enrollmentId) => api.put(`/certificates/revoke/${enrollmentId}`),
  markIssued: (enrollmentId) => api.put(`/certificates/mark-issued/${enrollmentId}`),
  download: (courseId) => api.post(`/certificates/download/${courseId}`, {}, { responseType: 'blob' }),
  buy: (courseId) => api.post('/certificates/buy', { courseId }),
  verify: (certId) => api.get(`/certificates/verify/${certId}`),
}

export const certificateTemplateAPI = {
  list: () => api.get('/admin/certificate-templates'),
  get: (id) => api.get(`/admin/certificate-templates/${id}`),
  create: (data) => api.post('/admin/certificate-templates', data),
  update: (id, data) => api.put(`/admin/certificate-templates/${id}`, data),
  delete: (id) => api.delete(`/admin/certificate-templates/${id}`),
  activate: (id) => api.post(`/admin/certificate-templates/${id}/activate`),
  publish: (id) => api.post(`/admin/certificate-templates/${id}/publish`),
}

export const paymentAPI = {
  createCheckout: (courseId) => api.post('/payments/create-checkout', { courseId }),
}

export const notificationAPI = {
  list: () => api.get('/notifications'),
  markRead: () => api.patch('/notifications/mark-read'),
  create: (data) => api.post('/notifications', data),
}

export const chatAPI = {
  send: (data) => api.post('/ai/chat', data),
}

export const adminDashboardAPI = {
  stats: () => api.get('/admin/dashboard/stats'),
  users: (params) => api.get('/admin/dashboard/users', { params }),
  courses: () => api.get('/admin/dashboard/courses'),
  batches: () => api.get('/admin/dashboard/batches'),
  activity: () => api.get('/admin/dashboard/activity'),
  auditLogs: (params) => api.get('/admin/dashboard/audit-logs', { params }),
}

export const adminAPI = {
  // Batches
  batches: () => api.get('/admin/batches'),
  batch: (id) => api.get(`/admin/batches/${id}`),
  createBatch: (data) => api.post('/admin/batches', data),
  updateBatch: (id, data) => api.put(`/admin/batches/${id}`, data),
  deleteBatch: (id) => api.delete(`/admin/batches/${id}`),
  // Mentors
  mentors: () => api.get('/admin/mentors'),
  createMentor: (data) => api.post('/admin/mentors', data),
  updateMentor: (id, data) => api.put(`/admin/mentors/${id}`, data),
  deleteMentor: (id) => api.delete(`/admin/mentors/${id}`),
  assignMentorBatch: (data) => api.post('/admin/mentors/assign-batch', data),
  removeMentorBatch: (data) => api.post('/admin/mentors/remove-batch', data),
  resetMentorPassword: (data) => api.post('/admin/mentors/reset-password', data),
  // Interns
  interns: () => api.get('/admin/interns'),
  createIntern: (data) => api.post('/admin/interns', data),
  updateIntern: (id, data) => api.put(`/admin/interns/${id}`, data),
  deleteIntern: (id) => api.delete(`/admin/interns/${id}`),
  enrollIntern: (data) => api.post('/admin/interns/enroll', data),
  unenrollIntern: (data) => api.post('/admin/interns/unenroll', data),
  transferIntern: (data) => api.post('/admin/interns/transfer', data),
  resetInternPassword: (data) => api.post('/admin/interns/reset-password', data),
}

export const messageAPI = {
  conversation: (contactId) => api.get(`/messages/conversation/${contactId}`),
  send: (data) => api.post('/messages/send', data),
  sendVoice: (data) => api.post('/messages/send-voice', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  unreadCount: () => api.get('/messages/unread-count'),
  markRead: (contactId) => api.put(`/messages/read/${contactId}`),
}

export const analyticsAPI = {
  mentor: (mentorId) => api.get(`/analytics/mentor/${mentorId}`),
  course: (courseId) => api.get(`/analytics/course/${courseId}`),
  batch: (batchId) => api.get(`/analytics/batch/${batchId}`),
}

export const curriculumAPI = {
  // Student
  get: (courseId) => api.get(`/curriculum/${courseId}`),
  getWeek: (weekId) => api.get(`/curriculum/week/${weekId}`),
  progress: (courseId) => api.get(`/curriculum/${courseId}/progress`),
  resources: (courseId) => api.get(`/curriculum/${courseId}/resources`),

  // Mentor - Modules
  getMentorModules: (courseId) => api.get(`/curriculum/${courseId}/modules`),
  createModule: (courseId, data) => api.post(`/curriculum/${courseId}/modules`, data),
  updateModule: (moduleId, data) => api.put(`/curriculum/modules/${moduleId}`, data),
  deleteModule: (moduleId) => api.delete(`/curriculum/modules/${moduleId}`),
  reorderModules: (courseId, moduleIds) => api.put(`/curriculum/${courseId}/modules/reorder`, { moduleIds }),

  // Mentor - Weeks (within modules)
  getMentor: (courseId, moduleId) => api.get(`/curriculum/${courseId}/mentor`, { params: { moduleId } }),
  createWeek: (courseId, data) => api.post(`/curriculum/${courseId}/weeks`, data),
  updateWeek: (weekId, data) => api.put(`/curriculum/weeks/${weekId}`, data),
  deleteWeek: (weekId) => api.delete(`/curriculum/weeks/${weekId}`),
  reorderWeeks: (courseId, weekIds) => api.put(`/curriculum/${courseId}/weeks/reorder`, { weekIds }),

  createTopic: (weekId, data) => api.post(`/curriculum/weeks/${weekId}/topics`, data),
  updateTopic: (topicId, data) => api.put(`/curriculum/topics/${topicId}`, data),
  deleteTopic: (topicId) => api.delete(`/curriculum/topics/${topicId}`),
  reorderTopics: (weekId, topicIds) => api.put(`/curriculum/weeks/${weekId}/topics/reorder`, { topicIds }),

  // Daily Tasks
  createTask: (weekId, data) => api.post(`/curriculum/weeks/${weekId}/tasks`, data),
  updateTask: (taskId, data) => api.put(`/curriculum/tasks/${taskId}`, data),
  deleteTask: (taskId) => api.delete(`/curriculum/tasks/${taskId}`),
  submitTask: (taskId, data) => api.post(`/curriculum/tasks/${taskId}/submit`, data),
  reviewTask: (taskId, userId, data) => api.put(`/curriculum/tasks/${taskId}/review/${userId}`, data),

  // External Environments
  createExternalEnv: (weekId, data) => api.post(`/curriculum/weeks/${weekId}/environments`, data),
  updateExternalEnv: (envId, data) => api.put(`/curriculum/environments/${envId}`, data),
  deleteExternalEnv: (envId) => api.delete(`/curriculum/environments/${envId}`),

  // Progress & actions
  markComplete: (topicId) => api.post(`/curriculum/topics/${topicId}/complete`),
  getTopicProgress: (topicId) => api.get(`/curriculum/topics/${topicId}/progress`),
  saveNotes: (topicId, notes) => api.put(`/curriculum/topics/${topicId}/notes`, { notes }),
  trackVideoProgress: (topicId, data) => api.post(`/curriculum/topics/${topicId}/video-progress`, data),

  submitQuiz: (topicId, answers) => api.post(`/curriculum/topics/${topicId}/quiz`, { answers }),
  getAttempts: (topicId) => api.get(`/curriculum/topics/${topicId}/attempts`),
  submitAssignment: (topicId, data) => api.post(`/curriculum/topics/${topicId}/assignment`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
}
