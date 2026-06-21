"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app";
import {
  LayoutDashboard, BookOpen, Layers, FileText, HelpCircle, FileCheck,
  FolderKanban, Download, MessageSquare, Mail, Award, Medal,
  Users, BarChart3, Settings, ChevronLeft, GraduationCap,
  Brain, Video, Code2, Gamepad2,
} from "lucide-react";

const navigation = [
  { section: "Main", items: [
    { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  ]},
  { section: "Learning", items: [
    { label: "Courses", href: "/courses", icon: BookOpen },
    { label: "Modules", href: "/modules", icon: Layers },
    { label: "Lessons", href: "/lessons", icon: FileText },
  ]},
  { section: "Assessments", items: [
    { label: "Quizzes", href: "/quizzes", icon: HelpCircle },
    { label: "Tests", href: "/tests", icon: FileCheck },
    { label: "Assignments", href: "/assignments", icon: FolderKanban },
  ]},
  { section: "Projects", items: [
    { label: "Active Projects", href: "/projects/active", icon: Code2 },
    { label: "Submitted", href: "/projects/submitted", icon: Download },
  ]},
  { section: "Resources", items: [
    { label: "Resource Center", href: "/resources", icon: Download },
  ]},
  { section: "Communication", items: [
    { label: "Discussions", href: "/discussions", icon: MessageSquare },
    { label: "Messages", href: "/messages", icon: Mail },
  ]},
  { section: "Achievements", items: [
    { label: "Certificates", href: "/certificates", icon: Award },
    { label: "Badges", href: "/badges", icon: Medal },
    { label: "Leaderboard", href: "/leaderboard", icon: Gamepad2 },
  ]},
  { section: "Admin", items: [
    { label: "Users", href: "/admin/users", icon: Users },
    { label: "Analytics", href: "/analytics", icon: BarChart3 },
    { label: "Settings", href: "/settings", icon: Settings },
  ]},
];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, sidebarPinned, toggleSidebar, setSidebarPinned } = useAppStore();

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-full bg-sidebar border-r border-sidebar-border transition-all duration-300 flex flex-col",
        sidebarOpen ? "w-64" : "w-16"
      )}
      onMouseEnter={() => !sidebarPinned && useAppStore.getState().setSidebarOpen(true)}
      onMouseLeave={() => !sidebarPinned && useAppStore.getState().setSidebarOpen(false)}
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-sidebar-border">
        <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
            <GraduationCap className="w-4 h-4 text-white" />
          </div>
          {sidebarOpen && (
            <span className="font-display text-lg font-bold text-sidebar-foreground truncate">
              InternHub
            </span>
          )}
        </Link>
        {sidebarOpen && (
          <button
            onClick={() => setSidebarPinned(!sidebarPinned)}
            className="ml-auto p-1.5 rounded-lg hover:bg-sidebar-muted text-slate-400 transition-colors"
          >
            <ChevronLeft className={cn("w-4 h-4 transition-transform", sidebarPinned && "rotate-180")} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6 scrollbar-thin">
        {navigation.map((group) => (
          <div key={group.section}>
            {sidebarOpen && (
              <p className="px-3 mb-2 text-xs font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                {group.section}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "sidebar-item",
                      isActive ? "sidebar-item-active" : "sidebar-item-inactive"
                    )}
                    title={!sidebarOpen ? item.label : undefined}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    {sidebarOpen && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* AI Tutor Quick Access */}
      {sidebarOpen && (
        <div className="p-3 border-t border-sidebar-border">
          <Link
            href="/ai-tutor"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gradient-to-r from-blue-500/10 to-purple-500/10 hover:from-blue-500/20 hover:to-purple-500/20 text-sm font-medium text-primary transition-all"
          >
            <Brain className="w-5 h-5" />
            <span>AI Tutor</span>
          </Link>
        </div>
      )}
    </aside>
  );
}
