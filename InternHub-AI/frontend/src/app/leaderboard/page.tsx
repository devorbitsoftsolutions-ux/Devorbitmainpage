"use client";

import { useState } from "react";
import {
  Trophy, Award, BookOpen, Star, Medal,
  ChevronUp, Filter, Search,
} from "lucide-react";

interface LeaderboardEntry {
  rank: number;
  name: string;
  avatar: string;
  points: number;
  coursesCompleted: number;
  badges: number;
  trend: "up" | "down" | "stable";
}

const topThree: LeaderboardEntry[] = [
  { rank: 1, name: "Alex Chen", avatar: "AC", points: 9850, coursesCompleted: 12, badges: 8, trend: "up" },
  { rank: 2, name: "Sarah Kim", avatar: "SK", points: 9200, coursesCompleted: 10, badges: 7, trend: "up" },
  { rank: 3, name: "Mike Johnson", avatar: "MJ", points: 8700, coursesCompleted: 9, badges: 6, trend: "stable" },
];

const rest: LeaderboardEntry[] = [
  { rank: 4, name: "Emily Davis", avatar: "ED", points: 8100, coursesCompleted: 8, badges: 5, trend: "up" },
  { rank: 5, name: "James Wilson", avatar: "JW", points: 7650, coursesCompleted: 7, badges: 5, trend: "down" },
  { rank: 6, name: "Lisa Wang", avatar: "LW", points: 7200, coursesCompleted: 7, badges: 4, trend: "stable" },
  { rank: 7, name: "David Brown", avatar: "DB", points: 6800, coursesCompleted: 6, badges: 4, trend: "up" },
  { rank: 8, name: "Maria Garcia", avatar: "MG", points: 6400, coursesCompleted: 6, badges: 3, trend: "down" },
  { rank: 9, name: "John Doe", avatar: "JD", points: 5900, coursesCompleted: 5, badges: 3, trend: "stable" },
  { rank: 10, name: "Anna Taylor", avatar: "AT", points: 5500, coursesCompleted: 5, badges: 3, trend: "up" },
  { rank: 11, name: "Robert Lee", avatar: "RL", points: 5100, coursesCompleted: 4, badges: 2, trend: "down" },
  { rank: 12, name: "Sophie Martin", avatar: "SM", points: 4700, coursesCompleted: 4, badges: 2, trend: "stable" },
];

const podiumColors = ["text-yellow-500", "text-slate-400", "text-amber-700"];
const podiumBg = ["bg-yellow-50 dark:bg-yellow-500/10", "bg-slate-50 dark:bg-slate-400/10", "bg-amber-50 dark:bg-amber-700/10"];
const podiumBorder = ["border-yellow-300", "border-slate-300", "border-amber-600"];

export default function LeaderboardPage() {
  const [timeframe, setTimeframe] = useState("all-time");

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Leaderboard</h1>
          <p className="text-muted-foreground mt-1">Top performers ranked by learning achievements</p>
        </div>
        <div className="flex gap-2">
          <select
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all-time">All Time</option>
            <option value="monthly">This Month</option>
            <option value="weekly">This Week</option>
          </select>
          <button className="p-2.5 rounded-xl border border-input bg-background hover:bg-muted transition-colors">
            <Filter className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Podium */}
      <div className="flex items-end justify-center gap-4">
        {[1, 0, 2].map((idx) => {
          const entry = topThree[idx];
          const height = idx === 0 ? "h-48" : idx === 1 ? "h-40" : "h-32";
          return (
            <div key={entry.rank} className="flex flex-col items-center gap-3">
              <div className={`w-14 h-14 rounded-full ${podiumBg[idx]} ${podiumColors[idx]} flex items-center justify-center text-lg font-bold border-2 ${podiumBorder[idx]}`}>
                {entry.avatar}
              </div>
              <div className="text-center">
                <p className="font-semibold text-sm">{entry.name}</p>
                <p className="text-xs text-muted-foreground">{entry.points.toLocaleString()} pts</p>
              </div>
              <div className={`w-24 ${height} rounded-t-2xl ${podiumBg[idx]} ${podiumBorder[idx]} border-2 border-b-0 flex items-start justify-center pt-4`}>
                <div className="text-center">
                  <Medal className={`w-6 h-6 mx-auto ${podiumColors[idx]}`} />
                  <p className={`text-lg font-bold ${podiumColors[idx]}`}>#{entry.rank}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Rankings Table */}
      <div className="card p-0">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <h2 className="font-semibold">Rankings</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search participants..."
              className="w-48 pl-10 pr-4 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border text-xs text-muted-foreground">
                <th className="text-left p-4 font-medium">Rank</th>
                <th className="text-left p-4 font-medium">Name</th>
                <th className="text-right p-4 font-medium">Points</th>
                <th className="text-right p-4 font-medium hidden sm:table-cell">Courses</th>
                <th className="text-right p-4 font-medium hidden md:table-cell">Badges</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rest.map((entry) => (
                <tr key={entry.rank} className="hover:bg-muted/50 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-muted-foreground">#{entry.rank}</span>
                      {entry.trend === "up" && <ChevronUp className="w-3 h-3 text-green-500" />}
                      {entry.trend === "down" && <ChevronUp className="w-3 h-3 text-red-500 rotate-180" />}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">
                        {entry.avatar}
                      </div>
                      <span className="text-sm font-medium">{entry.name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-right">
                    <span className="text-sm font-semibold">{entry.points.toLocaleString()}</span>
                  </td>
                  <td className="p-4 text-right hidden sm:table-cell">
                    <span className="text-sm text-muted-foreground">{entry.coursesCompleted}</span>
                  </td>
                  <td className="p-4 text-right hidden md:table-cell">
                    <span className="flex items-center justify-end gap-1 text-sm text-muted-foreground">
                      <Award className="w-3 h-3" /> {entry.badges}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
