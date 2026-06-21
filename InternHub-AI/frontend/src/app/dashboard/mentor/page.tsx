"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookOpen, Users, Clock, CheckCircle, Star, MessageSquare,
  ArrowUpRight, Bell, Calendar,
} from "lucide-react";

export default function MentorDashboard() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Mentor Dashboard</h1>
        <p className="text-muted-foreground mt-1">Manage your courses and review submissions</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Active Interns", value: "38", icon: Users, color: "blue" },
          { label: "Pending Reviews", value: "12", icon: Clock, color: "orange" },
          { label: "Avg Score", value: "84%", icon: Star, color: "yellow" },
          { label: "My Courses", value: "4", icon: BookOpen, color: "green" },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card p-5 card-hover">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                  <p className="text-2xl font-bold mt-1">{s.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-${s.color}-50 text-${s.color}-600`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Submissions to Review */}
        <div className="card p-0">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <h2 className="font-semibold">Pending Reviews</h2>
            <Link href="/assignments" className="text-sm text-primary font-medium">View All</Link>
          </div>
          <div className="divide-y divide-border">
            {[
              { name: "Alex Chen", project: "Module 3 - API Design", submitted: "2h ago" },
              { name: "Sarah Kim", project: "Week 4 Assignment", submitted: "4h ago" },
              { name: "John Doe", project: "Capstone Project Draft", submitted: "1d ago" },
              { name: "Mike Ross", project: "Database Design Lab", submitted: "1d ago" },
            ].map((item, i) => (
              <div key={i} className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center">
                    {item.name.split(" ").map(n => n[0]).join("")}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">{item.project}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">{item.submitted}</span>
                  <Link href="#" className="text-sm text-primary font-medium">Review</Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Schedule */}
        <div className="card p-0">
          <div className="p-5 border-b border-border flex items-center justify-between">
            <h2 className="font-semibold">Upcoming</h2>
            <Link href="/live" className="text-sm text-primary font-medium">Schedule</Link>
          </div>
          <div className="divide-y divide-border">
            {[
              { title: "Live Q&A Session", course: "Web Development", time: "Today 3:00 PM", type: "live" },
              { title: "Code Review Workshop", course: "Full Stack Bootcamp", time: "Tomorrow 10:00 AM", type: "workshop" },
              { title: "Module 4 Release", course: "Data Science", time: "Fri 14th", type: "release" },
              { title: "1:1 Mentoring", course: "Alex Chen", time: "Fri 14th 2:00 PM", type: "meeting" },
            ].map((item, i) => (
              <div key={i} className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                    item.type === "live" ? "bg-red-50 text-red-500" :
                    item.type === "workshop" ? "bg-blue-50 text-blue-500" :
                    item.type === "release" ? "bg-green-50 text-green-500" :
                    "bg-purple-50 text-purple-500"
                  }`}>
                    {item.type === "live" ? "🎙" : item.type === "workshop" ? "💻" : item.type === "release" ? "🚀" : "📅"}
                  </div>
                  <div>
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.course}</p>
                  </div>
                </div>
                <span className="text-xs text-muted-foreground">{item.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
