// pages/release/index.js
import { addPost } from '../../utils/posts';
import { getOrCreateWeChatOpenId } from '../../utils/auth';

Page({
  /**
   * 页面的初始数据
   */
  data: {
    originFiles: [],
    gridConfig: {
      column: 4,
      width: 160,
      height: 160,
    },
    config: {
      count: 1,
    },
    tags: ['风光', '街拍', '人像', '夜景', '旅行', '城市', '胶片', '黑白', '建筑', '自然'],
    selectedTags: ['风光'],
    desc: '',
    watermarkText: wx.getStorageSync('photo_watermark') || '© 摄影作品分享',
    location: null,
    locationText: '',
    canvasW: 10,
    canvasH: 10,
    isProcessing: false,
  },
  onDescChange(e) {
    const { value } = e.detail;
    this.setData({ desc: value });
  },
  onWatermarkChange(e) {
    const { value } = e.detail;
    this.setData({ watermarkText: value });
    wx.setStorageSync('photo_watermark', value);
  },
  onTagToggle(e) {
    const tag = e.currentTarget.dataset.tag;
    const checked = !!e.detail?.checked;
    const { selectedTags } = this.data;
    const next = checked ? Array.from(new Set([...selectedTags, tag])) : selectedTags.filter((t) => t !== tag);
    this.setData({ selectedTags: next });
  },
  async handleSuccess(e) {
    const { files } = e.detail;
    // 选图后：把水印“写死”进每一张图片，并用新文件覆盖预览/保存
    await this.processFilesWithWatermark(files);
  },
  handleRemove(e) {
    const { index } = e.detail;
    const { originFiles } = this.data;
    originFiles.splice(index, 1);
    this.setData({
      originFiles,
    });
  },
  gotoMap() {
    wx.chooseLocation({
      success: (res) => {
        const { name, address, latitude, longitude } = res || {};
        const locationText = name || address || '';
        this.setData({
          location: { name, address, latitude, longitude },
          locationText,
        });
      },
      fail: () => {
        // 用户取消或权限问题：不打断发布流程
      },
    });
  },
  saveDraft() {
    this.persistPost({ status: 'draft' });
    wx.reLaunch({ url: `/pages/home/index?oper=save` });
  },
  release() {
    this.persistPost({ status: 'published' });
    wx.reLaunch({ url: `/pages/home/index?oper=release` });
  },
  async processFilesWithWatermark(files) {
    if (!Array.isArray(files) || !files.length) {
      this.setData({ originFiles: [] });
      return;
    }
    if (this.data.isProcessing) return;
    this.setData({ isProcessing: true });

    const text = (this.data.watermarkText || '').trim() || '© 摄影作品分享';
    const next = [];

    for (const f of files) {
      const src = f?.url || f?.path;
      if (!src) continue;
      try {
        const watermarkedPath = await this.createWatermarkedTempFile(src, text);
        next.push({
          ...f,
          url: watermarkedPath,
          type: 'image',
          originUrl: src,
        });
      } catch (err) {
        // 失败则回退原图，避免阻塞用户操作
        next.push({
          ...f,
          url: src,
          type: 'image',
        });
      }
    }

    this.setData({ originFiles: next, isProcessing: false });
  },
  createWatermarkedTempFile(src, text) {
    return new Promise((resolve, reject) => {
      wx.getImageInfo({
        src,
        success: (img) => {
          const width = Math.max(1, Math.floor(img.width || 1));
          const height = Math.max(1, Math.floor(img.height || 1));
          this.setData({ canvasW: width, canvasH: height });

          const ctx = wx.createCanvasContext('wmCanvas', this);
          ctx.clearRect(0, 0, width, height);
          ctx.drawImage(img.path, 0, 0, width, height);

          const padding = Math.max(16, Math.floor(width * 0.02));
          const fontSize = Math.max(18, Math.floor(width * 0.035));
          ctx.setFontSize(fontSize);
          ctx.setTextBaseline('bottom');

          // 背景半透明胶囊
          const metricsWidth = Math.min(width - padding * 2, Math.floor(text.length * fontSize * 0.62));
          const boxH = Math.floor(fontSize * 1.6);
          const boxW = metricsWidth + Math.floor(padding * 1.2);
          const x = width - padding - boxW;
          const y = height - padding;

          ctx.setFillStyle('rgba(0,0,0,0.28)');
          this.fillRoundRect(ctx, x, y - boxH, boxW, boxH, Math.floor(boxH / 2));

          ctx.setFillStyle('rgba(255,255,255,0.92)');
          ctx.fillText(text, x + Math.floor(padding * 0.6), y - Math.floor(padding * 0.15));

          ctx.draw(false, () => {
            wx.canvasToTempFilePath(
              {
                canvasId: 'wmCanvas',
                width,
                height,
                destWidth: width,
                destHeight: height,
                fileType: 'jpg',
                quality: 0.92,
                success: (res) => resolve(res.tempFilePath),
                fail: (e) => reject(e),
              },
              this,
            );
          });
        },
        fail: (e) => reject(e),
      });
    });
  },
  fillRoundRect(ctx, x, y, w, h, r) {
    const radius = Math.max(0, Math.min(r, Math.floor(Math.min(w, h) / 2)));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
    ctx.fill();
  },
  persistPost({ status }) {
    const { originFiles, desc, watermarkText, selectedTags, location } = this.data;
    const images = (originFiles || [])
      .filter((f) => f && f.type === 'image' && (f.url || f.path))
      .map((f) => ({
        url: f.url || f.path,
      }));

    if (!images.length) return;

    const watermark = (watermarkText || '').trim() || wx.getStorageSync('photo_watermark') || '© 摄影作品分享';
    const authorId = wx.getStorageSync('wechat_openid') || getOrCreateWeChatOpenId();
    const authorName = wx.getStorageSync('profile_name') || '用户';
    const authorAvatar = wx.getStorageSync('profile_avatar') || '/static/chat/avatar.png';
    addPost({
      id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
      author: {
        userId: authorId,
        name: authorName,
        avatar: authorAvatar,
      },
      desc: desc || '',
      images,
      status,
      watermark,
      tags: Array.isArray(selectedTags) ? selectedTags : [],
      location: location || null,
      createdAt: Date.now(),
    });
  },
});
