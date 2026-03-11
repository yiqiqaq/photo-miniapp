// pages/chat/index.js
import { isFollowing } from '../../utils/social';

const app = getApp();
const { socket } = app.globalData; // 获取已连接的socketTask

Page({
  /** 页面的初始数据 */
  data: {
    myAvatar: '/static/chat/avatar.png', // 自己的头像
    userId: null, // 对方userId
    avatar: '', // 对方头像
    name: '', // 对方昵称
    messages: [], // 消息列表 { messageId, from, content, time, read }
    input: '', // 输入框内容
    anchor: '', // 消息列表滚动到 id 与之相同的元素的位置
    keyboardHeight: 0, // 键盘当前高度(px)
    canSend: true,
  },

  /** 生命周期函数--监听页面加载 */
  onLoad(options) {
    if (this.getOpenerEventChannel) {
      const eventChannel = this.getOpenerEventChannel();
      if (eventChannel && eventChannel.on) {
        eventChannel.on('update', this.update);
      }
    }
  },

  /** 生命周期函数--监听页面初次渲染完成 */
  onReady() {},

  /** 生命周期函数--监听页面显示 */
  onShow() {},

  /** 生命周期函数--监听页面隐藏 */
  onHide() {},

  /** 生命周期函数--监听页面卸载 */
  onUnload() {
    app.eventBus.off('update', this.update);
  },

  /** 页面相关事件处理函数--监听用户下拉动作 */
  onPullDownRefresh() {},

  /** 页面上拉触底事件的处理函数 */
  onReachBottom() {},

  /** 用户点击右上角分享 */
  onShareAppMessage() {},

  /** 更新数据 */
  update({ userId, avatar, name, messages }) {
    const canSend = isFollowing(userId);
    this.setData({ userId, avatar, name, messages: [...messages], canSend });
    wx.nextTick(this.scrollToBottom);
  },

  /** 处理唤起键盘事件 */
  handleKeyboardHeightChange(event) {
    const { height } = event.detail;
    if (!height) return;
    this.setData({ keyboardHeight: height });
    wx.nextTick(this.scrollToBottom);
  },

  /** 处理收起键盘事件 */
  handleBlur() {
    this.setData({ keyboardHeight: 0 });
  },

  /** 处理输入事件 */
  handleInput(event) {
    this.setData({ input: event.detail.value });
  },

  /** 发送消息 */
  sendMessage() {
    const { userId, messages, input: content } = this.data;
    if (!content) return;
    if (!isFollowing(userId)) {
      wx.showToast({ title: '关注后才能给作者发消息', icon: 'none' });
      return;
    }
    const message = { messageId: null, from: 0, type: 'text', content, time: Date.now(), read: true };
    messages.push(message);
    this.setData({ input: '', messages });
    socket.send(JSON.stringify({ type: 'message', data: { userId, content } }));
    wx.nextTick(this.scrollToBottom);
  },

  chooseImage() {
    const { userId, messages } = this.data;
    if (!isFollowing(userId)) {
      wx.showToast({ title: '关注后才能给作者发消息', icon: 'none' });
      return;
    }
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album'],
      success: (res) => {
        const filePath = res.tempFilePaths?.[0];
        if (!filePath) return;
        const message = { messageId: null, from: 0, type: 'image', content: filePath, time: Date.now(), read: true };
        messages.push(message);
        this.setData({ messages });
        socket.send(JSON.stringify({ type: 'message', data: { userId, image: filePath } }));
        wx.nextTick(this.scrollToBottom);
      },
    });
  },

  /** 消息列表滚动到底部 */
  scrollToBottom() {
    this.setData({ anchor: 'bottom' });
  },
});
