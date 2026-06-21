"use client";

import Link from "next/link";
import {
  BookOpen, Clock, FileText, ChevronRight,
  Layers,
} from "lucide-react";

const modules = [
  { id: "1", title: "Introduction to Web Development", course: "Web Development", lessons: 12, duration: "8h 30m", icon: BookOpen, color: "blue" },
  { id: "2", title: "HTML & CSS Fundamentals", course: "Web Development", lessons: 10, duration: "6h 15m", icon: FileText, color: "indigo" },
  { id: "3", title: "JavaScript Essentials", course: "Web Development", lessons: 15, duration: "10h", icon: FileText, color: "yellow" },
  { id: "4", title: "React & Modern Frontend", course: "Web Development", lessons: 18, duration: "14h", icon: Layers, color: "cyan" },
  { id: "5", title: "Python Programming Basics", course: "Data Science", lessons: 14, duration: "9h 45m", icon: BookOpen, color: "green" },
  { id: "6", title: "Data Analysis with Pandas", course: "Data Science", lessons: 10, duration: "7h 20m", icon: FileText, color: "emerald" },
  { id: "7", title: "Machine Learning Fundamentals", course: "Data Science", lessons: 20, duration: "16h", icon: Layers, color: "purple" },
  { id: "8", title: "Deep Learning & Neural Networks", course: "AI/ML", lessons: 16, duration: "12h", icon: Layers, color: "violet" },
  { id: "9", title: "AWS Cloud Architecture", course: "Cloud Computing", lessons: 12, duration: "8h", icon: BookOpen, color: "orange" },
  { id: "10", title: "Docker & Kubernetes", course: "DevOps", lessons: 14, duration: "10h 30m", icon: Layers, color: "sky" },
  { id: "11", title: "Database Design & SQL", course: "Data Science", lessons: 11, duration: "7h", icon: FileText, color: "teal" },
  { id: "12", title: "Mobile App Development", course: "Mobile Development", lessons: 16, duration: "12h 15m", icon: BookOpen, color: "rose" },
];

const colorMap: Record<string, string> = {
  blue: "bg-blue-50 dark:bg-blue-500/10 text-blue-600",
  indigo: "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600",
  yellow: "bg-yellow-50 dark:bg-yellow-500/10 text-yellow-600",
  cyan: "bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600",
  green: "bg-green-50 dark:bg-green-500/10 text-green-600",
  emerald: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600",
  purple: "bg-purple-50 dark:bg-purple-500/10 text-purple-600",
  violet: "bg-violet-50 dark:bg-violet-500/10 text-violet-600",
  orange: "bg-orange-50 dark:bg-orange-500/10 text-orange-600",
  sky: "bg-sky-50 dark:bg-sky-500/10 text-sky-600",
  teal: "bg-teal-50 dark:bg-teal-500/10 text-teal-600",
  rose: "bg-rose-50 dark:bg-rose-500/10 text-rose-600",
};

export default function ModulesPage() {
  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">All Modules</h1>
          <p className="text-muted-foreground mt-1">Browse through course modules and start learning</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {modules.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link
              key={mod.id}
              href={`/courses/${mod.id}/learn`}
              className="card p-5 card-hover group"
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${colorMap[mod.color]}`}>
                <Icon className="w-6 h-6" />
              </div>
              <h3 className="font-semibold group-hover:text-primary transition-colors">{mod.title}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{mod.course}</p>
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <FileText className="w-3 h-3" /> {mod.lessons} lessons
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {mod.duration}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
