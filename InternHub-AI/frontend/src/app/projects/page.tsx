"use client";

import Link from "next/link";
import {
  FolderKanban, Clock, CheckCircle, AlertCircle,
  Hourglass, Code2, Layout, Filter,
} from "lucide-react";

const projects = [
  { id: "1", title: "Personal Portfolio Website", type: "Mini" as const, course: "Web Development", dueDate: "Jan 20, 2026", status: "In Progress" as const },
  { id: "2", title: "E-commerce API Design", type: "Module" as const, course: "Full Stack Bootcamp", dueDate: "Feb 5, 2026", status: "Not Started" as const },
  { id: "3", title: "AI-Powered Chat Application", type: "Capstone" as const, course: "AI & Machine Learning", dueDate: "Mar 15, 2026", status: "Not Started" as const },
  { id: "4", title: "Data Visualization Dashboard", type: "Module" as const, course: "Data Science", dueDate: "Dec 20, 2025", status: "Submitted" as const },
  { id: "5", title: "React Component Library", type: "Mini" as const, course: "Web Development", dueDate: "Nov 30, 2025", status: "Approved" as const },
  { id: "6", title: "Mobile Weather App", type: "Mini" as const, course: "Mobile Development", dueDate: "Jan 10, 2026", status: "In Progress" as const },
  { id: "7", title: "Database Schema Optimizer", type: "Module" as const, course: "Data Science", dueDate: "Oct 25, 2025", status: "Approved" as const },
  { id: "8", title: "Full Stack Social Media Platform", type: "Capstone" as const, course: "Full Stack Bootcamp", dueDate: "Apr 1, 2026", status: "Not Started" as const },
];

const typeStyles: Record<string, string> = {
  Mini: "bg-blue-50 dark:bg-blue-500/10 text-blue-600",
  Module: "bg-purple-50 dark:bg-purple-500/10 text-purple-600",
  Capstone: "bg-amber-50 dark:bg-amber-500/10 text-amber-600",
};

const statusConfig: Record<string, { label: string; icon: any; style: string }> = {
  "Not Started": { label: "Not Started", icon: AlertCircle, style: "bg-slate-100 dark:bg-slate-800 text-slate-500" },
  "In Progress": { label: "In Progress", icon: Hourglass, style: "bg-blue-50 dark:bg-blue-500/10 text-blue-600" },
  "Submitted": { label: "Submitted", icon: Code2, style: "bg-purple-50 dark:bg-purple-500/10 text-purple-600" },
  "Approved": { label: "Approved", icon: CheckCircle, style: "bg-green-50 dark:bg-green-500/10 text-green-600" },
};

export default function ProjectsPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-muted-foreground mt-1">Manage your mini, module, and capstone projects</p>
        </div>
        <div className="flex gap-2">
          <select className="px-3 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            <option>All Types</option>
            <option>Mini</option>
            <option>Module</option>
            <option>Capstone</option>
          </select>
          <button className="px-3 py-2.5 rounded-xl border border-input bg-background text-sm hover:bg-muted transition-colors">
            <Filter className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Total Projects", value: projects.length, icon: FolderKanban, color: "text-primary" },
          { label: "In Progress", value: projects.filter((p) => p.status === "In Progress").length, icon: Hourglass, color: "text-blue-500" },
          { label: "Submitted", value: projects.filter((p) => p.status === "Submitted").length, icon: Code2, color: "text-purple-500" },
          { label: "Approved", value: projects.filter((p) => p.status === "Approved").length, icon: CheckCircle, color: "text-green-500" },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card p-4">
              <div className="flex items-center gap-3">
                <Icon className={`w-5 h-5 ${s.color}`} />
                <div>
                  <p className="text-2xl font-bold">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Project Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((project) => {
          const StatusIcon = statusConfig[project.status].icon;
          return (
            <div key={project.id} className="card p-5 card-hover">
              <div className="flex items-start justify-between mb-3">
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-medium ${typeStyles[project.type]}`}>
                  {project.type}
                </span>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-medium flex items-center gap-1 ${statusConfig[project.status].style}`}>
                  <StatusIcon className="w-3 h-3" />
                  {statusConfig[project.status].label}
                </span>
              </div>
              <h3 className="font-semibold">{project.title}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{project.course}</p>
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-border text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Due: {project.dueDate}
                </span>
                <Link
                  href={`/projects/${project.id}`}
                  className="text-primary font-medium hover:underline"
                >
                  View Details
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
