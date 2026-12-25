import { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bookmark,
  Camera,
  Flag,
  Heart,
  MessageSquare,
  Plus,
  Search,
  Send,
  X,
} from 'lucide-react';
import type {
  CommunityPostCategory,
  CommunityPostItem,
  CommunityPostType,
  UserProfile,
} from '@/types';
import { queryCommunityPosts } from '@/utils/communityPhase4';
import { uploadMediaImage } from '@/services/storageService';
import { Avatar } from '@/components/ui/Avatar';

interface Props {
  currentUser: UserProfile;
  posts: CommunityPostItem[];
  onCreatePost: (payload: {
    postType: CommunityPostType;
    category: CommunityPostCategory;
    city: string;
    title: string;
    body: string;
    photoUrl?: string;
    pollOptions?: string[];
  }) => void;
  onToggleLike: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onAddComment: (postId: string, body: string) => void;
  onVotePoll: (postId: string, optionIndex: number) => void;
  onReportPost: (post: CommunityPostItem, reason: string) => void;
}

const CATEGORIES: (CommunityPostCategory | 'all')[] = [
  'all',
  'Housing Question',
  'Community Poll',
  'Local Tip',
  'Moving Experience',
  'Coliving Advice',
];

export function CommunityFeedTab({
  currentUser,
  posts,
  onCreatePost,
  onToggleLike,
  onToggleSave,
  onAddComment,
  onVotePoll,
  onReportPost,
}: Props) {
  const [categoryFilter, setCategoryFilter] = useState<CommunityPostCategory | 'all'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'popular'>('recent');
  const [savedOnly, setSavedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [pageLimit, setPageLimit] = useState(4);

  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [reportedIds, setReportedIds] = useState<string[]>([]);

  // Composer Modal state
  const [showComposer, setShowComposer] = useState(false);
  const [postType, setPostType] = useState<CommunityPostType>('discussion');
  const [category, setCategory] = useState<CommunityPostCategory>('Local Tip');
  const [city, setCity] = useState(currentUser.city || 'Ahmedabad');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [composerErr, setComposerErr] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const allFilteredPosts = useMemo(() => {
    const base = queryCommunityPosts(posts, {
      category: categoryFilter,
      sortBy,
      savedOnly,
    });
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.body.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q)
    );
  }, [posts, categoryFilter, sortBy, savedOnly, searchQuery]);

  const totalMatchingCount = allFilteredPosts.length;

  const visiblePosts = useMemo(
    () => allFilteredPosts.slice(0, pageLimit),
    [allFilteredPosts, pageLimit]
  );

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setComposerErr('');
    setUploading(true);
    const { url, error } = await uploadMediaImage(file, {
      userId: currentUser.id,
      folder: 'listings',
      isDemo: currentUser.isDemo,
    });
    setUploading(false);
    if (error || !url) {
      setComposerErr(error || 'Unable to upload photo.');
    } else {
      setPhotoUrl(url);
    }
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    setComposerErr('');
    if (!title.trim()) {
      setComposerErr('Please enter a title or question.');
      return;
    }
    const cleanOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
    if (postType === 'poll' && cleanOptions.length < 2) {
      setComposerErr('Polls require at least 2 options.');
      return;
    }

    onCreatePost({
      postType,
      category: postType === 'poll' ? 'Community Poll' : category,
      city: city.trim() || currentUser.city || 'Ahmedabad',
      title: title.trim(),
      body: body.trim(),
      photoUrl: photoUrl || undefined,
      pollOptions: postType === 'poll' ? cleanOptions : undefined,
    });

    setTitle('');
    setBody('');
    setPhotoUrl('');
    setPollOptions(['', '']);
    setShowComposer(false);
  };

  return (
    <div className="space-y-4">
      {/* Header + Create Trigger */}
      <div className="bg-white rounded-[24px] p-4 shadow-[0_10px_28px_rgba(24,22,20,0.05)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-extrabold text-[#181614]">
            Community Feed &amp; Polls
          </h2>
          <p className="text-xs text-[#646561] mt-0.5">
            Ask local housing questions, vote on flatmate polls, and share verified neighborhood tips.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowComposer(true)}
          className="px-4 py-2 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-[#181614] text-xs font-bold flex items-center justify-center gap-1.5 shadow-[0_6px_16px_rgba(250,167,91,0.3)] shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Post or Poll</span>
        </button>
      </div>

      {/* Keyword Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#FAA75B] absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Search posts, questions, polls, or cities..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-8 py-3 rounded-[18px] bg-white text-xs text-[#181614] placeholder:text-[#8E8F8B] outline-none shadow-[0_6px_20px_rgba(24,22,20,0.04)] focus:ring-4 focus:ring-[#FDF1E4]"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear feed search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8E8F8B] hover:text-[#181614]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Category & Sort Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold shrink-0 transition ${
                categoryFilter === cat
                  ? 'bg-[#363E47] text-white shadow-xs'
                  : 'bg-white text-[#646561] shadow-[0_4px_12px_rgba(24,22,20,0.04)] hover:text-[#181614]'
              }`}
            >
              {cat === 'all' ? 'All Topics' : cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition ${
              savedOnly
                ? 'bg-[#FDF1E4] text-[#DD6F2E]'
                : 'bg-white text-[#646561] shadow-[0_4px_12px_rgba(24,22,20,0.04)]'
            }`}
          >
            Saved
          </button>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recent' | 'popular')}
            aria-label="Sort community feed"
            className="px-3 py-1.5 rounded-xl bg-white border border-[#EAE8E3] text-[11px] font-bold text-[#181614] outline-none"
          >
            <option value="recent">Most Recent</option>
            <option value="popular">Most Helpful</option>
          </select>
        </div>
      </div>

      {/* Empty State */}
      {visiblePosts.length === 0 ? (
        <div className="bg-white rounded-[24px] p-10 text-center space-y-2 shadow-[0_10px_28px_rgba(24,22,20,0.05)]">
          <MessageSquare className="w-8 h-8 text-[#D6D3CB] mx-auto" />
          <p className="text-sm font-bold text-[#181614]">No posts match this filter yet</p>
          <p className="text-xs text-[#646561]">
            Start a local housing question or poll to get advice from flatmates in {currentUser.city}.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {visiblePosts.map((post) => {
            const totalPollVotes = post.poll
              ? post.poll.options.reduce((sum, o) => sum + o.votes, 0)
              : 0;
            const isExpanded = expandedPostId === post.id;
            const isReported = reportedIds.includes(post.id);

            return (
              <article
                key={post.id}
                className="bg-white rounded-[24px] p-4 sm:p-5 shadow-[0_10px_28px_rgba(24,22,20,0.05)] space-y-3"
              >
                {/* Author Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      src={post.authorAvatar || undefined}
                      name={post.authorName}
                      size="sm"
                      className="w-9 h-9 rounded-full shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#181614] truncate">{post.authorName}</p>
                      <p className="text-[11px] text-[#646561] truncate">
                        {post.city} • {new Date(post.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FDF1E4] text-[#DD6F2E] text-[10px] font-bold shrink-0">
                    {post.category}
                  </span>
                </div>

                {/* Title & Body */}
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[#181614] leading-snug">
                    {post.title}
                  </h3>
                  {post.body && (
                    <p className="text-xs sm:text-sm text-[#646561] mt-1.5 leading-relaxed whitespace-pre-line">
                      {post.body}
                    </p>
                  )}
                </div>

                {post.photoUrl && (
                  <img
                    src={post.photoUrl}
                    alt={post.title}
                    className="w-full max-h-64 object-cover rounded-2xl"
                  />
                )}

                {/* Poll Block */}
                {post.poll && (
                  <div className="p-3.5 rounded-2xl bg-[#FAFAFB] space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#646561]">
                      <span className="flex items-center gap-1">
                        <BarChart3 className="w-3.5 h-3.5 text-[#FAA75B]" />
                        <span>Community Poll</span>
                      </span>
                      <span>
                        {totalPollVotes} vote{totalPollVotes === 1 ? '' : 's'}
                        {post.poll.votedOptionIndex !== null ? ' • You voted' : ' • Pick one'}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {post.poll.options.map((opt, idx) => {
                        const pct =
                          totalPollVotes > 0 ? Math.round((opt.votes / totalPollVotes) * 100) : 0;
                        const isMine = post.poll?.votedOptionIndex === idx;
                        const hasVoted = post.poll?.votedOptionIndex !== null;

                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={hasVoted}
                            onClick={() => onVotePoll(post.id, idx)}
                            className={`w-full text-left relative overflow-hidden rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                              isMine
                                ? 'border-[#FAA75B] bg-[#FDF1E4]/75 text-[#9A471A]'
                                : hasVoted
                                ? 'border-[#EAE8E3] bg-white text-[#646561]'
                                : 'border-[#EAE8E3] bg-white hover:border-[#FAA75B] text-[#181614]'
                            }`}
                          >
                            {hasVoted && (
                              <span
                                className={`absolute inset-y-0 left-0 ${
                                  isMine ? 'bg-[#FAA75B]/25' : 'bg-[#F5F4F2]'
                                } transition-all`}
                                style={{ width: `${pct}%` }}
                              />
                            )}
                            <span className="relative flex items-center justify-between gap-2">
                              <span>
                                {opt.label}
                                {isMine ? ' ✓' : ''}
                              </span>
                              {hasVoted && <span className="font-bold">{pct}%</span>}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Action Bar */}
                <div className="pt-2 border-t border-[#F1EFEA] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleLike(post.id)}
                      className={`inline-flex items-center gap-1 text-xs font-bold transition ${
                        post.isLiked ? 'text-rose-600' : 'text-[#646561] hover:text-[#181614]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${post.isLiked ? 'fill-rose-600' : ''}`} />
                      <span>{post.likesCount}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedPostId(isExpanded ? null : post.id)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#646561] hover:text-[#181614]"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>
                        {post.comments.length} {post.comments.length === 1 ? 'Reply' : 'Replies'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleSave(post.id)}
                      className={`inline-flex items-center gap-1 text-xs font-bold transition ${
                        post.isSaved ? 'text-[#DD6F2E]' : 'text-[#646561] hover:text-[#181614]'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${post.isSaved ? 'fill-[#FAA75B] text-[#FAA75B]' : ''}`} />
                      <span>{post.isSaved ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isReported}
                    onClick={() => {
                      onReportPost(post, 'Inappropriate or misleading community post');
                      setReportedIds((prev) => [...prev, post.id]);
                    }}
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                      isReported
                        ? 'text-amber-600'
                        : 'text-[#8E8F8B] hover:text-rose-600'
                    }`}
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{isReported ? 'Reported' : 'Report'}</span>
                  </button>
                </div>

                {/* Comments Drawer */}
                {isExpanded && (
                  <div className="pt-2 space-y-2.5 animate-fade-in">
                    {post.comments.length === 0 ? (
                      <p className="text-[11px] text-[#8E8F8B]">
                        No replies yet — share your experience!
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {post.comments.map((c) => (
                          <div
                            key={c.id}
                            className="p-2.5 rounded-xl bg-[#FAFAFB] text-xs"
                          >
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-[#181614]">{c.authorName}</span>
                              <span className="text-[#8E8F8B]">
                                {new Date(c.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            <p className="text-[#646561] mt-1 leading-relaxed">{c.body}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const text = (commentDrafts[post.id] || '').trim();
                        if (!text) return;
                        onAddComment(post.id, text);
                        setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        placeholder="Write a helpful reply..."
                        value={commentDrafts[post.id] || ''}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        className="flex-1 px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs outline-none focus:border-[#FAA75B]"
                      />
                      <button
                        type="submit"
                        className="p-2 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-[#181614]"
                        aria-label="Send reply"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })}

          {/* Pagination Control */}
          {visiblePosts.length < totalMatchingCount && (
            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => setPageLimit((n) => n + 4)}
                className="px-5 py-2.5 rounded-xl bg-white hover:bg-[#FDF1E4] text-xs font-bold text-[#181614] shadow-[0_6px_16px_rgba(24,22,20,0.05)] transition"
              >
                Load more posts ({totalMatchingCount - visiblePosts.length} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Composer Modal */}
      {showComposer && (
        <div className="fixed inset-0 z-[90] bg-[#181614]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-[28px] p-5 shadow-2xl space-y-3.5 max-h-[90vh] overflow-y-auto animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#181614]">
                Create Community Post
              </h3>
              <button
                type="button"
                onClick={() => setShowComposer(false)}
                className="w-8 h-8 rounded-full bg-[#F5F4F2] text-[#181614] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {composerErr && (
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-medium">
                {composerErr}
              </div>
            )}

            <form onSubmit={handlePublish} className="space-y-3">
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'discussion' as const, label: 'Tip / Story' },
                  { id: 'question' as const, label: 'Question' },
                  { id: 'poll' as const, label: 'Poll' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPostType(opt.id)}
                    className={`py-2 rounded-xl text-xs font-bold transition ${
                      postType === opt.id
                        ? 'bg-[#FAA75B] text-[#181614] shadow-xs'
                        : 'bg-[#F5F4F2] text-[#646561]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#646561] mb-1">
                    Category
                  </label>
                  <select
                    value={postType === 'poll' ? 'Community Poll' : category}
                    disabled={postType === 'poll'}
                    onChange={(e) => setCategory(e.target.value as CommunityPostCategory)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs"
                  >
                    <option value="Local Tip">Local Tip</option>
                    <option value="Housing Question">Housing Question</option>
                    <option value="Moving Experience">Moving Experience</option>
                    <option value="Coliving Advice">Coliving Advice</option>
                    <option value="Community Poll">Community Poll</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#646561] mb-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#646561] mb-1">
                  Title / Question *
                </label>
                <input
                  type="text"
                  placeholder={
                    postType === 'poll'
                      ? 'e.g., Preferred grocery split method in a 3BHK?'
                      : 'e.g., Best calm residential lanes near Navrangpura?'
                  }
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs outline-none focus:border-[#FAA75B]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#646561] mb-1">Details</label>
                <textarea
                  rows={3}
                  placeholder="Share context or helpful neighborhood tips..."
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs outline-none focus:border-[#FAA75B] resize-none"
                />
              </div>

              {postType === 'poll' && (
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold text-[#646561]">
                    Poll Options (2–4)
                  </label>
                  {pollOptions.map((opt, idx) => (
                    <input
                      key={idx}
                      type="text"
                      placeholder={`Option ${idx + 1}`}
                      value={opt}
                      onChange={(e) =>
                        setPollOptions((prev) =>
                          prev.map((v, i) => (i === idx ? e.target.value : v))
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl bg-[#FAFAFB] border border-[#EAE8E3] text-xs"
                    />
                  ))}
                  {pollOptions.length < 4 && (
                    <button
                      type="button"
                      onClick={() => setPollOptions((prev) => [...prev, ''])}
                      className="text-xs font-bold text-[#DD6F2E] hover:underline"
                    >
                      + Add option
                    </button>
                  )}
                </div>
              )}

              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="px-3 py-1.5 rounded-xl bg-[#F5F4F2] hover:bg-[#EAE8E3] text-[#181614] text-xs font-bold flex items-center gap-1.5"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{uploading ? 'Uploading...' : photoUrl ? 'Change Photo' : 'Attach Photo'}</span>
                  </button>
                  {photoUrl && (
                    <button
                      type="button"
                      onClick={() => setPhotoUrl('')}
                      className="text-xs text-rose-600 font-bold"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="w-full py-2.5 rounded-xl bg-[#FAA75B] hover:bg-[#F2923E] text-[#181614] text-sm font-bold shadow-[0_6px_16px_rgba(250,167,91,0.3)]"
              >
                Publish to Community
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
