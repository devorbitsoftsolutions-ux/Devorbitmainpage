"use client";

import { useState } from "react";
import Link from "next/link";
import {
  FileText, Clock, CheckCircle, AlertCircle, Hourglass,
  Filter, ArrowRight, Download, Upload,
} from "lucide-react";

type Status = "Pending" | "Submitted" | "Graded";

interface Assignment {
  id: string;
  title: string;
  course: string;
  dueDate: string;
  status: Status;
  maxMarks: number;
}

const assignments: Assignment[] = [
  { id: "1", title: "HTML Portfolio Page", course: "Web Development", dueDate: "Jan 15, 2026", status: "Pending", maxMarks: 100 },
  { id: "2", title: "CSS Responsive Layout", course: "Web Development", dueDate: "Jan 20, 2026", status: "Pending", maxMarks: 100 },
  { id: "3", title: "JavaScript Calculator", course: "Web Development", dueDate: "Dec 10, 2025", status: "Submitted", maxMarks: 100 },
  { id: "4", title: "React Component Library", course: "Web Development", dueDate: "Nov 28, 2025", status: "Graded", maxMarks: 100 },
  { id: "5", title: "Python Data Analysis", course: "Data Science", dueDate: "Jan 18, 2026", status: "Pending", maxMarks: 100 },
  { id: "6", title: "SQL Database Design", course: "Data Science", dueDate: "Dec 5, 2025", status: "Submitted", maxMarks: 100 },
  { id: "7", title: "API Documentation", course: "Full Stack Bootcamp", dueDate: "Oct 15, 2025", status: "Graded", maxMarks: 100 },
  { id: "8", title: "Docker Container Setup", course: "Full Stack Bootcamp", dueDate: "Jan 25, 2026", status: "Pending", maxMarks: 100 },
];

const statusConfig: Record<Status, { label: string; style: string; icon: any }> = {
  Pending: { label: "Pending", style: "bg-yellow-50 dark:bg-yellow-500/10 text-yellow-600", icon: Hourglass },
  Submitted: { label: "Submitted", style: "bg-blue-50 dark:bg-blue-500/10 text-blue-600", icon: Upload },
  Graded: { label: "Graded", style: "bg-green-50 dark:bg-green-500/10 text-green-600", icon: CheckCircle },
};

const tabs = ["All", "Pending", "Submitted", "Graded"] as const;

export default function AssignmentsPage() {
  const [activeTab, setActiveTab] = useState<string>("All");

  const filtered = activeTab === "All" ? assignments : assignments.filter((a) => a.status === activeTab);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Assignments</h1>
          <p className="text-muted-foreground mt-1">Submit and track your assignments</p>
        </div>
        <div className="flex gap-2">
          <button className="px-3 py-2.5 rounded-xl border border-input bg-background text-sm hover:bg-muted transition-colors">
            <Filter className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-muted rounded-xl w-fit">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === tab
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab}
            {tab !== "All" && (
              <span className="ml-1.5 text-xs">
                ({assignments.filter((a) => a.status === tab).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Assignment List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((assignment) => {
          const config = statusConfig[assignment.status];
          const Icon = config.icon;
          return (
            <Link
              key={assignment.id}
              href={`/assignments/${assignment.id}`}
              className="card p-5 card-hover block"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-medium flex items-center gap-1 ${config.style}`}>
                  <Icon className="w-3 h-3" />
                  {config.label}
                </span>
              </div>
              <h3 className="font-semibold">{assignment.title}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{assignment.course}</p>
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-border text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Due: {assignment.dueDate}
                </span>
                <span>{assignment.maxMarks} marks</span>
              </div>
            </Link>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No {activeTab.toLowerCase()} assignments</p>
        </div>
      )}
    </div>
  );
}
