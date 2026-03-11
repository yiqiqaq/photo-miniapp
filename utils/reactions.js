import { getOrCreateWeChatOpenId } from './auth';

const STORAGE_KEY = 'post_reactions_v1';

function readStore() {
  const store = wx.getStorageSync(STORAGE_KEY);
  if (store && typeof store === 'object') return store;
  return { likes: {}, favorites: {}, likedBy: {}, favoritedBy: {} };
}

function writeStore(store) {
  wx.setStorageSync(STORAGE_KEY, store);
}

function getViewer() {
  return wx.getStorageSync('wechat_openid') || getOrCreateWeChatOpenId();
}

export function getReactionCounts(postId) {
  const store = readStore();
  return {
    likes: Number(store.likes?.[postId] || 0),
    favorites: Number(store.favorites?.[postId] || 0),
  };
}

export function getMyReactionState(postId) {
  const store = readStore();
  const viewer = getViewer();
  return {
    liked: !!store.likedBy?.[viewer]?.[postId],
    favorited: !!store.favoritedBy?.[viewer]?.[postId],
  };
}

export function toggleLike(postId) {
  const store = readStore();
  const viewer = getViewer();
  store.likedBy = store.likedBy || {};
  store.likedBy[viewer] = store.likedBy[viewer] || {};
  const cur = !!store.likedBy[viewer][postId];
  store.likedBy[viewer][postId] = cur ? 0 : 1;
  store.likes = store.likes || {};
  store.likes[postId] = Math.max(0, Number(store.likes[postId] || 0) + (cur ? -1 : 1));
  writeStore(store);
  return { ...getReactionCounts(postId), ...getMyReactionState(postId) };
}

export function toggleFavorite(postId) {
  const store = readStore();
  const viewer = getViewer();
  store.favoritedBy = store.favoritedBy || {};
  store.favoritedBy[viewer] = store.favoritedBy[viewer] || {};
  const cur = !!store.favoritedBy[viewer][postId];
  store.favoritedBy[viewer][postId] = cur ? 0 : 1;
  store.favorites = store.favorites || {};
  store.favorites[postId] = Math.max(0, Number(store.favorites[postId] || 0) + (cur ? -1 : 1));
  writeStore(store);
  return { ...getReactionCounts(postId), ...getMyReactionState(postId) };
}

