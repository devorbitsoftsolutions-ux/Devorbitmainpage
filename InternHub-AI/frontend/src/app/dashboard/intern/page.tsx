"use client";

import Link from "next/link";
import {
  BookOpen, Clock, CheckCircle, Trophy, Flame, TrendingUp,
  PlayCircle, Brain, ArrowRight, BarChart3,
} from "lucide-react";

const enrolledCourses = [
  { id: "1", title: "Web Development", progress: 65, mentor: "John Mentor", nextLesson: "Advanced React Patterns", dueIn: "2 days" },
  { id: "2", title: "Data Science Fundamentals", progress: 30, mentor: "Sarah Mentor", nextLesson: "Python for Data Analysis", dueIn: "5 days" },
  { id: "3", title: "Full Stack Bootcamp", progress: 80, mentor: "Mike Mentor", nextLesson: "Database Design", dueIn: "1 day" },
];

const upcomingTasks = [
  { title: "Quiz: JavaScript Basics", course: "Web Development", due: "Today 11:59 PM", priority: "high" },
  { title: "Submit Module 3 Project", course: "Full Stack Bootcamp", due: "Tomorrow 11:59 PM", priority: "high" },
  { title: "Assignment: Data Cleaning", course: "Data Science", due: "Fri 14th", priority: "medium" },
];

const achievements = [
  { name: "Quick Starter", icon: "🚀", earned: true },
  { name: "First Quiz Pass", icon: "✅", earned: true },
  { name: "Streak 7 Days", icon: "🔥", earned: true },
  { name: "Project Master", icon: "🏆", earned: false },
  { name: "Top Performer", icon: "⭐", earned: false },
];

export default function InternDashboard() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome */}
      <div className="card bg-gradient-to-r from-blue-500 to-indigo-600 text-white p-6 border-0">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold">Welcome back, Intern! 👋</h1>
            <p className="text-blue-100 mt-1">Continue where you left off</p>
            <div className="flex items-center gap-4 mt-4">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-yellow-300" />
                <span className="text-sm">5 day streak</span>
              </div>
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4 text-yellow-300" />
                <span className="text-sm">1,250 XP</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-green-300" />
                <span className="text-sm">Top 15%</span>
              </div>
            </div>
          </div>
          <Link href="/ai-tutor" className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-xl text-sm font-medium backdrop-blur-sm transition-all">
            <Brain className="w-4 h-4" /> AI Tutor
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* My Courses */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">My Courses</h2>
            <Link href="/courses" className="text-sm text-primary font-medium">View All</Link>
          </div>
          {enrolledCourses.map((course) => (
            <Link key={course.id} href={`/courses/${course.id}`} className="card p-4 card-hover block">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-primary" />
                    <h3 className="font-semibold">{course.title}</h3>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">Mentor: {course.mentor}</p>
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                      <span>Progress</span>
                      <span>{course.progress}%</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${course.progress}%` }} />
                    </div>
                  </div>
                  <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><PlayCircle className="w-3 h-3" /> {course.nextLesson}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Due: {course.dueIn}</span>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-muted-foreground shrink-0" />
              </div>
            </Link>
          ))}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Upcoming Tasks */}
          <div className="card p-0">
            <div className="p-4 border-b border-border">
              <h3 className="font-semibold text-sm">Upcoming Tasks</h3>
            </div>
            <div className="divide-y divide-border">
              {upcomingTasks.map((task, i) => (
                <div key={i} className="p-4 hover:bg-muted/50 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 ${task.priority === "high" ? "bg-red-500" : "bg-yellow-500"}`} />
                    <div>
                      <p className="text-sm font-medium">{task.title}</p>
                      <p className="text-xs text-muted-foreground">{task.course}</p>
                      <p className="text-xs text-red-500 mt-1">{task.due}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Achievements */}
          <div className="card p-4">
            <h3 className="font-semibold text-sm mb-3">Recent Achievements</h3>
            <div className="flex flex-wrap gap-2">
              {achievements.map((a) => (
                <div key={a.name} className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 ${
                  a.earned ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                }`}>
                  <span>{a.icon}</span>
                  {a.name}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
