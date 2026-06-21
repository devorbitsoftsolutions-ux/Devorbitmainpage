"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Clock, Users, ChevronRight, Filter,
  CalendarDays, AlertCircle,
} from "lucide-react";

const activeProjects = [
  {
    id: "1",
    title: "Personal Portfolio Website",
    course: "Web Development",
    deadline: "Jan 20, 2026",
    progress: 65,
    team: [
      { name: "Alex Chen", avatar: "AC" },
      { name: "You", avatar: "JD" },
    ],
    tasks: { total: 12, completed: 8 },
  },
  {
    id: "2",
    title: "E-commerce API Design",
    course: "Full Stack Bootcamp",
    deadline: "Feb 5, 2026",
    progress: 40,
    team: [
      { name: "Sarah Kim", avatar: "SK" },
      { name: "You", avatar: "JD" },
      { name: "Mike Johnson", avatar: "MJ" },
    ],
    tasks: { total: 15, completed: 6 },
  },
  {
    id: "3",
    title: "Data Analysis Dashboard",
    course: "Data Science",
    deadline: "Feb 15, 2026",
    progress: 25,
    team: [
      { name: "You", avatar: "JD" },
      { name: "Lisa Wang", avatar: "LW" },
    ],
    tasks: { total: 10, completed: 2 },
  },
  {
    id: "4",
    title: "AI-Powered Chat Application",
    course: "AI & Machine Learning",
    deadline: "Mar 15, 2026",
    progress: 15,
    team: [
      { name: "You", avatar: "JD" },
    ],
    tasks: { total: 20, completed: 3 },
  },
  {
    id: "5",
    title: "Mobile Weather App",
    course: "Mobile Development",
    deadline: "Jan 10, 2026",
    progress: 80,
    team: [
      { name: "Emily Davis", avatar: "ED" },
      { name: "You", avatar: "JD" },
      { name: "James Wilson", avatar: "JW" },
    ],
    tasks: { total: 8, completed: 6 },
  },
  {
    id: "6",
    title: "React Component Library",
    course: "Web Development",
    deadline: "Feb 28, 2026",
    progress: 55,
    team: [
      { name: "You", avatar: "JD" },
      { name: "Anna Taylor", avatar: "AT" },
    ],
    tasks: { total: 14, completed: 8 },
  },
];

export default function ActiveProjectsPage() {
  const [sort, setSort] = useState("deadline");

  const sorted = [...activeProjects].sort((a, b) => {
    if (sort === "deadline") return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
    if (sort === "progress") return b.progress - a.progress;
    return 0;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Active Projects</h1>
          <p className="text-muted-foreground mt-1">Continue working on your in-progress projects</p>
        </div>
        <div className="flex gap-2">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="deadline">Sort by Deadline</option>
            <option value="progress">Sort by Progress</option>
          </select>
          <button className="p-2.5 rounded-xl border border-input bg-background hover:bg-muted transition-colors">
            <Filter className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sorted.map((project) => {
          const daysLeft = Math.ceil(
            (new Date(project.deadline).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
          );
          return (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              className="card p-5 card-hover block"
            >
              <div className="flex items-start justify-between mb-3">
                <span className="text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                  {project.course}
                </span>
                {daysLeft <= 7 && (
                  <span className="flex items-center gap-1 text-xs text-red-600 bg-red-50 dark:bg-red-500/10 px-2.5 py-1 rounded-full">
                    <AlertCircle className="w-3 h-3" />
                    {daysLeft}d left
                  </span>
                )}
              </div>

              <h3 className="font-semibold">{project.title}</h3>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                  <span>Progress</span>
                  <span>{project.progress}%</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between mt-4 pt-4 border-t border-border text-xs text-muted-foreground">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <CalendarDays className="w-3 h-3" /> {project.deadline}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {project.tasks.completed}/{project.tasks.total}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-primary" />
              </div>

              {/* Team Avatars */}
              <div className="flex items-center mt-3">
                <div className="flex -space-x-2">
                  {project.team.map((member, i) => (
                    <div
                      key={i}
                      title={member.name}
                      className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[9px] font-bold border-2 border-background"
                    >
                      {member.avatar}
                    </div>
                  ))}
                </div>
                <Users className="w-3 h-3 text-muted-foreground ml-2" />
                <span className="text-xs text-muted-foreground ml-1">{project.team.length}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
