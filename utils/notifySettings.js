const STORAGE_KEY = 'notify_settings_v1';

const DEFAULTS = {
  follow: true,
  like: true,
  message: true,
};

export function getNotifySettings() {
  const v = wx.getStorageSync(STORAGE_KEY);
  if (!v || typeof v !== 'object') return { ...DEFAULTS };
  return { ...DEFAULTS, ...v };
}

export function setNotifySettings(next) {
  const cur = getNotifySettings();
  const merged = { ...cur, ...(next || {}) };
  wx.setStorageSync(STORAGE_KEY, merged);
  return merged;
}

export function isNotifyEnabled(type) {
  const s = getNotifySettings();
  if (type === 'follow') return !!s.follow;
  if (type === 'like') return !!s.like;
  if (type === 'message') return !!s.message;
  return true;
}

