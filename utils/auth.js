const OPENID_KEY = 'wechat_openid_v1';
const ACCOUNTS_KEY = 'wechat_accounts_v1';

export function getOrCreateWeChatOpenId() {
  let openid = wx.getStorageSync(OPENID_KEY);
  if (!openid) {
    openid = `o_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    wx.setStorageSync(OPENID_KEY, openid);
  }
  return openid;
}

export function getOrCreateWeChatAccount() {
  const openid = getOrCreateWeChatOpenId();
  const map = wx.getStorageSync(ACCOUNTS_KEY) || {};
  if (!map[openid]) {
    map[openid] = {
      openid,
      userId: `u_${Math.random().toString(16).slice(2)}`,
      createdAt: Date.now(),
    };
    wx.setStorageSync(ACCOUNTS_KEY, map);
  }
  return map[openid];
}

export function buildTokenFromOpenId(openid) {
  return `t_${openid}`;
}

