import request from '~/api/request';
import { getFollowStats } from '../../utils/social';
import { getViewStatsByDay } from '../../utils/views';

Page({
  /**
   * 页面的初始数据
   */
  data: {
    totalSituationDataList: null,
    totalSituationKeyList: null,
    completeRateDataList: null,
    complete_rate_keyList: null,
    interactionSituationDataList: null,
    interaction_situation_keyList: null,
    memberitemWidth: null,
    smallitemWidth: null,
  },

  onLoad() {
    this.init();
  },

  init() {
    this.getMemberData();
    this.getInteractionData();
    this.getCompleteRateData();
  },

  /**
   * 获取 “整体情况” 数据
   */
  getMemberData() {
    request('/dataCenter/member').then((res) => {
      const totalSituationData = res.data.template.succ.data.list;
      const { follow7, unfollow7 } = getFollowStats(7);
      const mapped = (totalSituationData || []).map((item) => {
        if (item.name === 'PV') {
          return {
            ...item,
            name: '七日关注数量',
            number: String(follow7),
          };
        }
        if (item.name === 'UV') {
          return {
            ...item,
            name: '七日取消关注数量',
            number: String(unfollow7),
          };
        }
        return item;
      });
      this.setData({
        totalSituationDataList: mapped,
      });

      // 计算每个.item元素的宽度
      const itemWidth = `${(750 - 32 * (mapped.length - 1)) / mapped.length}rpx`;

      // 更新.item元素的样式
      this.setData({
        memberitemWidth: itemWidth,
      });
    });
  },

  /**
   * 获取 “互动情况” 数据
   */
  getInteractionData() {
    request('/dataCenter/interaction').then((res) => {
      const interactionSituationData = res.data.template.succ.data.list;
      this.setData({
        interactionSituationDataList: interactionSituationData,
        interactionSituationKeysList: Object.keys(interactionSituationData[0]),
      });

      // 计算每个.item元素的宽度
      const itemWidth = `${(750 - 32 * (interactionSituationData.length - 1)) / interactionSituationData.length}rpx`;
      // 更新.item元素的样式
      this.setData({
        smallitemWidth: itemWidth,
      });
    });
  },

  /**
   * 浏览量（近7天）
   */
  getCompleteRateData() {
    const stats = getViewStatsByDay(7);
    const max = stats.reduce((m, s) => (s.count > m ? s.count : m), 0) || 1;
    const list = stats.map((s) => ({
      time: s.label,
      percentage: Math.round((s.count / max) * 100),
      count: s.count,
    }));
    this.setData({
      completeRateDataList: list,
    });
  },

});
