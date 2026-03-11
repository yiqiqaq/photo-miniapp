import { getPosts } from '../../utils/posts';
import { addBrowseHistory, commitViewIfEligible, getMinViewMs, getViewCount, hasCounted } from '../../utils/views';
import { addComment, getComments } from '../../utils/comments';
import { getMyReactionState, getReactionCounts, toggleFavorite, toggleLike } from '../../utils/reactions';
import { followUser, isFollowing } from '../../utils/social';
import { getOrCreateWeChatOpenId } from '../../utils/auth';

Page({
  data: {
    navTitle: '作品',
    postId: '',
    coverUrl: '',
    desc: '',
    tags: [],
    watermark: '',
    locationText: '',
    views: 0,

    authorId: '',
    authorName: '',
    authorAvatar: '',
    showFollow: false,
    isFollowingAuthor: false,

    comments: [],
    commentValue: '',

    likes: 0,
    favorites: 0,
    liked: false,
    favorited: false,
  },

  _startAt: 0,
  _timer: null,
  _committed: false,

  onLoad(options) {
    const postId = options?.id ? decodeURIComponent(options.id) : '';
    const post = getPosts().find((p) => p && p.id === postId);

    addBrowseHistory(postId);

    const authorId = post?.author?.userId || '';
    const authorName = post?.author?.name || '用户';
    const authorAvatar = post?.author?.avatar || '/static/chat/avatar.png';
    const myId = wx.getStorageSync('wechat_openid') || getOrCreateWeChatOpenId();
    const showFollow = !!authorId && authorId !== myId;
    const isFollowingAuthor = showFollow ? isFollowing(authorId) : false;

    const coverUrl = post?.images?.[0]?.url || '';
    const locationText = post?.location?.name || post?.location?.address || '';
    const tags = Array.isArray(post?.tags) ? post.tags : [];
    const comments = getComments(postId);
    const counts = getReactionCounts(postId);
    const state = getMyReactionState(postId);

    this.setData({
      navTitle: `${authorName}作品`,
      postId,
      coverUrl,
      desc: post?.desc || '',
      tags,
      watermark: post?.watermark || '',
      locationText,
      views: getViewCount(postId),

      authorId,
      authorName,
      authorAvatar,
      showFollow,
      isFollowingAuthor,

      comments,
      likes: counts.likes,
      favorites: counts.favorites,
      liked: state.liked,
      favorited: state.favorited,
    });

    this._startAt = Date.now();
    this._committed = false;

    const minMs = getMinViewMs();
    if (!hasCounted(postId)) {
      this._timer = setTimeout(() => {
        this.tryCommit();
      }, minMs + 80);
    }
  },

  onUnload() {
    if (this._timer) clearTimeout(this._timer);
    this.tryCommit();
  },

  tryCommit() {
    if (this._committed) return;
    const { postId } = this.data;
    if (!postId) return;
    const duration = Date.now() - (this._startAt || Date.now());
    const res = commitViewIfEligible(postId, duration);
    if (res.ok) {
      this._committed = true;
      this.setData({
        views: getViewCount(postId),
      });
    }
  },

  onAuthorTap() {
    // 预留：进入作者主页
  },

  onFollowTap(e) {
    if (!this.data.showFollow) return;
    if (this.data.isFollowingAuthor) return;
    followUser({ userId: this.data.authorId, name: this.data.authorName, avatar: this.data.authorAvatar });
    this.setData({ isFollowingAuthor: true });
    wx.showToast({ title: '已关注', icon: 'none' });
  },

  onCommentInput(e) {
    this.setData({ commentValue: e.detail.value || '' });
  },

  submitComment() {
    const { postId, commentValue } = this.data;
    if (!commentValue || !commentValue.trim()) {
      wx.showToast({ title: '请输入评论', icon: 'none' });
      return;
    }
    const res = addComment(postId, commentValue);
    if (!res.ok) return;
    this.setData({
      commentValue: '',
      comments: getComments(postId),
    });
  },

  toggleLike() {
    const { postId } = this.data;
    const next = toggleLike(postId);
    this.setData({
      likes: next.likes,
      favorites: next.favorites,
      liked: next.liked,
      favorited: next.favorited,
    });
  },

  toggleFavorite() {
    const { postId } = this.data;
    const next = toggleFavorite(postId);
    this.setData({
      likes: next.likes,
      favorites: next.favorites,
      liked: next.liked,
      favorited: next.favorited,
    });
  },
});

