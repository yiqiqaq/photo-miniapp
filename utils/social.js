import { isNotifyEnabled } from './notifySettings';

const STORAGE_KEY = 'social_v1';

function readStore() {
  const store = wx.getStorageSync(STORAGE_KEY);
  if (store && typeof store === 'object') return store;
  return { following: [], followers: [], interactions: [], events: [] };
}

function writeStore(store) {
  wx.setStorageSync(STORAGE_KEY, store);
}

export function getFollowingIds() {
  const { following } = readStore();
  return Array.isArray(following) ? following.map((u) => u.userId) : [];
}

export function getFollowing() {
  const { following } = readStore();
  return Array.isArray(following) ? following : [];
}

export function getFollowers() {
  const { followers } = readStore();
  return Array.isArray(followers) ? followers : [];
}

export function isFollowing(userId) {
  if (!userId && userId !== 0) return false;
  return getFollowingIds().includes(userId);
}

export function followUser(user) {
  if (!user || (!user.userId && user.userId !== 0)) return readStore();
  const store = readStore();
  const exists = (store.following || []).some((u) => u.userId === user.userId);
  if (!exists) {
    store.following = [user, ...(store.following || [])].slice(0, 500);
    // 记录关注事件
    store.events = [
      {
        type: 'follow',
        targetUserId: user.userId,
        time: Date.now(),
      },
      ...(store.events || []),
    ].slice(0, 1000);
    if (isNotifyEnabled('follow')) {
      store.interactions = [
        {
          id: `${Date.now()}_${Math.random().toString(16).slice(2)}`,
          type: 'follow',
          title: '新增关注',
          content: `你关注了 ${user.name || '用户'}`,
          time: Date.now(),
          read: false,
        },
        ...(store.interactions || []),
      ].slice(0, 500);
    }
    writeStore(store);
  }
  return store;
}

export function unfollowUser(userId) {
  const store = readStore();
  store.following = (store.following || []).filter((u) => u.userId !== userId);
  // 记录取消关注事件
  store.events = [
    {
      type: 'unfollow',
      targetUserId: userId,
      time: Date.now(),
    },
    ...(store.events || []),
  ].slice(0, 1000);
  writeStore(store);
  return store;
}

export function markInteractionRead(id) {
  const store = readStore();
  store.interactions = (store.interactions || []).map((it) => (it.id === id ? { ...it, read: true } : it));
  writeStore(store);
  return store;
}

export function getInteractions() {
  const { interactions } = readStore();
  return Array.isArray(interactions) ? interactions : [];
}

export function getFollowStats(days = 7) {
  const { events } = readStore();
  if (!Array.isArray(events) || !events.length) {
    return { follow7: 0, unfollow7: 0 };
  }
  const now = Date.now();
  const cutoff = now - days * 24 * 60 * 60 * 1000;
  let follow7 = 0;
  let unfollow7 = 0;
  events.forEach((e) => {
    if (!e || typeof e.time !== 'number' || e.time < cutoff) return;
    if (e.type === 'follow') follow7 += 1;
    if (e.type === 'unfollow') unfollow7 += 1;
  });
  return { follow7, unfollow7 };
}

