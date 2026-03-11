import { buildTokenFromOpenId, getOrCreateWeChatAccount } from '../../utils/auth';

Page({
  data: {
    isCheck: false,
    isSubmit: false,
    loading: false,
    radioValue: '',
  },

  // 用户协议选择变更
  onCheckChange(e) {
    const { value } = e.detail;
    this.setData({
      radioValue: value,
      isCheck: value === 'agree',
      isSubmit: value === 'agree',
    });
  },

  async wechatLogin() {
    if (!this.data.isCheck || this.data.loading) return;
    this.setData({ loading: true });
    try {
      await wx.login();
      const account = getOrCreateWeChatAccount();
      const token = buildTokenFromOpenId(account.openid);
      await wx.setStorageSync('access_token', token);
      await wx.setStorageSync('wechat_openid', account.openid);
      wx.switchTab({ url: `/pages/my/index` });
    } catch (e) {
      wx.showToast({ title: '微信登录失败，请重试', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },
});
