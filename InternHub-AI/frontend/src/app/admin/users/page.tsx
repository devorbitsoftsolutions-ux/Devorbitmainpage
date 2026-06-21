"use client";

import { useState } from "react";
import {
  Search, Filter, MoreHorizontal, UserPlus,
  Shield, UserCheck, Users,
} from "lucide-react";

type UserRole = "admin" | "mentor" | "student";
type UserStatus = "active" | "inactive" | "suspended";

interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  joined: string;
  avatar: string;
}

const users: User[] = [
  { id: "1", name: "Alex Chen", email: "alex.chen@example.com", role: "admin", status: "active", joined: "Jan 5, 2025", avatar: "AC" },
  { id: "2", name: "Sarah Kim", email: "sarah.kim@example.com", role: "mentor", status: "active", joined: "Mar 12, 2025", avatar: "SK" },
  { id: "3", name: "Mike Johnson", email: "mike.j@example.com", role: "mentor", status: "active", joined: "Apr 8, 2025", avatar: "MJ" },
  { id: "4", name: "Emily Davis", email: "emily.davis@example.com", role: "student", status: "active", joined: "Jun 15, 2025", avatar: "ED" },
  { id: "5", name: "James Wilson", email: "jwilson@example.com", role: "student", status: "active", joined: "Jul 1, 2025", avatar: "JW" },
  { id: "6", name: "Lisa Wang", email: "lwang@example.com", role: "student", status: "inactive", joined: "Aug 20, 2025", avatar: "LW" },
  { id: "7", name: "David Brown", email: "dbrown@example.com", role: "student", status: "active", joined: "Sep 5, 2025", avatar: "DB" },
  { id: "8", name: "Maria Garcia", email: "mgarcia@example.com", role: "student", status: "suspended", joined: "Oct 10, 2025", avatar: "MG" },
  { id: "9", name: "John Doe", email: "jdoe@example.com", role: "student", status: "active", joined: "Nov 1, 2025", avatar: "JD" },
  { id: "10", name: "Anna Taylor", email: "ataylor@example.com", role: "mentor", status: "active", joined: "Nov 15, 2025", avatar: "AT" },
  { id: "11", name: "Robert Lee", email: "rlee@example.com", role: "student", status: "inactive", joined: "Dec 1, 2025", avatar: "RL" },
  { id: "12", name: "Sophie Martin", email: "smartin@example.com", role: "student", status: "active", joined: "Jan 10, 2026", avatar: "SM" },
];

const roleColors: Record<UserRole, string> = {
  admin: "bg-purple-50 dark:bg-purple-500/10 text-purple-600",
  mentor: "bg-blue-50 dark:bg-blue-500/10 text-blue-600",
  student: "bg-green-50 dark:bg-green-500/10 text-green-600",
};

const statusColors: Record<UserStatus, string> = {
  active: "bg-green-50 dark:bg-green-500/10 text-green-600",
  inactive: "bg-yellow-50 dark:bg-yellow-500/10 text-yellow-600",
  suspended: "bg-red-50 dark:bg-red-500/10 text-red-600",
};

export default function AdminUsersPage() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  const filtered = users
    .filter((u) => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))
    .filter((u) => roleFilter === "all" || u.role === roleFilter);

  const stats = [
    { label: "Total Users", value: users.length, icon: Users, color: "text-primary" },
    { label: "Active", value: users.filter((u) => u.status === "active").length, icon: UserCheck, color: "text-green-500" },
    { label: "Admins", value: users.filter((u) => u.role === "admin").length, icon: Shield, color: "text-purple-500" },
    { label: "Mentors", value: users.filter((u) => u.role === "mentor").length, icon: UserCheck, color: "text-blue-500" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">User Management</h1>
          <p className="text-muted-foreground mt-1">Manage users, roles, and account status</p>
        </div>
        <button className="btn-primary">
          <UserPlus className="w-4 h-4" /> Add User
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="card p-4">
              <div className="flex items-center gap-3">
                <Icon className={`w-5 h-5 ${s.color}`} />
                <div>
                  <p className="text-2xl font-bold">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="all">All Roles</option>
          <option value="admin">Admin</option>
          <option value="mentor">Mentor</option>
          <option value="student">Student</option>
        </select>
        <button className="p-2.5 rounded-xl border border-input bg-background hover:bg-muted transition-colors">
          <Filter className="w-4 h-4" />
        </button>
      </div>

      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left p-4 text-xs font-medium text-muted-foreground">User</th>
                <th className="text-left p-4 text-xs font-medium text-muted-foreground">Email</th>
                <th className="text-left p-4 text-xs font-medium text-muted-foreground">Role</th>
                <th className="text-left p-4 text-xs font-medium text-muted-foreground">Status</th>
                <th className="text-left p-4 text-xs font-medium text-muted-foreground">Joined</th>
                <th className="p-4 text-xs font-medium text-muted-foreground"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((user) => (
                <tr key={user.id} className="hover:bg-muted/50 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                        {user.avatar}
                      </div>
                      <span className="text-sm font-medium">{user.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-sm text-muted-foreground">{user.email}</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-medium capitalize ${roleColors[user.role]}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-medium capitalize ${statusColors[user.status]}`}>
                      {user.status}
                    </span>
                  </td>
                  <td className="p-4 text-sm text-muted-foreground">{user.joined}</td>
                  <td className="p-4">
                    <button className="p-1.5 rounded-lg hover:bg-muted transition-colors">
                      <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No users found</p>
          </div>
        )}
      </div>
    </div>
  );
}
