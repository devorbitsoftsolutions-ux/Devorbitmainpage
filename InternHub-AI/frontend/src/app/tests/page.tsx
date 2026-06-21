"use client";

import { useState } from "react";
import {
  FileCheck, Clock, AlertCircle, CheckCircle, XCircle,
  ArrowRight, Filter, Search, Timer,
} from "lucide-react";

type TestStatus = "not-started" | "in-progress" | "passed" | "failed";

interface Test {
  id: string;
  title: string;
  course: string;
  questions: number;
  duration: string;
  passingScore: number;
  status: TestStatus;
  score?: number;
}

const tests: Test[] = [
  { id: "1", title: "HTML & CSS Fundamentals Quiz", course: "Web Development", questions: 20, duration: "30 min", passingScore: 70, status: "passed", score: 88 },
  { id: "2", title: "JavaScript Basics Assessment", course: "Web Development", questions: 25, duration: "45 min", passingScore: 70, status: "passed", score: 92 },
  { id: "3", title: "React Component Test", course: "Web Development", questions: 15, duration: "25 min", passingScore: 75, status: "in-progress", score: 60 },
  { id: "4", title: "Python Data Structures", course: "Data Science", questions: 20, duration: "40 min", passingScore: 70, status: "not-started" },
  { id: "5", title: "SQL Query Mastery", course: "Data Science", questions: 18, duration: "35 min", passingScore: 75, status: "failed", score: 45 },
  { id: "6", title: "Machine Learning Concepts", course: "Data Science", questions: 30, duration: "60 min", passingScore: 80, status: "not-started" },
  { id: "7", title: "Docker & Containerization", course: "DevOps", questions: 15, duration: "30 min", passingScore: 70, status: "in-progress", score: 55 },
  { id: "8", title: "AWS Cloud Practitioner Prep", course: "Cloud Computing", questions: 40, duration: "90 min", passingScore: 70, status: "not-started" },
  { id: "9", title: "Full Stack Capstone Assessment", course: "Full Stack Bootcamp", questions: 50, duration: "120 min", passingScore: 75, status: "not-started" },
];

const statusConfig: Record<TestStatus, { label: string; icon: any; style: string }> = {
  "not-started": { label: "Not Started", icon: AlertCircle, style: "bg-slate-100 dark:bg-slate-800 text-slate-500" },
  "in-progress": { label: "In Progress", icon: Timer, style: "bg-blue-50 dark:bg-blue-500/10 text-blue-600" },
  "passed": { label: "Passed", icon: CheckCircle, style: "bg-green-50 dark:bg-green-500/10 text-green-600" },
  "failed": { label: "Failed", icon: XCircle, style: "bg-red-50 dark:bg-red-500/10 text-red-600" },
};

const tabs = ["All", "Not Started", "In Progress", "Passed", "Failed"];

export default function TestsPage() {
  const [activeTab, setActiveTab] = useState("All");

  const filtered = activeTab === "All"
    ? tests
    : tests.filter((t) => t.status === activeTab.toLowerCase().replace(" ", "-"));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tests & Assessments</h1>
          <p className="text-muted-foreground mt-1">Test your knowledge and track your scores</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search tests..."
              className="w-48 pl-10 pr-4 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <button className="p-2.5 rounded-xl border border-input bg-background hover:bg-muted transition-colors">
            <Filter className="w-4 h-4" />
          </button>
        </div>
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
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map((test) => {
          const config = statusConfig[test.status];
          const Icon = config.icon;
          return (
            <div key={test.id} className="card p-5 card-hover">
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <FileCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{test.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{test.course}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <FileCheck className="w-3 h-3" /> {test.questions} questions
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {test.duration}
                      </span>
                      <span>Pass: {test.passingScore}%</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {test.score !== undefined && (
                    <div className="text-right">
                      <p className={`text-lg font-bold ${
                        test.status === "passed" ? "text-green-600" : test.status === "failed" ? "text-red-600" : "text-primary"
                      }`}>
                        {test.score}%
                      </p>
                      <p className="text-[10px] text-muted-foreground">Score</p>
                    </div>
                  )}
                  <span className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1 ${config.style}`}>
                    <Icon className="w-3.5 h-3.5" />
                    {config.label}
                  </span>
                  {test.status === "not-started" && (
                    <button className="btn-primary">
                      Start Test <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                  {test.status === "in-progress" && (
                    <button className="btn-primary">
                      Continue <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                  {(test.status === "passed" || test.status === "failed") && (
                    <button className="btn-secondary">
                      Review
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <FileCheck className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No tests found</p>
        </div>
      )}
    </div>
  );
}
