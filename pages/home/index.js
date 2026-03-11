import Message from 'tdesign-miniprogram/message/index';
import request from '~/api/request';
import { getPosts } from '../../utils/posts';

// 获取应用实例
// const app = getApp()

Page({
  data: {
    enable: false,
    swiperList: [],
    cardInfo: [],
    // 发布
    motto: 'Hello World',
    userInfo: {},
    hasUserInfo: false,
    canIUse: wx.canIUse('button.open-type.getUserInfo'),
    canIUseGetUserProfile: false,
    canIUseOpenData: wx.canIUse('open-data.type.userAvatarUrl') && wx.canIUse('open-data.type.userNickName'), // 如需尝试获取用户信息可改为false
  },
  buildLocalCards() {
    const posts = getPosts().filter((p) => p && p.status !== 'draft');
    const toTag = (text) => ({ text, theme: 'primary' });
    return posts.flatMap((p) =>
      (p.images || []).map((img) => ({
        postId: p.id,
        url: img.url,
        desc: p.desc || '',
        tags: Array.isArray(p.tags) && p.tags.length ? p.tags.slice(0, 3).map(toTag) : [toTag('摄影')],
        watermark: p.watermark || '© 摄影作品分享',
        createdAt: p.createdAt || 0,
      })),
    );
  },
  mergeCards(remoteCards) {
    const localCards = this.buildLocalCards();
    return [...localCards, ...(Array.isArray(remoteCards) ? remoteCards : [])];
  },
  // 生命周期
  async onReady() {
    const [cardRes, swiperRes] = await Promise.all([
      request('/home/cards').then((res) => res.data),
      request('/home/swipers').then((res) => res.data),
    ]);

    const merged = this.mergeCards(cardRes.data);
    this.setData({
      cardInfo: merged,
      focusCardInfo: merged.slice(0, 3),
      swiperList: swiperRes.data,
    });
  },
  onLoad(option) {
    if (wx.getUserProfile) {
      this.setData({
        canIUseGetUserProfile: true,
      });
    }
    if (option.oper) {
      let content = '';
      if (option.oper === 'release') {
        content = '发布成功';
      } else if (option.oper === 'save') {
        content = '保存成功';
      }
      this.showOperMsg(content);
    }
  },
  onRefresh() {
    this.refresh();
  },
  async refresh() {
    this.setData({
      enable: true,
    });
    const [cardRes, swiperRes] = await Promise.all([
      request('/home/cards').then((res) => res.data),
      request('/home/swipers').then((res) => res.data),
    ]);

    setTimeout(() => {
      const merged = this.mergeCards(cardRes.data);
      this.setData({
        enable: false,
        cardInfo: merged,
        focusCardInfo: merged.slice(0, 3),
        swiperList: swiperRes.data,
      });
    }, 1500);
  },
  showOperMsg(content) {
    Message.success({
      context: this,
      offset: [120, 32],
      duration: 4000,
      content,
    });
  },
  goRelease() {
    wx.navigateTo({
      url: '/pages/release/index',
    });
  },
  onCardTap(e) {
    const { postId } = e.currentTarget.dataset;
    if (!postId) return;
    wx.navigateTo({
      url: `/pages/post/index?id=${encodeURIComponent(postId)}`,
    });
  },
});
