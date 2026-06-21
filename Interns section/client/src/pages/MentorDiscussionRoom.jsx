import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { ArrowLeft, LogOut, Send, MessageSquare, Pin, Search, User, Paperclip } from 'lucide-react'

export default function MentorDiscussionRoom() {
  const { batchId } = useParams()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  const [batch, setBatch] = useState(null)
  const messagesEndRef = useRef(null)
  const socketRef = useRef(null)

  useEffect(() => {
    fetch(`/api/discussions/batch/${batchId}/messages`).then(r => r.json()).then(data => setMessages(Array.isArray(data) ? data : [])).catch(() => {})

    fetch(`/api/mentor/batches`).then(r => r.json()).then(data => {
      const b = (Array.isArray(data) ? data : data?.batches || []).find(bt => bt.batchId === batchId || bt.id === batchId)
      if (b) setBatch(b)
    }).catch(() => {})

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`)
    socketRef.current = ws
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data)
        if (msg.type === 'batch-message' && msg.batchId === batchId) {
          setMessages(prev => [...prev, msg])
        }
      } catch (e) {}
    }
    ws.onopen = () => ws.send(JSON.stringify({ type: 'join-batch', batchId, userId: user?.id }))

    return () => ws.close()
  }, [batchId])

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  async function sendMessage() {
    if (!text.trim()) return
    const msg = { batchId, senderId: user?.id, senderName: user?.name, senderRole: user?.role, text: text.trim(), createdAt: new Date().toISOString() }
    try {
      await fetch(`/api/discussions/batch/${batchId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim() }),
      })
      setMessages(prev => [...prev, msg])
      setText('')
    } catch (e) { console.error(e) }
  }

  const filtered = search ? messages.filter(m => m.text?.toLowerCase().includes(search.toLowerCase()) || m.senderName?.toLowerCase().includes(search.toLowerCase())) : messages

  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'M'

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100">
      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={() => navigate('/mentor')} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"><ArrowLeft size={18} /></button>
              <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-600 flex items-center justify-center"><MessageSquare size={20} /></div>
              <div>
                <h1 className="text-xl font-bold">{batch?.name || 'Batch'} Discussion</h1>
                <p className="text-sm text-gray-500">Real-time conversation with interns</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input type="text" placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="pl-7 pr-2 py-1.5 text-xs border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 w-36" />
              </div>
              <button onClick={logout} className="text-sm text-gray-400 hover:text-red-500">Sign out</button>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm flex flex-col h-[600px]">
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {filtered.length === 0 && (
              <div className="text-center py-16 text-gray-400">
                <MessageSquare size={40} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm font-medium">No messages yet</p>
                <p className="text-xs mt-1">Start the discussion!</p>
              </div>
            )}
            {filtered.map((msg, i) => (
              <div key={msg.id || i} className={`flex gap-2 ${msg.senderId === user?.id ? 'justify-end' : ''}`}>
                {msg.senderId !== user?.id && (
                  <div className="w-7 h-7 rounded-full bg-brand-100 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 flex items-center justify-center text-[10px] font-bold shrink-0 mt-1">
                    {msg.senderName?.split(' ').map(n => n[0]).join('').slice(0, 2) || '?'}
                  </div>
                )}
                <div className={`max-w-[70%] ${msg.senderId === user?.id ? 'bg-brand-600 text-white' : 'bg-gray-100 dark:bg-gray-800'} rounded-xl px-3 py-2`}>
                  {msg.senderId !== user?.id && <p className="text-[10px] font-medium mb-0.5 opacity-70">{msg.senderName} {msg.senderRole === 'mentor' && '(Mentor)'}</p>}
                  <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                  <p className="text-[10px] mt-1 opacity-60 text-right">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <div className="border-t border-gray-200 dark:border-gray-700 p-3 flex gap-2">
            <input type="text" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendMessage()} placeholder="Type a message..." className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-brand-500 outline-none" />
            <button onClick={sendMessage} className="px-3 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700"><Send size={16} /></button>
          </div>
        </div>
      </div>
    </div>
  )
}
