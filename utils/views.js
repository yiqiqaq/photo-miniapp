import { getPosts } from './posts';

const STORAGE_KEY = 'post_views_v1';
const VIEWER_ID_KEY = 'viewer_id_v1';
const MIN_VIEW_MS = 2 * 60 * 1000; // 2 minutes
const HISTORY_LIMIT = 10;

function readStore() {
  const store = wx.getStorageSync(STORAGE_KEY);
  if (store && typeof store === 'object') return store;
  return { counts: {}, seenByViewer: {}, historyByViewer: {}, viewEvents: [] };
}

function writeStore(store) {
  wx.setStorageSync(STORAGE_KEY, store);
}

export function getViewerId() {
  let id = wx.getStorageSync(VIEWER_ID_KEY);
  if (!id) {
    id = `v_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    wx.setStorageSync(VIEWER_ID_KEY, id);
  }
  return id;
}

export function hasCounted(postId) {
  const viewerId = getViewerId();
  const store = readStore();
  const seen = store.seenByViewer?.[viewerId] || {};
  return !!seen[postId];
}

export function commitViewIfEligible(postId, durationMs) {
  if (!postId) return { ok: false, reason: 'no_postId' };
  if (durationMs < MIN_VIEW_MS) return { ok: false, reason: 'too_short' };

  const viewerId = getViewerId();
  const store = readStore();
  store.seenByViewer = store.seenByViewer || {};
  store.seenByViewer[viewerId] = store.seenByViewer[viewerId] || {};

  if (store.seenByViewer[viewerId][postId]) {
    return { ok: false, reason: 'already_counted' };
  }

  store.seenByViewer[viewerId][postId] = 1;
  store.counts = store.counts || {};
  store.counts[postId] = (store.counts[postId] || 0) + 1;
  // 记录一次浏览事件（用于 7 天浏览量统计）
  store.viewEvents = [
    { postId, time: Date.now() },
    ...(store.viewEvents || []),
  ].slice(0, 2000);
  writeStore(store);
  return { ok: true };
}

export function addBrowseHistory(postId) {
  if (!postId) return;
  const viewerId = getViewerId();
  const store = readStore();
  store.historyByViewer = store.historyByViewer || {};
  const list = Array.isArray(store.historyByViewer[viewerId]) ? store.historyByViewer[viewerId] : [];
  const next = [{ postId, time: Date.now() }, ...list.filter((x) => x && x.postId !== postId)].slice(0, HISTORY_LIMIT);
  store.historyByViewer[viewerId] = next;
  writeStore(store);
}

export function getBrowseHistory(limit = HISTORY_LIMIT) {
  const viewerId = getViewerId();
  const store = readStore();
  const list = store.historyByViewer?.[viewerId];
  return (Array.isArray(list) ? list : []).slice(0, limit);
}

export function getViewCount(postId) {
  const store = readStore();
  return Number(store.counts?.[postId] || 0);
}

export function getTopViewedPosts(limit = 15) {
  const posts = getPosts().filter((p) => p && p.status !== 'draft');
  const store = readStore();
  const counts = store.counts || {};

  const items = posts
    .map((p) => ({
      postId: p.id,
      desc: p.desc || '',
      coverUrl: p.images?.[0]?.url || '',
      views: Number(counts[p.id] || 0),
      createdAt: p.createdAt || 0,
    }))
    .sort((a, b) => (b.views !== a.views ? b.views - a.views : (b.createdAt || 0) - (a.createdAt || 0)))
    .slice(0, limit);

  return items;
}

export function getMinViewMs() {
  return MIN_VIEW_MS;
}

export function getViewStatsByDay(days = 7) {
  const store = readStore();
  const events = Array.isArray(store.viewEvents) ? store.viewEvents : [];
  if (!events.length) {
    // 返回最近 days 天的空数据
    const res = [];
    const now = new Date();
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      res.push({
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        count: 0,
      });
    }
    return res;
  }

  const now = new Date();
  const map = {};
  for (let i = 0; i < days; i += 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    map[key] = { label: `${d.getMonth() + 1}/${d.getDate()}`, count: 0, order: days - 1 - i };
  }

  const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1)).getTime();

  events.forEach((e) => {
    if (!e || typeof e.time !== 'number' || e.time < cutoff) return;
    const d = new Date(e.time);
    const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    if (!map[key]) return;
    map[key].count += 1;
  });

  return Object.values(map)
    .sort((a, b) => a.order - b.order)
    .map(({ label, count }) => ({ label, count }));
}

