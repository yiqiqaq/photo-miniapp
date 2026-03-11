import { getOrCreateWeChatOpenId } from './auth';

const STORAGE_KEY = 'feedback_v1';

function readAll() {
  const list = wx.getStorageSync(STORAGE_KEY);
  return Array.isArray(list) ? list : [];
}

function writeAll(list) {
  wx.setStorageSync(STORAGE_KEY, list);
}

export function submitFeedback(content) {
  const text = (content || '').trim();
  if (!text) return { ok: false };
  const openid = getOrCreateWeChatOpenId();
  const item = {
    id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
    openid,
    content: text,
    createdAt: Date.now(),
  };
  const all = [item, ...readAll()].slice(0, 500);
  writeAll(all);
  return { ok: true, item };
}

export function getAllFeedback() {
  return readAll();
}

export function isAdmin() {
  const openid = wx.getStorageSync('wechat_openid') || getOrCreateWeChatOpenId();
  const adminOpenid = wx.getStorageSync('admin_openid');
  return !!(adminOpenid && openid && adminOpenid === openid);
}

