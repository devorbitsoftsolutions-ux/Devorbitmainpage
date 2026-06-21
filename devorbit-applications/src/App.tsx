import { Routes, Route } from 'react-router-dom'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import FormBuilder from './pages/FormBuilder'
import Applications from './pages/Applications'
import ApplicationDetail from './pages/ApplicationDetail'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/admin" element={<Dashboard />} />
      <Route path="/admin/form-builder" element={<FormBuilder />} />
      <Route path="/admin/applications" element={<Applications />} />
      <Route path="/admin/applications/:id" element={<ApplicationDetail />} />
    </Routes>
  )
}
