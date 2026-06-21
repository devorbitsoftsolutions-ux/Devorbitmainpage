"use client";

import { useState } from "react";
import {
  Bell, CheckCheck, MessageSquare, Award,
  UserPlus, FileCheck, AlertCircle, Star,
  MoreHorizontal, Clock,
} from "lucide-react";

type FilterTab = "all" | "unread" | "mentions";

interface Notification {
  id: string;
  icon: any;
  iconBg: string;
  iconColor: string;
  message: string;
  time: string;
  read: boolean;
  type: "general" | "mention";
}

const notifications: Notification[] = [
  { id: "1", icon: MessageSquare, iconBg: "bg-blue-50 dark:bg-blue-500/10", iconColor: "text-blue-600", message: "<strong>Sarah Kim</strong> replied to your discussion in <strong>JavaScript Essentials</strong>", time: "5m ago", read: false, type: "mention" },
  { id: "2", icon: Award, iconBg: "bg-green-50 dark:bg-green-500/10", iconColor: "text-green-600", message: "You earned the <strong>Code Master</strong> badge for completing 10 challenges!", time: "1h ago", read: false, type: "general" },
  { id: "3", icon: UserPlus, iconBg: "bg-purple-50 dark:bg-purple-500/10", iconColor: "text-purple-600", message: "<strong>Mike Johnson</strong> accepted your mentorship request", time: "3h ago", read: false, type: "general" },
  { id: "4", icon: FileCheck, iconBg: "bg-orange-50 dark:bg-orange-500/10", iconColor: "text-orange-600", message: "Your <strong>E-commerce API Design</strong> project has been reviewed", time: "5h ago", read: true, type: "general" },
  { id: "5", icon: Star, iconBg: "bg-yellow-50 dark:bg-yellow-500/10", iconColor: "text-yellow-600", message: "You received a <strong>5-star rating</strong> on your portfolio project", time: "1d ago", read: true, type: "general" },
  { id: "6", icon: MessageSquare, iconBg: "bg-blue-50 dark:bg-blue-500/10", iconColor: "text-blue-600", message: "<strong>Emily Davis</strong> mentioned you in <strong>Data Science Study Group</strong>", time: "2d ago", read: true, type: "mention" },
  { id: "7", icon: AlertCircle, iconBg: "bg-red-50 dark:bg-red-500/10", iconColor: "text-red-600", message: "Your <strong>SQL Query Mastery</strong> test score is below passing. Retake available.", time: "3d ago", read: true, type: "general" },
  { id: "8", icon: Award, iconBg: "bg-green-50 dark:bg-green-500/10", iconColor: "text-green-600", message: "Congratulations! You completed <strong>Web Development</strong> course with 92%", time: "5d ago", read: true, type: "general" },
  { id: "9", icon: MessageSquare, iconBg: "bg-blue-50 dark:bg-blue-500/10", iconColor: "text-blue-600", message: "<strong>Lisa Wang</strong> commented on your project submission", time: "1w ago", read: true, type: "mention" },
  { id: "10", icon: Bell, iconBg: "bg-slate-50 dark:bg-slate-500/10", iconColor: "text-slate-600", message: "Weekly summary: You completed <strong>8 lessons</strong> and <strong>2 tests</strong> this week", time: "1w ago", read: true, type: "general" },
];

export default function NotificationsPage() {
  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");

  const filtered = activeFilter === "all" ? notifications
    : activeFilter === "unread" ? notifications.filter((n) => !n.read)
    : notifications.filter((n) => n.type === "mention");

  const unreadCount = notifications.filter((n) => !n.read).length;
  const mentionCount = notifications.filter((n) => n.type === "mention" && !n.read).length;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-muted-foreground mt-1">Stay updated with your learning activities</p>
        </div>
        <button className="btn-secondary">
          <CheckCheck className="w-4 h-4" /> Mark All Read
        </button>
      </div>

      <div className="flex gap-1 p-1 bg-muted rounded-xl w-fit">
        {(["all", "unread", "mentions"] as FilterTab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveFilter(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${
              activeFilter === tab
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab}
            {tab === "unread" && unreadCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px]">
                {unreadCount}
              </span>
            )}
            {tab === "mentions" && mentionCount > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px]">
                {mentionCount}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.map((notification) => {
          const Icon = notification.icon;
          return (
            <div
              key={notification.id}
              className={`card p-4 transition-colors ${!notification.read ? "ring-1 ring-primary/10 bg-primary/[0.02]" : ""}`}
            >
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${notification.iconBg} ${notification.iconColor}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm" dangerouslySetInnerHTML={{ __html: notification.message }} />
                  <div className="flex items-center gap-2 mt-1">
                    <Clock className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">{notification.time}</span>
                    {!notification.read && (
                      <span className="w-2 h-2 rounded-full bg-primary" />
                    )}
                  </div>
                </div>
                <button className="p-1.5 rounded-lg hover:bg-muted transition-colors shrink-0">
                  <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Bell className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p>No notifications</p>
        </div>
      )}
    </div>
  );
}
