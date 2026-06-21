"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle, Clock, AlertCircle, Hourglass,
  Eye, FileText, Filter,
} from "lucide-react";

type SubmissionStatus = "pending-review" | "approved" | "changes-requested";

interface SubmittedProject {
  id: string;
  title: string;
  course: string;
  submittedDate: string;
  status: SubmissionStatus;
  reviewer?: string;
  feedback?: string;
  type: string;
}

const submittedProjects: SubmittedProject[] = [
  { id: "1", title: "HTML Portfolio Page", course: "Web Development", submittedDate: "Dec 15, 2025", status: "approved", reviewer: "Sarah Kim", feedback: "Excellent work! Clean code and nice design.", type: "Mini" },
  { id: "2", title: "CSS Responsive Layout", course: "Web Development", submittedDate: "Dec 20, 2025", status: "approved", reviewer: "Sarah Kim", feedback: "Responsive design looks great on all screen sizes.", type: "Mini" },
  { id: "3", title: "JavaScript Calculator", course: "Web Development", submittedDate: "Jan 5, 2026", status: "changes-requested", reviewer: "Mike Johnson", feedback: "Please handle edge cases like division by zero and add input validation.", type: "Module" },
  { id: "4", title: "React Component Library", course: "Web Development", submittedDate: "Jan 8, 2026", status: "pending-review", type: "Module" },
  { id: "5", title: "Python Data Analysis", course: "Data Science", submittedDate: "Jan 10, 2026", status: "pending-review", type: "Module" },
  { id: "6", title: "SQL Database Design", course: "Data Science", submittedDate: "Jan 12, 2026", status: "approved", reviewer: "Lisa Wang", feedback: "Well-structured queries and good indexing strategy.", type: "Module" },
  { id: "7", title: "Full Stack Blog Platform", course: "Full Stack Bootcamp", submittedDate: "Jan 14, 2026", status: "changes-requested", reviewer: "Mike Johnson", feedback: "Authentication needs improvement. Please implement JWT refresh tokens.", type: "Capstone" },
  { id: "8", title: "REST API Documentation", course: "Full Stack Bootcamp", submittedDate: "Jan 16, 2026", status: "pending-review", type: "Mini" },
];

const statusConfig: Record<SubmissionStatus, { label: string; icon: any; style: string }> = {
  "pending-review": { label: "Pending Review", icon: Hourglass, style: "bg-yellow-50 dark:bg-yellow-500/10 text-yellow-600" },
  "approved": { label: "Approved", icon: CheckCircle, style: "bg-green-50 dark:bg-green-500/10 text-green-600" },
  "changes-requested": { label: "Changes Requested", icon: AlertCircle, style: "bg-red-50 dark:bg-red-500/10 text-red-600" },
};

const typeStyles: Record<string, string> = {
  Mini: "bg-blue-50 dark:bg-blue-500/10 text-blue-600",
  Module: "bg-purple-50 dark:bg-purple-500/10 text-purple-600",
  Capstone: "bg-amber-50 dark:bg-amber-500/10 text-amber-600",
};

const tabs = ["All", "Pending Review", "Approved", "Changes Requested"];

export default function SubmittedProjectsPage() {
  const [activeTab, setActiveTab] = useState("All");

  const filtered = activeTab === "All"
    ? submittedProjects
    : submittedProjects.filter((p) => {
        const label = statusConfig[p.status].label;
        return label === activeTab;
      });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Submitted Projects</h1>
          <p className="text-muted-foreground mt-1">Track the status of your submitted work</p>
        </div>
        <button className="p-2.5 rounded-xl border border-input bg-background hover:bg-muted transition-colors">
          <Filter className="w-4 h-4" />
        </button>
      </div>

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
                ({submittedProjects.filter((p) => statusConfig[p.status].label === tab).length})
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((project) => {
          const config = statusConfig[project.status];
          const StatusIcon = config.icon;
          return (
            <div key={project.id} className="card p-5 card-hover">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold">{project.title}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${typeStyles[project.type]}`}>
                        {project.type}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">{project.course}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Submitted: {project.submittedDate}
                      </span>
                      {project.reviewer && (
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3" /> Reviewed by: {project.reviewer}
                        </span>
                      )}
                    </div>
                    {project.feedback && (
                      <div className="mt-3 p-3 bg-muted rounded-xl text-sm">
                        <p className="text-xs font-medium text-muted-foreground mb-1">Feedback:</p>
                        <p className="text-xs">{project.feedback}</p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <span className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1 ${config.style}`}>
                    <StatusIcon className="w-3.5 h-3.5" />
                    {config.label}
                  </span>
                  {project.status === "changes-requested" && (
                    <Link href={`/projects/${project.id}`} className="btn-primary text-xs px-3 py-1.5">
                      Revise
                    </Link>
                  )}
                  <Link href={`/projects/${project.id}`} className="btn-secondary text-xs px-3 py-1.5">
                    View Details
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No submitted projects found</p>
        </div>
      )}
    </div>
  );
}
