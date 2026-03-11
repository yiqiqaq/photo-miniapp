import request from '~/api/request';
import useToastBehavior from '~/behaviors/useToast';
import { getFollowing, getFollowers } from '../../utils/social';

Page({
  behaviors: [useToastBehavior],

  data: {
    isLoad: false,
    personalInfo: {},
    followingCount: 0,
    followerCount: 0,
    gridList: [
      {
        name: '已发布',
        icon: 'upload',
        type: 'published',
        url: '/pages/my/list/index?type=published',
      },
      {
        name: '草稿箱',
        icon: 'file-copy',
        type: 'draft',
        url: '/pages/my/list/index?type=draft',
      },
    ],

    settingList: [
      { name: '联系客服', icon: 'service', type: 'service', url: '/pages/feedback/index' },
      { name: '设置', icon: 'setting', type: 'setting', url: '/pages/setting/index' },
    ],
  },

  async onShow() {
    const Token = wx.getStorageSync('access_token');
    const personalInfo = await this.getPersonalInfo();

    if (Token) {
      wx.setStorageSync('profile_name', personalInfo?.name || '');
      wx.setStorageSync('profile_avatar', personalInfo?.image || '');
      this.setData({
        isLoad: true,
        personalInfo,
        followingCount: getFollowing().length,
        followerCount: getFollowers().length,
      });
    }
  },

  async getPersonalInfo() {
    const info = await request('/api/genPersonalInfo').then((res) => res.data.data);
    return info;
  },

  onLogin(e) {
    wx.navigateTo({
      url: '/pages/login/login',
    });
  },

  onNavigateTo() {
    wx.navigateTo({ url: `/pages/my/info-edit/index` });
  },

  onEleClick(e) {
    const { name, url } = e.currentTarget.dataset;
    if (url) {
      wx.navigateTo({ url });
      return;
    }
    this.onShowToast('#t-toast', name);
  },
});
