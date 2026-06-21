"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Search, Clock, CheckCircle, Circle, Play,
  FileText, Code2, Video, BookOpen, Filter,
} from "lucide-react";

type LessonType = "video" | "reading" | "coding" | "quiz";
type Status = "completed" | "in-progress" | "locked";

interface Lesson {
  id: string;
  title: string;
  course: string;
  module: string;
  type: LessonType;
  duration: string;
  status: Status;
}

const lessons: Lesson[] = [
  { id: "1", title: "Introduction to HTML Structure", course: "Web Development", module: "HTML & CSS Fundamentals", type: "video", duration: "15:30", status: "completed" },
  { id: "2", title: "CSS Box Model Deep Dive", course: "Web Development", module: "HTML & CSS Fundamentals", type: "video", duration: "22:15", status: "completed" },
  { id: "3", title: "Flexbox Layout Practice", course: "Web Development", module: "HTML & CSS Fundamentals", type: "coding", duration: "45:00", status: "completed" },
  { id: "4", title: "JavaScript Variables & Data Types", course: "Web Development", module: "JavaScript Essentials", type: "video", duration: "18:45", status: "in-progress" },
  { id: "5", title: "Functions and Scope", course: "Web Development", module: "JavaScript Essentials", type: "reading", duration: "25:00", status: "in-progress" },
  { id: "6", title: "DOM Manipulation", course: "Web Development", module: "JavaScript Essentials", type: "video", duration: "30:00", status: "locked" },
  { id: "7", title: "Python Lists and Dictionaries", course: "Data Science", module: "Python Programming Basics", type: "video", duration: "20:10", status: "completed" },
  { id: "8", title: "Pandas DataFrame Operations", course: "Data Science", module: "Data Analysis with Pandas", type: "coding", duration: "35:00", status: "in-progress" },
  { id: "9", title: "Introduction to Machine Learning", course: "Data Science", module: "Machine Learning Fundamentals", type: "reading", duration: "40:00", status: "locked" },
  { id: "10", title: "React Component Lifecycle", course: "Web Development", module: "React & Modern Frontend", type: "video", duration: "28:30", status: "locked" },
  { id: "11", title: "Docker Container Basics", course: "DevOps", module: "Docker & Kubernetes", type: "video", duration: "25:00", status: "in-progress" },
  { id: "12", title: "SQL Joins and Subqueries", course: "Data Science", module: "Database Design & SQL", type: "quiz", duration: "15:00", status: "locked" },
];

const typeIcons: Record<LessonType, any> = {
  video: Video,
  reading: BookOpen,
  coding: Code2,
  quiz: FileText,
};

const typeStyles: Record<LessonType, string> = {
  video: "bg-blue-50 dark:bg-blue-500/10 text-blue-600",
  reading: "bg-purple-50 dark:bg-purple-500/10 text-purple-600",
  coding: "bg-green-50 dark:bg-green-500/10 text-green-600",
  quiz: "bg-orange-50 dark:bg-orange-500/10 text-orange-600",
};

const typeLabels: Record<LessonType, string> = {
  video: "Video",
  reading: "Reading",
  coding: "Coding",
  quiz: "Quiz",
};

const statusIcons: Record<Status, any> = {
  completed: CheckCircle,
  "in-progress": Play,
  locked: Circle,
};

const statusColors: Record<Status, string> = {
  completed: "text-green-500",
  "in-progress": "text-primary",
  locked: "text-muted-foreground",
};

export default function LessonsPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 6;

  const filtered = lessons
    .filter((l) => l.title.toLowerCase().includes(search.toLowerCase()))
    .filter((l) => filter === "all" || l.type === filter || l.status === filter);

  const totalPages = Math.ceil(filtered.length / perPage);
  const paginated = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">All Lessons</h1>
          <p className="text-muted-foreground mt-1">Browse and track your learning progress</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
            placeholder="Search lessons..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <select
          value={filter}
          onChange={(e) => { setFilter(e.target.value); setCurrentPage(1); }}
          className="px-3 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">All</option>
          <option value="video">Video</option>
          <option value="reading">Reading</option>
          <option value="coding">Coding</option>
          <option value="quiz">Quiz</option>
          <option value="completed">Completed</option>
          <option value="in-progress">In Progress</option>
          <option value="locked">Locked</option>
        </select>
        <button className="p-2.5 rounded-xl border border-input bg-background hover:bg-muted transition-colors">
          <Filter className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {paginated.map((lesson) => {
          const TypeIcon = typeIcons[lesson.type];
          const StatusIcon = statusIcons[lesson.status];
          return (
            <Link
              key={lesson.id}
              href={`/lessons/${lesson.id}`}
              className={`card p-5 card-hover block ${lesson.status === "locked" ? "opacity-60 pointer-events-none" : ""}`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className={`px-2.5 py-1 rounded-full text-[10px] font-medium flex items-center gap-1 ${typeStyles[lesson.type]}`}>
                  <TypeIcon className="w-3 h-3" />
                  {typeLabels[lesson.type]}
                </div>
                <StatusIcon className={`w-5 h-5 ${statusColors[lesson.status]}`} />
              </div>
              <h3 className="font-semibold">{lesson.title}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{lesson.course} · {lesson.module}</p>
              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                <span>{lesson.duration}</span>
                <span className="ml-auto capitalize">{lesson.status.replace("-", " ")}</span>
              </div>
            </Link>
          );
        })}
      </div>

      {paginated.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No lessons found</p>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="btn-secondary"
          >
            Previous
          </button>
          {Array.from({ length: totalPages }, (_, i) => (
            <button
              key={i + 1}
              onClick={() => setCurrentPage(i + 1)}
              className={`w-9 h-9 rounded-xl text-sm font-medium transition-colors ${
                currentPage === i + 1
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {i + 1}
            </button>
          ))}
          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="btn-secondary"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
