import { getNotifySettings, setNotifySettings } from '../../../utils/notifySettings';

Page({
  data: {
    settings: getNotifySettings(),
  },

  onShow() {
    this.setData({ settings: getNotifySettings() });
  },

  onToggle(e) {
    const { key } = e.currentTarget.dataset;
    const { value } = e.detail;
    const settings = setNotifySettings({ [key]: value });
    this.setData({ settings });
  },
});

