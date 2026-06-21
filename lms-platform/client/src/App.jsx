import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Layout from './components/layout/Layout'
import MentorDashboard from './pages/MentorDashboard'
import MentorBatchWorkspace from './pages/MentorBatchWorkspace'
import MentorCourseBuilder from './pages/MentorCourseBuilder'
import MentorAssignments from './pages/MentorAssignments'
import MentorDiscussionRoom from './pages/MentorDiscussionRoom'
import MentorAnnouncements from './pages/MentorAnnouncements'
import AdminDashboard from './pages/AdminDashboard'
import AdminCertificateTemplates from './pages/AdminCertificateTemplates'
import ModuleDetail from './pages/ModuleDetail'
import VideoContentPage from './pages/content/VideoContentPage'
import TheoryContentPage from './pages/content/TheoryContentPage'
import QuizPage from './pages/content/QuizPage'
import AssignmentPage from './pages/content/AssignmentPage'
import LabLauncherPage from './pages/content/LabLauncherPage'
import CertificateVerify from './pages/CertificateVerify'
import Login from './pages/Login'
import Loading from './components/common/Loading'
import AIChat from './components/chat/AIChat'

function ProtectedRoute({ children, allowedRole }) {
  const { user, loading } = useAuth()
  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" />
  if (allowedRole && user.role !== allowedRole) return <Navigate to={user.role === 'mentor' ? '/mentor' : user.role === 'admin' ? '/admin' : '/login'} />
  return children
}

export default function App() {
  const { user, loading } = useAuth()

  if (loading) return <Loading />

  return (
    <>
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'mentor' ? '/mentor' : user.role === 'admin' ? '/admin' : '/'} /> : <Login />} />

      {/* Mentor routes */}
      <Route path="/mentor" element={user?.role === 'mentor' ? <MentorDashboard /> : <Navigate to="/login" />} />
      <Route path="/mentor/batches/:batchId" element={user?.role === 'mentor' ? <MentorBatchWorkspace /> : <Navigate to="/login" />} />
      <Route path="/mentor/courses/:courseId/builder" element={user?.role === 'mentor' ? <MentorCourseBuilder /> : <Navigate to="/login" />} />
      <Route path="/mentor/courses/:courseId/assignments" element={user?.role === 'mentor' ? <MentorAssignments /> : <Navigate to="/login" />} />
      <Route path="/mentor/batches/:batchId/discussion" element={user?.role === 'mentor' ? <MentorDiscussionRoom /> : <Navigate to="/login" />} />
      <Route path="/mentor/batches/:batchId/announcements" element={user?.role === 'mentor' ? <MentorAnnouncements /> : <Navigate to="/login" />} />

      {/* Admin routes */}
      <Route path="/admin" element={user?.role === 'admin' ? <AdminDashboard /> : <Navigate to="/login" />} />
      <Route path="/admin/certificate-templates" element={user?.role === 'admin' ? <AdminCertificateTemplates /> : <Navigate to="/login" />} />

      {/* Intern routes */}
      <Route path="/verify/:certId" element={<CertificateVerify />} />
      <Route path="/module/:weekId" element={<ProtectedRoute allowedRole="intern"><ModuleDetail /></ProtectedRoute>} />
      <Route path="/modules/:weekId/videos/:topicId" element={<ProtectedRoute allowedRole="intern"><VideoContentPage /></ProtectedRoute>} />
      <Route path="/modules/:weekId/theory/:topicId" element={<ProtectedRoute allowedRole="intern"><TheoryContentPage /></ProtectedRoute>} />
      <Route path="/modules/:weekId/quizzes/:topicId" element={<ProtectedRoute allowedRole="intern"><QuizPage /></ProtectedRoute>} />
      <Route path="/modules/:weekId/assignments/:topicId" element={<ProtectedRoute allowedRole="intern"><AssignmentPage /></ProtectedRoute>} />
      <Route path="/modules/:weekId/labs/:topicId" element={<ProtectedRoute allowedRole="intern"><LabLauncherPage /></ProtectedRoute>} />
      <Route path="/*" element={<ProtectedRoute allowedRole="intern"><Layout /></ProtectedRoute>} />
    </Routes>
    {user && <AIChat />}
    </>
  )
}
