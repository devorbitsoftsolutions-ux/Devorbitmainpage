import { useState, useEffect } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import DashboardTab from '../tabs/Dashboard'
import MyLearningTab from '../tabs/MyLearning'
import AssignmentsTab from '../tabs/Assignments'
import DiscussionTab from '../tabs/Discussion'
import CertificateTab from '../tabs/EarnCertificate'
import FeedbackTab from '../tabs/Feedback'
import { useMyCourses } from '../../hooks/useCurriculum'
import { useEnrollmentSync } from '../../hooks/useEnrollmentSync'

const tabs = {
  dashboard: DashboardTab,
  learning: MyLearningTab,
  assignments: AssignmentsTab,
  discussion: DiscussionTab,
  certificate: CertificateTab,
  feedback: FeedbackTab,
}

export default function Layout() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [activeCourseId, setActiveCourseId] = useState(null)
  const TabComponent = tabs[activeTab]
  const { data: courseData } = useMyCourses()

  useEnrollmentSync()

  const courses = courseData?.courses || []

  useEffect(() => {
    if (courses.length > 0 && !activeCourseId) {
      setActiveCourseId(courses[0].id)
    }
  }, [courses, activeCourseId])

  return (
    <div className="min-h-screen relative" style={{ background: 'var(--color-bg)' }}>
      {/* Ambient gradient orbs */}
      <div className="gradient-orb gradient-orb-1" />
      <div className="gradient-orb gradient-orb-2" />
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <Topbar tabName={activeTab} />
      <main className="ml-[60px] pt-16 p-6 w-full min-h-screen relative z-10">
        <TabComponent key={activeTab}
          onTabChange={setActiveTab}
          courses={courses}
          activeCourseId={activeCourseId}
          onCourseChange={setActiveCourseId}
        />
      </main>
    </div>
  )
}
