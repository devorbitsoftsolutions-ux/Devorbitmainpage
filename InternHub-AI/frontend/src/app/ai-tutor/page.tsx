"use client";

import { useState, useRef, useEffect } from "react";
import {
  Send, Brain, Bot, User, Sparkles,
} from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const suggestions = [
  "Explain React hooks in simple terms",
  "What's the difference between var, let, and const?",
  "How do I center a div in CSS?",
  "What is the virtual DOM?",
  "Explain promises vs async/await",
];

const initialMessages: Message[] = [
  {
    id: "init",
    role: "assistant",
    content: "Hello! I'm your AI Tutor. I can help you with web development, programming concepts, assignments, and more. What would you like to learn about today?",
  },
  {
    id: "m1",
    role: "user",
    content: "Can you explain React useEffect hook?",
  },
  {
    id: "m2",
    role: "assistant",
    content: "The `useEffect` hook lets you perform side effects in functional components. Think of it as `componentDidMount`, `componentDidUpdate`, and `componentWillUnmount` combined.\n\n**Basic syntax:**\n```jsx\nuseEffect(() => {\n  // side effect logic here\n}, [dependencies]);\n```\n\nThe dependency array controls when the effect runs:\n- **Empty array `[]`** — runs once on mount\n- **With values `[count]`** — runs when those values change\n- **No array** — runs on every render\n\n**Common use cases:**\n- Fetching data from APIs\n- Setting up subscriptions or event listeners\n- Updating the DOM directly\n- Cleaning up (return function)",
  },
  {
    id: "m3",
    role: "user",
    content: "What about cleanup functions?",
  },
  {
    id: "m4",
    role: "assistant",
    content: "Great question! The cleanup function in `useEffect` runs when the component unmounts or before the effect re-runs. It's essential for preventing memory leaks.\n\n**Example:**\n```jsx\nuseEffect(() => {\n  const timer = setInterval(() => {\n    console.log('Tick');\n  }, 1000);\n\n  return () => {\n    clearInterval(timer); // Cleanup!\n  };\n}, []);\n```\n\nWithout cleanup, the interval would keep running even after the component unmounts. Common cleanup scenarios include:\n- Clearing timers and intervals\n- Canceling API requests\n- Removing event listeners\n- Unsubscribing from WebSocket connections",
  },
];

export default function AiTutorPage() {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    const text = input.trim();
    if (!text || isTyping) return;

    const userMsg: Message = { id: Date.now().toString(), role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    setTimeout(() => {
      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: getMockResponse(text),
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setIsTyping(false);
    }, 1500);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] animate-fade-in">
      {/* Header */}
      <div className="card p-4 mb-4 bg-gradient-to-r from-blue-500 to-indigo-600 text-white border-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-semibold">AI Tutor</h1>
            <p className="text-xs text-blue-100">Powered by InternHub AI &mdash; Ask me anything</p>
          </div>
          <div className="ml-auto flex items-center gap-1.5 px-3 py-1.5 bg-white/20 rounded-full text-xs font-medium">
            <Sparkles className="w-3 h-3" /> Beta
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 mb-4 scroll-smooth">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-3 ${msg.role === "user" ? "justify-end" : ""}`}>
            {msg.role === "assistant" && (
              <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Brain className="w-4 h-4" />
              </div>
            )}
            <div className={`max-w-[75%] ${
              msg.role === "user"
                ? "bg-primary text-primary-foreground rounded-2xl rounded-tr-md px-4 py-3"
                : "bg-card border border-border rounded-2xl rounded-tl-md px-4 py-3"
            }`}>
              <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
            </div>
            {msg.role === "user" && (
              <div className="w-8 h-8 rounded-xl bg-muted text-muted-foreground flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {isTyping && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Brain className="w-4 h-4" />
            </div>
            <div className="bg-card border border-border rounded-2xl rounded-tl-md px-4 py-3">
              <div className="flex gap-1.5">
                <div className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: "0ms" }} />
                <div className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: "150ms" }} />
                <div className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Suggestions */}
      {messages.length <= 2 && (
        <div className="mb-4">
          <p className="text-xs text-muted-foreground mb-2">Suggested questions</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => { setInput(s); }}
                className="px-3 py-1.5 rounded-full bg-muted text-xs text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="card p-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask your question..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-muted text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isTyping}
            className="w-10 h-10 rounded-xl bg-primary text-primary-foreground flex items-center justify-center hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[10px] text-muted-foreground mt-2 text-center">
          AI Tutor may produce inaccurate information. Verify important facts.
        </p>
      </div>
    </div>
  );
}

function getMockResponse(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes("hook") || lower.includes("useeffect") || lower.includes("usestate")) {
    return "React Hooks are functions that let you use state and lifecycle features in functional components. The most common hooks are:\n\n- **useState** — Manages local component state\n- **useEffect** — Handles side effects like data fetching\n- **useContext** — Accesses React context without nesting\n- **useRef** — Creates mutable references to DOM elements\n- **useMemo** — Memoizes expensive computations\n- **useCallback** — Memoizes function references\n\nEach hook follows the **Rules of Hooks**: only call them at the top level of your component, and only from React functions.";
  }
  if (lower.includes("var") || lower.includes("let") || lower.includes("const")) {
    return "**var** — Function-scoped, can be redeclared and updated. Hoisted to the top of its function scope. Avoid in modern JS.\n\n**let** — Block-scoped, can be updated but not redeclared in the same scope. Use for variables that will change.\n\n**const** — Block-scoped, cannot be updated or redeclared. Use by default for variables that won't be reassigned.\n\n**Best practice:** Use `const` by default, `let` when you need to reassign, and never use `var` in modern code.";
  }
  if (lower.includes("center") || lower.includes("div")) {
    return "To center a div, here are the most common CSS approaches:\n\n**Using Flexbox (recommended):**\n```css\n.parent {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n}\n```\n\n**Using Grid:**\n```css\n.parent {\n  display: grid;\n  place-items: center;\n}\n```\n\n**Using Margin Auto (for block elements with width):**\n```css\n.child {\n  margin-left: auto;\n  margin-right: auto;\n  width: fit-content;\n}\n```\n\nFlexbox and Grid are the most reliable approaches for modern layouts.";
  }
  if (lower.includes("virtual dom")) {
    return "The **Virtual DOM** is a lightweight JavaScript representation of the actual DOM. React uses it to optimize rendering:\n\n1. When state changes, React creates a new Virtual DOM tree\n2. It diffs (compares) the new tree with the previous one\n3. It calculates the minimal set of DOM changes needed\n4. It batches and applies these changes efficiently\n\nThis process is called **reconciliation**. The key benefit is that React avoids expensive direct DOM manipulations by computing the most efficient update strategy in JavaScript memory first.";
  }
  if (lower.includes("promise") || lower.includes("async") || lower.includes("await")) {
    return "**Promises** and **async/await** are both ways to handle asynchronous operations in JavaScript.\n\n**Promises:**\n```js\nfetch('/api/data')\n  .then(res => res.json())\n  .then(data => console.log(data))\n  .catch(err => console.error(err));\n```\n\n**Async/Await** (syntactic sugar over Promises):\n```js\nasync function getData() {\n  try {\n    const res = await fetch('/api/data');\n    const data = await res.json();\n    console.log(data);\n  } catch (err) {\n    console.error(err);\n  }\n}\n```\n\n**Key difference:** async/await makes asynchronous code read like synchronous code, improving readability. Under the hood, it's still using Promises.";
  }
  return "That's a great question! Here's what you need to know:\n\nThis concept is fundamental to understanding modern web development. Let me break it down:\n\n1. **Core concept** — Start with the basic idea and how it fits into the bigger picture\n2. **Practical usage** — How you'd implement this in real projects\n3. **Best practices** — Common patterns and things to watch out for\n\nWould you like me to dive deeper into any specific aspect? Feel free to ask follow-up questions!";
}
