"use client";

import { useState } from "react";
import {
  MessageSquare, ThumbsUp, Eye, Clock, Filter,
  Search, Plus,
} from "lucide-react";

const discussions = [
  {
    id: "1",
    title: "Understanding React Server Components vs Client Components",
    author: "Alex Chen",
    avatar: "AC",
    replies: 24,
    views: 342,
    likes: 45,
    time: "2h ago",
    pinned: true,
    category: "Web Development",
  },
  {
    id: "2",
    title: "Best practices for Python async/await in production",
    author: "Sarah Kim",
    avatar: "SK",
    replies: 18,
    views: 256,
    likes: 32,
    time: "5h ago",
    pinned: false,
    category: "Python",
  },
  {
    id: "3",
    title: "Tips for passing the AWS Solutions Architect exam",
    author: "Mike Johnson",
    avatar: "MJ",
    replies: 31,
    views: 512,
    likes: 67,
    time: "1d ago",
    pinned: false,
    category: "Cloud",
  },
  {
    id: "4",
    title: "How to structure a full-stack project with Next.js",
    author: "Emily Davis",
    avatar: "ED",
    replies: 15,
    views: 198,
    likes: 28,
    time: "2d ago",
    pinned: false,
    category: "Web Development",
  },
  {
    id: "5",
    title: "Docker compose networking issues - help needed",
    author: "James Wilson",
    avatar: "JW",
    replies: 8,
    views: 134,
    likes: 12,
    time: "3d ago",
    pinned: false,
    category: "DevOps",
  },
  {
    id: "6",
    title: "Machine learning project ideas for beginners",
    author: "Lisa Wang",
    avatar: "LW",
    replies: 42,
    views: 678,
    likes: 89,
    time: "4d ago",
    pinned: false,
    category: "AI/ML",
  },
];

export default function DiscussionsPage() {
  const [activeCategory, setActiveCategory] = useState("All");

  const categories = ["All", "Web Development", "Python", "Cloud", "DevOps", "AI/ML"];

  const filtered = activeCategory === "All"
    ? discussions
    : discussions.filter((d) => d.category === activeCategory);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Discussions</h1>
          <p className="text-muted-foreground mt-1">Join course discussions and collaborate with peers</p>
        </div>
        <button className="btn-primary">
          <Plus className="w-4 h-4" /> New Discussion
        </button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search discussions..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <div className="flex gap-1 p-1 bg-muted rounded-xl overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeCategory === cat
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <button className="p-2.5 rounded-xl border border-input bg-background hover:bg-muted transition-colors">
          <Filter className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-3">
        {filtered.map((d) => (
          <div key={d.id} className={`card p-5 card-hover ${d.pinned ? "ring-1 ring-primary/20" : ""}`}>
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold shrink-0">
                {d.avatar}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {d.pinned && (
                    <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-medium">
                      Pinned
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[10px] font-medium">
                    {d.category}
                  </span>
                </div>
                <h3 className="font-semibold mt-1 hover:text-primary transition-colors cursor-pointer">
                  {d.title}
                </h3>
                <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{d.author}</span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="w-3 h-3" /> {d.replies} replies
                  </span>
                  <span className="flex items-center gap-1">
                    <Eye className="w-3 h-3" /> {d.views}
                  </span>
                  <span className="flex items-center gap-1">
                    <ThumbsUp className="w-3 h-3" /> {d.likes}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {d.time}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
