import { useState, useEffect } from 'react'
import { RiTeamLine, RiAddLine, RiHeartLine, RiHeartFill, RiMessage2Line, RiDeleteBinLine, RiSendPlane2Fill } from 'react-icons/ri'
import { communityAPI } from '../api/services'
import { Modal, EmptyState, PageLoader, Tabs, Spinner } from '../components/ui'
import { fmt, getErrMsg } from '../utils/helpers'
import useAuthStore from '../store/authStore'
import toast from 'react-hot-toast'

const CATEGORIES = ['general','crop_tips','weather','market','equipment','question','news']

export default function CommunityPage() {
  const { user } = useAuthStore()
  const [posts,      setPosts]      = useState([])
  const [loading,    setLoading]    = useState(true)
  const [modalOpen,  setModalOpen]  = useState(false)
  const [saving,     setSaving]     = useState(false)
  const [expanded,   setExpanded]   = useState(null) // post _id with comments open
  const [comments,   setComments]   = useState({})
  const [commentInput, setCommentInput] = useState({})
  const [filter,     setFilter]     = useState('all')
  const [form,       setForm]       = useState({ content: '', category: 'general', tags: '' })

  useEffect(() => { fetchPosts() }, [filter])

  const fetchPosts = async () => {
    setLoading(true)
    try {
      const params = { limit: 20 }
      if (filter !== 'all') params.category = filter
      const res = await communityAPI.getPosts(params)
      setPosts(res.data.docs || [])
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setLoading(false) }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    if (!form.content.trim()) return toast.error('Post content is required')
    setSaving(true)
    try {
      const tags = form.tags.split(',').map((t) => t.trim()).filter(Boolean)
      await communityAPI.createPost({ content: form.content, category: form.category, tags })
      toast.success('Post published!')
      setModalOpen(false)
      setForm({ content: '', category: 'general', tags: '' })
      fetchPosts()
    } catch (err) { toast.error(getErrMsg(err)) }
    finally { setSaving(false) }
  }

  const toggleLike = async (post) => {
    try {
      await communityAPI.toggleLike(post._id)
      setPosts((ps) => ps.map((p) => {
        if (p._id !== post._id) return p
        const liked = p.likes?.includes(user._id)
        return {
          ...p,
          likes: liked ? p.likes.filter((id) => id !== user._id) : [...(p.likes || []), user._id],
        }
      }))
    } catch (err) { toast.error(getErrMsg(err)) }
  }

  const loadComments = async (postId) => {
    if (expanded === postId) { setExpanded(null); return }
    setExpanded(postId)
    try {
      const res = await communityAPI.getPost(postId)
      setComments((c) => ({ ...c, [postId]: res.data.comments || [] }))
    } catch (err) { toast.error(getErrMsg(err)) }
  }

  const submitComment = async (postId) => {
    const content = commentInput[postId]?.trim()
    if (!content) return
    try {
      const res = await communityAPI.addComment(postId, { content })
      setComments((c) => ({ ...c, [postId]: [...(c[postId] || []), res.data.comment] }))
      setCommentInput((ci) => ({ ...ci, [postId]: '' }))
      setPosts((ps) => ps.map((p) => p._id === postId ? { ...p, commentsCount: (p.commentsCount || 0) + 1 } : p))
    } catch (err) { toast.error(getErrMsg(err)) }
  }

  const deletePost = async (postId) => {
    try {
      await communityAPI.deletePost(postId)
      setPosts((ps) => ps.filter((p) => p._id !== postId))
      toast.success('Post deleted')
    } catch (err) { toast.error(getErrMsg(err)) }
  }

  const TABS = [{ key: 'all', label: 'All' }, ...CATEGORIES.map((c) => ({ key: c, label: c.replace(/_/g,' ') }))]

  if (loading) return (
    <div className="flex items-center justify-center min-h-[40vh]"><PageLoader /></div>
  )

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in">
      <div className="app-toolbar">
        <h1 className="app-page-title">Community</h1>
        <button type="button" className="btn-primary w-full sm:w-auto justify-center shrink-0" onClick={() => setModalOpen(true)}>
          <RiAddLine size={18} /> New Post
        </button>
      </div>

      <div className="overflow-x-auto scrollbar-hide -mx-1 px-1">
        <Tabs tabs={TABS.slice(0, 6)} active={filter} onChange={setFilter} variant="dark" />
      </div>

      {posts.length === 0 ? (
        <div className="app-panel">
          <EmptyState
            variant="dark"
            icon={RiTeamLine}
            title="No posts yet"
            description="Be the first to share something with the community!"
            action={
              <button type="button" className="btn-primary" onClick={() => setModalOpen(true)}>
                <RiAddLine size={16} /> Create Post
              </button>
            }
          />
        </div>
      ) : (
        <div className="space-y-3 sm:space-y-4">
          {posts.map((post) => {
            const liked = post.likes?.includes(user?._id)
            const isOwn = post.author?._id === user?._id
            return (
              <div key={post._id} className="app-panel">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-green-600/25 border border-green-500/30 flex items-center justify-center shrink-0">
                      <span className="text-green-400 font-bold text-sm">{post.author?.name?.[0]?.toUpperCase()}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-white truncate">{post.author?.name}</p>
                      <p className="text-xs text-zinc-500 truncate">{post.author?.district} • {fmt.timeAgo(post.createdAt)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="badge badge-gray capitalize text-xs">{post.category?.replace(/_/g,' ')}</span>
                    {isOwn && (
                      <button type="button" className="text-zinc-500 hover:text-red-400 transition-colors p-1 rounded-lg hover:bg-white/5" onClick={() => deletePost(post._id)} aria-label="Delete post">
                        <RiDeleteBinLine size={15} />
                      </button>
                    )}
                  </div>
                </div>

                <p className="text-zinc-200 text-sm leading-relaxed mb-3">{post.content}</p>

                {post.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {post.tags.map((t) => (
                      <span key={t} className="text-xs bg-green-500/15 text-green-400 border border-green-500/25 px-2 py-0.5 rounded-full">#{t}</span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-red-400 transition-colors"
                    onClick={() => toggleLike(post)}
                  >
                    {liked ? <RiHeartFill size={16} className="text-red-500" /> : <RiHeartLine size={16} />}
                    {post.likes?.length || 0}
                  </button>
                  <button
                    type="button"
                    className="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-green-400 transition-colors"
                    onClick={() => loadComments(post._id)}
                  >
                    <RiMessage2Line size={16} />
                    {post.commentsCount || 0} comments
                  </button>
                </div>

                {expanded === post._id && (
                  <div className="mt-4 pt-4 border-t border-white/10 space-y-3">
                    {(comments[post._id] || []).map((c) => (
                      <div key={c._id} className="flex gap-2">
                        <div className="w-7 h-7 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center shrink-0">
                          <span className="text-zinc-300 font-semibold text-xs">{c.author?.name?.[0]?.toUpperCase()}</span>
                        </div>
                        <div className="bg-black/30 border border-white/10 rounded-xl px-3 py-2 flex-1 min-w-0">
                          <p className="text-xs font-semibold text-zinc-200">{c.author?.name}</p>
                          <p className="text-xs text-zinc-400 mt-0.5 break-words">{c.content}</p>
                        </div>
                      </div>
                    ))}
                    <div className="flex flex-col sm:flex-row gap-2 mt-2">
                      <input
                        className="flex-1 px-4 py-2.5 rounded-xl text-sm border border-white/15 bg-zinc-900/90 text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-green-500"
                        placeholder="Write a comment..."
                        value={commentInput[post._id] || ''}
                        onChange={(e) => setCommentInput((ci) => ({ ...ci, [post._id]: e.target.value }))}
                        onKeyDown={(e) => e.key === 'Enter' && submitComment(post._id)}
                      />
                      <button type="button" className="btn-primary px-4 py-2.5 sm:self-stretch shrink-0 justify-center" onClick={() => submitComment(post._id)}>
                        <RiSendPlane2Fill size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Create Post Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Post" size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label">What's on your mind?</label>
            <textarea
              className="input min-h-[120px] resize-none"
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              placeholder="Share a farming tip, ask a question, or discuss market news..."
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Category</label>
              <select className="select" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                {CATEGORIES.map((c) => <option key={c} value={c} className="capitalize">{c.replace(/_/g,' ')}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Tags (comma separated)</label>
              <input className="input" value={form.tags} onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))} placeholder="wheat, fertilizer" />
            </div>
          </div>
          <div className="flex gap-3">
            <button type="button" className="btn-ghost flex-1" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={saving}>
              {saving ? <Spinner size={16} /> : 'Publish Post'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
