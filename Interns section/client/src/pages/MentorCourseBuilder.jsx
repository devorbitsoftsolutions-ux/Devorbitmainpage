import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { curriculumAPI } from '../api'
import CurriculumEditor from '../components/mentor/CurriculumEditor'
import { ArrowLeft, LogOut } from 'lucide-react'

export default function MentorCourseBuilder() {
  const { courseId } = useParams()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [course, setCourse] = useState(null)

  useEffect(() => {
    curriculumAPI.getMentorModules(courseId).then(() => {}).catch(() => {})
    fetch(`/api/courses/${courseId}`).then(r => r.json()).then(setCourse).catch(() => {})
  }, [courseId])

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => navigate('/mentor')} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><ArrowLeft size={18} /></button>
              <div>
                <h1 className="text-xl font-bold">Course Builder: {course?.title || courseId}</h1>
                <p className="text-sm text-gray-500">Create and manage modules, lessons, and activities</p>
              </div>
            </div>
            <button onClick={logout} className="text-sm text-gray-400 hover:text-red-500">Sign out</button>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
          <CurriculumEditor courseId={courseId} />
        </div>
      </div>
    </div>
  )
}
