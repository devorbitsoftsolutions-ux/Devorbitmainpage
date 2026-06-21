"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookOpen, Users, Award, TrendingUp, Clock, CheckCircle,
  AlertCircle, ArrowUpRight, GraduationCap, Brain, BarChart3,
} from "lucide-react";

const stats = [
  { label: "Active Interns", value: "1,247", change: "+12%", icon: Users, color: "blue" },
  { label: "Courses", value: "24", change: "+3", icon: BookOpen, color: "indigo" },
  { label: "Completion Rate", value: "78%", change: "+5%", icon: CheckCircle, color: "green" },
  { label: "Certificates", value: "892", change: "+48", icon: Award, color: "purple" },
];

const recentActivity = [
  { type: "submission", user: "Alex Chen", action: "submitted", target: "Module 3 Project", time: "5m ago" },
  { type: "quiz", user: "Sarah Kim", action: "completed", target: "JavaScript Quiz (92%)", time: "12m ago" },
  { type: "certificate", user: "John Doe", action: "earned", target: "Web Development Certificate", time: "1h ago" },
  { type: "review", user: "Mentor Lisa", action: "reviewed", target: "API Design Assignment", time: "2h ago" },
  { type: "enrollment", user: "Mike Ross", action: "enrolled in", target: "Full Stack Bootcamp", time: "3h ago" },
];

const coursePerformance = [
  { name: "Web Development", enrolled: 342, completed: 256, rate: 75 },
  { name: "Data Science", enrolled: 198, completed: 142, rate: 72 },
  { name: "Full Stack Bootcamp", enrolled: 156, completed: 98, rate: 63 },
  { name: "AI/ML", enrolled: 89, completed: 67, rate: 75 },
  { name: "Mobile Development", enrolled: 124, completed: 78, rate: 63 },
];

export default function AdminDashboard() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground mt-1">Platform overview and performance metrics</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/analytics" className="btn-secondary">
            <BarChart3 className="w-4 h-4" /> Full Analytics
          </Link>
          <Link href="/courses/new" className="btn-primary">
            <GraduationCap className="w-4 h-4" /> New Course
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card p-5 card-hover">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                  <p className="text-3xl font-bold mt-1">{s.value}</p>
                  <p className="text-xs text-green-600 mt-1">{s.change} this month</p>
                </div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-${s.color}-50 dark:bg-${s.color}-500/10 text-${s.color}-600`}>
                  <Icon className="w-6 h-6" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Course Performance */}
        <div className="lg:col-span-2 card p-0">
          <div className="p-5 border-b border-border">
            <h2 className="font-semibold">Course Performance</h2>
          </div>
          <div className="divide-y divide-border">
            {coursePerformance.map((c) => (
              <div key={c.name} className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
                <div className="flex-1">
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.enrolled} enrolled · {c.completed} completed</p>
                  <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden max-w-xs">
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${c.rate}%` }} />
                  </div>
                </div>
                <div className="text-right ml-4">
                  <p className="text-sm font-semibold text-primary">{c.rate}%</p>
                  <p className="text-xs text-muted-foreground">completion</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card p-0">
          <div className="p-5 border-b border-border">
            <h2 className="font-semibold">Recent Activity</h2>
          </div>
          <div className="divide-y divide-border">
            {recentActivity.map((a, i) => (
              <div key={i} className="p-4 hover:bg-muted/50 transition-colors">
                <div className="flex items-start gap-3">
                  <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${
                    a.type === "submission" ? "bg-blue-500" :
                    a.type === "quiz" ? "bg-green-500" :
                    a.type === "certificate" ? "bg-purple-500" :
                    a.type === "review" ? "bg-orange-500" : "bg-slate-500"
                  }`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">
                      <span className="font-medium">{a.user}</span>
                      {" "}{a.action}{" "}
                      <span className="text-primary">{a.target}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">{a.time}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="p-3 border-t border-border">
            <Link href="/analytics" className="block text-center text-xs text-primary font-medium">
              View all activity
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
