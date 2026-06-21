"use client";

import {
  TrendingUp, Award, Clock, BookOpen,
  BarChart3, ArrowUpRight, ArrowDownRight,
} from "lucide-react";

const stats = [
  { label: "Completion Rate", value: "78%", change: "+5%", trend: "up", icon: Award, color: "bg-green-50 dark:bg-green-500/10 text-green-600" },
  { label: "Average Score", value: "85%", change: "+3%", trend: "up", icon: TrendingUp, color: "bg-blue-50 dark:bg-blue-500/10 text-blue-600" },
  { label: "Total Hours", value: "142h", change: "+12h", trend: "up", icon: Clock, color: "bg-purple-50 dark:bg-purple-500/10 text-purple-600" },
  { label: "Courses In Progress", value: "4", change: "-1", trend: "down", icon: BookOpen, color: "bg-orange-50 dark:bg-orange-500/10 text-orange-600" },
];

const weeklyActivity = [
  { day: "Mon", hours: 3.5 },
  { day: "Tue", hours: 4.2 },
  { day: "Wed", hours: 2.8 },
  { day: "Thu", hours: 5.1 },
  { day: "Fri", hours: 3.9 },
  { day: "Sat", hours: 1.5 },
  { day: "Sun", hours: 2.0 },
];

const courseBreakdown = [
  { name: "Web Development", progress: 75, color: "bg-blue-500" },
  { name: "Data Science", progress: 45, color: "bg-green-500" },
  { name: "DevOps", progress: 30, color: "bg-purple-500" },
  { name: "Cloud Computing", progress: 15, color: "bg-orange-500" },
];

const recentScores = [
  { test: "HTML & CSS Quiz", score: 92, max: 100 },
  { test: "JavaScript Basics", score: 78, max: 100 },
  { test: "React Components", score: 88, max: 100 },
  { test: "Python Data Structures", score: 65, max: 100 },
];

export default function AnalyticsPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Analytics</h1>
          <p className="text-muted-foreground mt-1">Track your learning performance and progress</p>
        </div>
        <select className="px-3 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring">
          <option>Last 7 Days</option>
          <option>Last 30 Days</option>
          <option>Last 3 Months</option>
          <option>All Time</option>
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                  <p className="text-3xl font-bold mt-1">{s.value}</p>
                  <div className={`flex items-center gap-0.5 text-xs mt-1 ${
                    s.trend === "up" ? "text-green-600" : "text-red-600"
                  }`}>
                    {s.trend === "up" ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                    {s.change}
                  </div>
                </div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${s.color}`}>
                  <Icon className="w-6 h-6" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Activity Chart */}
        <div className="lg:col-span-2 card p-0">
          <div className="p-5 border-b border-border">
            <h2 className="font-semibold">Weekly Activity</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Hours spent learning per day</p>
          </div>
          <div className="p-5">
            <div className="flex items-end justify-between gap-2 h-40">
              {weeklyActivity.map((day) => {
                const height = (day.hours / 5.1) * 100;
                return (
                  <div key={day.day} className="flex-1 flex flex-col items-center gap-2">
                    <span className="text-[10px] text-muted-foreground font-medium">{day.hours}h</span>
                    <div className="w-full bg-gradient-to-t from-primary/80 to-primary/30 rounded-lg transition-all duration-500" style={{ height: `${height}%` }} />
                    <span className="text-[10px] text-muted-foreground">{day.day}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Course Progress */}
        <div className="card p-0">
          <div className="p-5 border-b border-border">
            <h2 className="font-semibold">Course Progress</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Completion by course</p>
          </div>
          <div className="p-5 space-y-4">
            {courseBreakdown.map((c) => (
              <div key={c.name}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-medium">{c.name}</span>
                  <span className="text-muted-foreground">{c.progress}%</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${c.color}`} style={{ width: `${c.progress}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Scores */}
      <div className="card p-0">
        <div className="p-5 border-b border-border">
          <h2 className="font-semibold">Recent Test Scores</h2>
        </div>
        <div className="divide-y divide-border">
          {recentScores.map((s) => (
            <div key={s.test} className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
              <p className="text-sm font-medium">{s.test}</p>
              <div className="flex items-center gap-3">
                <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      (s.score / s.max) * 100 >= 80 ? "bg-green-500" :
                      (s.score / s.max) * 100 >= 60 ? "bg-yellow-500" : "bg-red-500"
                    }`}
                    style={{ width: `${(s.score / s.max) * 100}%` }}
                  />
                </div>
                <span className={`text-sm font-bold ${
                  (s.score / s.max) * 100 >= 80 ? "text-green-600" :
                  (s.score / s.max) * 100 >= 60 ? "text-yellow-600" : "text-red-600"
                }`}>
                  {s.score}/{s.max}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
