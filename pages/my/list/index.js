import { getPosts } from '../../../utils/posts';
import { getOrCreateWeChatOpenId } from '../../../utils/auth';

Page({
  data: {
    type: 'published',
    title: '已发布',
    cards: [],
  },

  onLoad(options) {
    const type = options?.type === 'draft' ? 'draft' : 'published';
    const title = type === 'draft' ? '草稿箱' : '已发布';
    this.setData({ type, title });
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const openid = wx.getStorageSync('wechat_openid') || getOrCreateWeChatOpenId();
    const posts = getPosts().filter(
      (p) => p && p.author && p.author.userId === openid && p.status === this.data.type,
    );
    const toTag = (text) => ({ text, theme: 'primary' });
    const cards = posts.map((p) => ({
      postId: p.id,
      url: p.images?.[0]?.url || '',
      desc: p.desc || '',
      tags: Array.isArray(p.tags) && p.tags.length ? p.tags.slice(0, 3).map(toTag) : [toTag('摄影')],
      watermark: p.watermark || '© 摄影作品分享',
    }));
    this.setData({ cards });
  },

  onCardTap(e) {
    const { postId } = e.currentTarget.dataset;
    if (!postId) return;
    wx.navigateTo({
      url: `/pages/post/index?id=${encodeURIComponent(postId)}`,
    });
  },
});

