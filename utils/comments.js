import { getOrCreateWeChatOpenId } from './auth';

const STORAGE_KEY = 'post_comments_v1';

function readStore() {
  const store = wx.getStorageSync(STORAGE_KEY);
  if (store && typeof store === 'object') return store;
  return {};
}

function writeStore(store) {
  wx.setStorageSync(STORAGE_KEY, store);
}

export function getComments(postId) {
  const store = readStore();
  const list = store[postId];
  return Array.isArray(list) ? list : [];
}

export function addComment(postId, content) {
  const text = (content || '').trim();
  if (!postId || !text) return { ok: false };
  const openid = wx.getStorageSync('wechat_openid') || getOrCreateWeChatOpenId();
  const name = wx.getStorageSync('profile_name') || '用户';
  const avatar = wx.getStorageSync('profile_avatar') || '/static/chat/avatar.png';
  const store = readStore();
  const list = getComments(postId);
  const item = {
    id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
    postId,
    authorId: openid,
    authorName: name,
    authorAvatar: avatar,
    content: text,
    createdAt: Date.now(),
  };
  const next = [...list, item].slice(-500);
  store[postId] = next;
  writeStore(store);
  return { ok: true, item };
}

