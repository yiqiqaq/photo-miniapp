import { getAllFeedback, isAdmin, submitFeedback } from '../../utils/feedback';

function formatTime(time) {
  const d = new Date(time);
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const h = d.getHours();
  const mm = `${d.getMinutes()}`.padStart(2, '0');
  return `${m}/${day} ${h}:${mm}`;
}

Page({
  data: {
    content: '',
    admin: false,
    feedbackList: [],
  },

  onShow() {
    const admin = isAdmin();
    this.setData({ admin });
    if (admin) this.loadAdminList();
  },

  loadAdminList() {
    const list = getAllFeedback()
      .slice()
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .map((x) => ({
        ...x,
        timeText: x.createdAt ? formatTime(x.createdAt) : '',
      }));
    this.setData({ feedbackList: list });
  },

  onContentChange(e) {
    this.setData({ content: e.detail.value || '' });
  },

  onCancel() {
    wx.navigateBack();
  },

  onConfirm() {
    const { content } = this.data;
    const res = submitFeedback(content);
    if (!res.ok) {
      wx.showToast({ title: '请输入反馈内容', icon: 'none' });
      return;
    }
    this.setData({ content: '' });
    wx.showToast({ title: '已提交', icon: 'none' });
    if (this.data.admin) this.loadAdminList();
  },
});

