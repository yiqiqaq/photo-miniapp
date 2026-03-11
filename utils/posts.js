const STORAGE_KEY = 'photo_posts_v1';

export function getPosts() {
  const posts = wx.getStorageSync(STORAGE_KEY);
  return Array.isArray(posts) ? posts : [];
}

export function addPost(post) {
  const posts = getPosts();
  const next = [post, ...posts].slice(0, 200);
  wx.setStorageSync(STORAGE_KEY, next);
  return next;
}

export function clearPosts() {
  wx.removeStorageSync(STORAGE_KEY);
}

