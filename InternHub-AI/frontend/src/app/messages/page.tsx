"use client";

import { useState } from "react";
import {
  Search, Send, Phone, Video, MoreHorizontal,
  ChevronLeft, Circle, MessageSquare,
} from "lucide-react";

interface Contact {
  id: string;
  name: string;
  avatar: string;
  role: string;
  online: boolean;
  lastMessage: string;
  time: string;
  unread: number;
}

interface ChatMessage {
  id: string;
  senderId: string;
  text: string;
  time: string;
}

const contacts: Contact[] = [
  { id: "1", name: "Sarah Kim", avatar: "SK", role: "Mentor", online: true, lastMessage: "Great work on the project! Let's...", time: "2m ago", unread: 2 },
  { id: "2", name: "Alex Chen", avatar: "AC", role: "Student", online: true, lastMessage: "Have you checked the new module?", time: "15m ago", unread: 0 },
  { id: "3", name: "Emily Davis", avatar: "ED", role: "Student", online: false, lastMessage: "Thanks for the feedback!", time: "1h ago", unread: 0 },
  { id: "4", name: "Mike Johnson", avatar: "MJ", role: "Mentor", online: true, lastMessage: "Don't forget about tomorrow's session", time: "2h ago", unread: 1 },
  { id: "5", name: "Lisa Wang", avatar: "LW", role: "Student", online: false, lastMessage: "I'll share my notes later", time: "5h ago", unread: 0 },
  { id: "6", name: "James Wilson", avatar: "JW", role: "Student", online: true, lastMessage: "Can you review my pull request?", time: "1d ago", unread: 0 },
];

const chatMessages: Record<string, ChatMessage[]> = {
  "1": [
    { id: "m1", senderId: "1", text: "Hey! I reviewed your project submission.", time: "10:30 AM" },
    { id: "m2", senderId: "me", text: "Thanks Sarah! How did it look?", time: "10:32 AM" },
    { id: "m3", senderId: "1", text: "Really impressive work on the API integration. A few suggestions on the error handling though.", time: "10:33 AM" },
    { id: "m4", senderId: "me", text: "Sure, can you point me to the specific areas?", time: "10:35 AM" },
    { id: "m5", senderId: "1", text: "Great work on the project! Let's discuss the improvements in our next session.", time: "10:38 AM" },
  ],
  "3": [
    { id: "m6", senderId: "3", text: "Thanks for the feedback!", time: "1:00 PM" },
  ],
  "4": [
    { id: "m7", senderId: "4", text: "Don't forget about tomorrow's session", time: "2:15 PM" },
    { id: "m8", senderId: "me", text: "I'll be there. What time again?", time: "2:20 PM" },
  ],
};

export default function MessagesPage() {
  const [selectedContact, setSelectedContact] = useState<Contact>(contacts[0]);
  const [showMobileList, setShowMobileList] = useState(true);
  const [messageInput, setMessageInput] = useState("");

  const messages = chatMessages[selectedContact.id] || [];

  return (
    <div className="h-[calc(100vh-8rem)] animate-fade-in">
      <div className="flex h-full rounded-xl border border-border overflow-hidden bg-card">
        {/* Contact List */}
        <div className={`w-full md:w-80 lg:w-96 border-r border-border flex flex-col ${showMobileList ? "flex" : "hidden md:flex"}`}>
          <div className="p-4 border-b border-border">
            <h1 className="text-xl font-bold">Messages</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Chat with mentors and peers</p>
            <div className="relative mt-3">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search contacts..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-border">
            {contacts.map((contact) => (
              <button
                key={contact.id}
                onClick={() => { setSelectedContact(contact); setShowMobileList(false); }}
                className={`w-full p-4 flex items-start gap-3 text-left transition-colors hover:bg-muted/50 ${
                  selectedContact.id === contact.id ? "bg-muted" : ""
                }`}
              >
                <div className="relative shrink-0">
                  <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">
                    {contact.avatar}
                  </div>
                  {contact.online && (
                    <Circle className="w-3 h-3 fill-green-500 text-green-500 absolute -bottom-0.5 -right-0.5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold truncate">{contact.name}</p>
                    <span className="text-[10px] text-muted-foreground shrink-0">{contact.time}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{contact.role}</p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{contact.lastMessage}</p>
                </div>
                {contact.unread > 0 && (
                  <div className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center shrink-0">
                    {contact.unread}
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Chat Area */}
        <div className={`flex-1 flex flex-col ${showMobileList ? "hidden md:flex" : "flex"}`}>
          {selectedContact ? (
            <>
              {/* Chat Header */}
              <div className="p-4 border-b border-border flex items-center gap-3">
                <button onClick={() => setShowMobileList(true)} className="md:hidden p-1 -ml-1 hover:bg-muted rounded-lg transition-colors">
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-bold">
                  {selectedContact.avatar}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold">{selectedContact.name}</p>
                  <p className="text-xs text-muted-foreground">{selectedContact.online ? "Online" : "Offline"}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button className="p-2 rounded-xl hover:bg-muted transition-colors">
                    <Phone className="w-4 h-4" />
                  </button>
                  <button className="p-2 rounded-xl hover:bg-muted transition-colors">
                    <Video className="w-4 h-4" />
                  </button>
                  <button className="p-2 rounded-xl hover:bg-muted transition-colors">
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex ${msg.senderId === "me" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[75%] ${msg.senderId === "me" ? "order-1" : "order-1"}`}>
                      <div className={`rounded-2xl px-4 py-2.5 text-sm ${
                        msg.senderId === "me"
                          ? "bg-primary text-primary-foreground rounded-br-md"
                          : "bg-muted text-foreground rounded-bl-md"
                      }`}>
                        <p>{msg.text}</p>
                      </div>
                      <p className={`text-[10px] text-muted-foreground mt-1 ${msg.senderId === "me" ? "text-right" : "text-left"}`}>
                        {msg.time}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Message Input */}
              <div className="p-4 border-t border-border">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-2.5 rounded-xl border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                  <button className="btn-primary px-4">
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <MessageSquare className="w-16 h-16 mx-auto mb-3 opacity-30" />
                <p>Select a conversation to start chatting</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
