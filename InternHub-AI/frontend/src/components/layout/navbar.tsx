"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { getInitials } from "@/lib/utils";
import { useAppStore } from "@/stores/app";
import {
  Search, Bell, MessageSquare, Bot, Sun, Moon, Menu,
  LogOut, User, Settings, ChevronDown,
} from "lucide-react";

// Mock user - replace with real auth
const currentUser = {
  name: "Admin User",
  email: "admin@internhub.ai",
  role: "ADMIN",
  avatar: null,
};

export function Navbar() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { toggleSidebar } = useAppStore();

  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  const notifications = [
    { id: "1", title: "New submission", message: "John submitted Module 1 project", time: "5m ago", unread: true },
    { id: "2", title: "Quiz graded", message: "AI graded 15 quiz attempts", time: "1h ago", unread: true },
    { id: "3", title: "Certificate issued", message: "Sarah received Project Master cert", time: "2h ago", unread: false },
  ];

  const unreadCount = notifications.filter((n) => n.unread).length;

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="flex items-center justify-between h-full px-4 lg:px-6">
        {/* Left */}
        <div className="flex items-center gap-3">
          <button onClick={toggleSidebar} className="p-2 rounded-lg hover:bg-muted transition-colors lg:hidden">
            <Menu className="w-5 h-5" />
          </button>

          {/* Search */}
          <div className="hidden md:flex relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search courses, lessons, people..."
              className="w-80 pl-10 pr-4 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-all"
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden lg:inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border bg-muted text-[10px] font-mono text-muted-foreground">
              ⌘K
            </kbd>
          </div>
        </div>

        {/* Right */}
        <div className="flex items-center gap-2">
          {/* AI Tutor */}
          <Link
            href="/ai-tutor"
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-500/10 to-purple-500/10 text-sm font-medium text-primary hover:from-blue-500/20 hover:to-purple-500/20 transition-all"
          >
            <Bot className="w-4 h-4" />
            <span>AI Tutor</span>
          </Link>

          {/* Theme */}
          <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-muted transition-colors">
            {theme === "light" ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </button>

          {/* Messages */}
          <Link href="/messages" className="relative p-2 rounded-lg hover:bg-muted transition-colors">
            <MessageSquare className="w-5 h-5" />
            <span className="badge-dot" />
          </Link>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              className="relative p-2 rounded-lg hover:bg-muted transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border bg-card shadow-xl z-50 animate-fade-in">
                  <div className="p-3 border-b border-border">
                    <p className="text-sm font-semibold">Notifications</p>
                  </div>
                  <div className="max-h-80 overflow-y-auto">
                    {notifications.map((n) => (
                      <div key={n.id} className={cn("p-3 border-b border-border last:border-0 hover:bg-muted/50 cursor-pointer", n.unread && "bg-primary/5")}>
                        <div className="flex items-start gap-3">
                          <div className={cn("w-2 h-2 rounded-full mt-1.5 shrink-0", n.unread ? "bg-primary" : "bg-transparent")} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">{n.title}</p>
                            <p className="text-xs text-muted-foreground truncate">{n.message}</p>
                            <p className="text-[10px] text-muted-foreground mt-1">{n.time}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="p-2 border-t border-border">
                    <Link href="/notifications" className="block text-center text-xs text-primary font-medium py-1">
                      View all notifications
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Profile */}
          <div className="relative">
            <button
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-lg hover:bg-muted transition-colors"
            >
              <div className="w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center">
                {getInitials(currentUser.name)}
              </div>
              <div className="hidden lg:block text-left">
                <p className="text-sm font-medium leading-tight">{currentUser.name}</p>
                <p className="text-[10px] text-muted-foreground capitalize">{currentUser.role.toLowerCase()}</p>
              </div>
              <ChevronDown className="w-4 h-4 text-muted-foreground hidden lg:block" />
            </button>

            {profileOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
                <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border bg-card shadow-xl z-50 animate-fade-in">
                  <div className="p-3 border-b border-border">
                    <p className="text-sm font-medium">{currentUser.name}</p>
                    <p className="text-xs text-muted-foreground">{currentUser.email}</p>
                  </div>
                  <div className="p-1">
                    <Link href="/profile" className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-muted transition-colors" onClick={() => setProfileOpen(false)}>
                      <User className="w-4 h-4" /> Profile
                    </Link>
                    <Link href="/settings" className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-muted transition-colors" onClick={() => setProfileOpen(false)}>
                      <Settings className="w-4 h-4" /> Settings
                    </Link>
                    <button className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-destructive/10 text-destructive transition-colors">
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
