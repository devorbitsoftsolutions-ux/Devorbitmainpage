"use client";

import Link from "next/link";
import {
  Clock, HelpCircle, Target, ArrowRight, Filter,
} from "lucide-react";

const quizzes = [
  { id: "1", title: "JavaScript Fundamentals", module: "JavaScript Basics", timeLimit: 30, passingScore: 70, questions: 15, status: "Not Started" as const },
  { id: "2", title: "React Component Lifecycle", module: "React Fundamentals", timeLimit: 45, passingScore: 75, questions: 20, status: "In Progress" as const },
  { id: "3", title: "CSS Grid & Flexbox", module: "HTML & CSS", timeLimit: 20, passingScore: 80, questions: 10, status: "Passed" as const },
  { id: "4", title: "Data Structures", module: "Computer Science", timeLimit: 60, passingScore: 70, questions: 25, status: "Failed" as const },
  { id: "5", title: "Async JavaScript", module: "Advanced JS", timeLimit: 30, passingScore: 75, questions: 12, status: "Not Started" as const },
  { id: "6", title: "TypeScript Basics", module: "TypeScript", timeLimit: 25, passingScore: 70, questions: 15, status: "In Progress" as const },
  { id: "7", title: "Node.js & Express", module: "Backend Development", timeLimit: 40, passingScore: 80, questions: 18, status: "Passed" as const },
  { id: "8", title: "Database Design", module: "Databases", timeLimit: 35, passingScore: 65, questions: 14, status: "Not Started" as const },
];

const statusStyles: Record<string, string> = {
  "Not Started": "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400",
  "In Progress": "bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400",
  "Passed": "bg-green-50 dark:bg-green-500/10 text-green-600 dark:text-green-400",
  "Failed": "bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400",
};

export default function QuizzesPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Quizzes</h1>
          <p className="text-muted-foreground mt-1">Test your knowledge and track your progress</p>
        </div>
        <div className="flex gap-2">
          <select className="px-3 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring">
            <option>All Modules</option>
            <option>JavaScript Basics</option>
            <option>React Fundamentals</option>
            <option>HTML & CSS</option>
          </select>
          <button className="px-3 py-2.5 rounded-xl border border-input bg-background text-sm hover:bg-muted transition-colors">
            <Filter className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Quiz Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {quizzes.map((quiz) => (
          <div key={quiz.id} className="card p-5 card-hover">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <HelpCircle className="w-5 h-5" />
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-medium ${statusStyles[quiz.status]}`}>
                {quiz.status}
              </span>
            </div>
            <h3 className="font-semibold">{quiz.title}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{quiz.module}</p>
            <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" /> {quiz.timeLimit} min
              </span>
              <span className="flex items-center gap-1">
                <HelpCircle className="w-3 h-3" /> {quiz.questions} questions
              </span>
              <span className="flex items-center gap-1">
                <Target className="w-3 h-3" /> {quiz.passingScore}% pass
              </span>
            </div>
            <div className="mt-4 pt-4 border-t border-border">
              <Link
                href={`/quizzes/${quiz.id}`}
                className="btn-primary w-full justify-center"
              >
                {quiz.status === "Not Started" ? "Start Quiz" : quiz.status === "In Progress" ? "Continue" : "Review"}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
