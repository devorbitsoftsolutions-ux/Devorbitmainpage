import { useState, useEffect, useRef } from 'react'
import { discussionAPI } from '../../api'
import { useAuth } from '../../context/AuthContext'
import { useInternStats } from '../../hooks/useCurriculum'
import { ThumbsUp, MessageSquare, Plus, X, Send, Megaphone } from 'lucide-react'

export default function Discussion({ activeCourseId }) {
  const { user } = useAuth()
  const { data: s } = useInternStats(activeCourseId)
  const [posts, setPosts] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [newPost, setNewPost] = useState({ title: '', body: '', isAnonymous: false })
  const [replyText, setReplyText] = useState({})
  const [replyId, setReplyId] = useState(null)

  const [batchMessages, setBatchMessages] = useState([])
  const [batchText, setBatchText] = useState('')
  const [showBatch, setShowBatch] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => { if (activeCourseId) loadPosts() }, [activeCourseId])

  useEffect(() => {
    const batchId = s?.enrollment?.batchId
    if (!batchId) return
    fetch(`/api/discussions/batch/${batchId}/messages`)
      .then(r => r.json())
      .then(data => setBatchMessages(Array.isArray(data) ? data : []))
      .catch(() => {})
  }, [s?.enrollment?.batchId])

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [batchMessages])

  const loadPosts = async () => {
    if (!activeCourseId) return
    try {
      const { data } = await discussionAPI.list({ sort: '-createdAt', courseId: activeCourseId })
      setPosts(data || [])
    } catch {}
  }

  const createPost = async (e) => {
    e.preventDefault()
    if (!activeCourseId) return
    try {
      const { data } = await discussionAPI.create({ ...newPost, courseId: activeCourseId })
      setPosts((prev) => [data, ...prev])
      setShowForm(false)
      setNewPost({ title: '', body: '', isAnonymous: false })
    } catch {}
  }

  const vote = async (postId) => {
    try {
      const { data } = await discussionAPI.vote(postId, {})
      setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, votes: data.votes, userVoted: data.userVoted } : p)))
    } catch {}
  }

  const submitReply = async (postId) => {
    const text = replyText[postId]
    if (!text?.trim()) return
    try {
      const { data } = await discussionAPI.reply(postId, { body: text })
      setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, replies: data.replies } : p)))
      setReplyText((prev) => ({ ...prev, [postId]: '' }))
    } catch {}
  }

  const voteCount = (post) => post.votes?.reduce((a, v) => a + v.value, 0) || 0

  async function sendBatchMessage() {
    if (!batchText.trim() || !s?.enrollment?.batchId) return
    try {
      await fetch(`/api/discussions/batch/${s.enrollment.batchId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: batchText.trim() }),
      })
      setBatchMessages(prev => [...prev, {
        id: 'temp-' + Date.now(),
        authorId: user?.id,
        body: batchText.trim(),
        senderName: user?.name,
        senderRole: user?.role,
        createdAt: new Date().toISOString(),
      }])
      setBatchText('')
    } catch (e) { console.error(e) }
  }

  const batchId = s?.enrollment?.batchId

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-2 mb-2">
        <button
          onClick={() => setShowBatch(!showBatch)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${showBatch ? 'bg-brand-600 text-white' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'}`}
        >
          <MessageSquare size={14} />
          Batch Chat
        </button>
        <button
          onClick={() => setShowBatch(false)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${!showBatch ? 'bg-brand-600 text-white' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'}`}
        >
          <Megaphone size={14} />
          Course Discussions
        </button>
      </div>

      {showBatch && batchId ? (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm flex flex-col h-[500px]">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-sm font-bold">Batch Discussion Room</h3>
            <p className="text-xs text-gray-400">Chat with your mentor and batchmates</p>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {batchMessages.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <MessageSquare size={36} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">No messages yet</p>
              </div>
            )}
            {batchMessages.map((msg, i) => (
              <div key={msg.id || i} className={`flex gap-2 ${msg.authorId === user?.id || msg.senderId === user?.id ? 'justify-end' : ''}`}>
                {msg.authorId !== user?.id && msg.senderId !== user?.id && (
                  <div className="w-7 h-7 rounded-full bg-brand-100 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400 flex items-center justify-center text-[10px] font-bold shrink-0 mt-1">
                    {(msg.senderName || msg.author?.name || '?').split(' ').map(n => n[0]).join('').slice(0, 2)}
                  </div>
                )}
                <div className={`max-w-[70%] ${(msg.authorId === user?.id || msg.senderId === user?.id) ? 'bg-brand-600 text-white' : 'bg-gray-100 dark:bg-gray-800'} rounded-xl px-3 py-2`}>
                  {(msg.authorId !== user?.id && msg.senderId !== user?.id) && (
                    <p className="text-[10px] font-medium mb-0.5 opacity-70">{msg.senderName || msg.author?.name} {msg.senderRole === 'mentor' && '(Mentor)'}</p>
                  )}
                  <p className="text-sm whitespace-pre-wrap">{msg.body || msg.text}</p>
                  <p className="text-[10px] mt-1 opacity-60 text-right">{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
          <div className="border-t border-gray-200 dark:border-gray-700 p-3 flex gap-2">
            <input type="text" value={batchText} onChange={e => setBatchText(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendBatchMessage()} placeholder="Type a message..." className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 focus:ring-2 focus:ring-brand-500 outline-none" />
            <button onClick={sendBatchMessage} className="px-3 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700"><Send size={16} /></button>
          </div>
        </div>
      ) : showBatch ? (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-12 text-center shadow-sm">
          <MessageSquare size={40} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
          <p className="text-sm font-medium text-gray-500">Batch discussion not available</p>
          <p className="text-xs text-gray-400 mt-1">You are not assigned to a batch.</p>
        </div>
      ) : (
        <>
          <div className="bg-white dark:bg-gray-900 p-6 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold dark:text-white">Course Discussions</h3>
              <button onClick={() => setShowForm(true)} className="flex items-center gap-1.5 text-xs px-3 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700">
                <Plus size={14} /> New Post
              </button>
            </div>
            {showForm && (
              <form onSubmit={createPost} className="mb-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 space-y-3">
                <input value={newPost.title} onChange={e => setNewPost({ ...newPost, title: e.target.value })} placeholder="Post title..." className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700" required />
                <textarea value={newPost.body} onChange={e => setNewPost({ ...newPost, body: e.target.value })} rows={3} placeholder="What's on your mind?" className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700" required />
                <label className="flex items-center gap-2 text-xs text-gray-500"><input type="checkbox" checked={newPost.isAnonymous} onChange={e => setNewPost({ ...newPost, isAnonymous: e.target.checked })} /> Post anonymously</label>
                <div className="flex gap-2">
                  <button type="submit" className="text-xs px-3 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700">Post</button>
                  <button type="button" onClick={() => setShowForm(false)} className="text-xs px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">Cancel</button>
                </div>
              </form>
            )}
          </div>

          <div className="space-y-4">
            {posts.map(post => (
              <div key={post._id || post.id} className="bg-white dark:bg-gray-900 p-5 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm">
                <h4 className="font-bold text-sm dark:text-white">{post.isAnonymous ? 'Anonymous' : post.authorName || post.author?.name || 'Unknown'} &middot; <span className="font-normal text-gray-400 text-xs">{new Date(post.createdAt).toLocaleDateString()}</span></h4>
                <h3 className="text-base font-semibold mt-1 dark:text-white">{post.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 whitespace-pre-wrap">{post.body}</p>
                <div className="flex items-center gap-4 mt-3 text-xs text-gray-400">
                  <button onClick={() => vote(post._id || post.id)} className="flex items-center gap-1 hover:text-brand-600"><ThumbsUp size={14} /> {voteCount(post)}</button>
                  <button onClick={() => setReplyId(replyId === (post._id || post.id) ? null : (post._id || post.id))} className="flex items-center gap-1 hover:text-brand-600"><MessageSquare size={14} /> {(post.replies?.length || 0)}</button>
                </div>
                {replyId === (post._id || post.id) && (
                  <div className="mt-3 space-y-2">
                    {post.replies?.map((r, i) => (
                      <div key={i} className="p-2 bg-gray-50 dark:bg-gray-800 rounded text-sm">
                        <span className="font-medium text-xs">{r.authorName || 'Anonymous'}: </span>
                        <span className="text-gray-600 dark:text-gray-400">{r.body || r.text}</span>
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <input value={replyText[post._id || post.id] || ''} onChange={e => setReplyText({ ...replyText, [post._id || post.id]: e.target.value })} placeholder="Write a reply..." className="flex-1 px-3 py-1.5 text-xs border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700" />
                      <button onClick={() => submitReply(post._id || post.id)} className="text-xs px-3 py-1.5 bg-brand-600 text-white rounded-lg hover:bg-brand-700">Reply</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {posts.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <MessageSquare size={40} className="mx-auto mb-2 opacity-30" />
                <p className="text-sm">No discussions yet. Start one!</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
