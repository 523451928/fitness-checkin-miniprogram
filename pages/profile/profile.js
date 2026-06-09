const {
  getRecords,
  setRecords,
  getGoal,
  setGoal,
  buildStats
} = require('../../utils/fitness')
const { tapFeedback } = require('../../utils/feedback')
const { emitPetLook } = require('../../utils/pet-events')

Page({
  data: {
    goal: 4,
    records: [],
    stats: buildStats([]),
    achievements: []
  },

  onShow() {
    this.refreshProfile()
  },

  notifyPetLook(event) {
    const touch = event.touches && event.touches[0]
    if (!touch) {
      return
    }
    emitPetLook({
      x: touch.clientX,
      y: touch.clientY
    })
  },

  refreshProfile() {
    const records = getRecords()
    const stats = buildStats(records)
    const goal = getGoal()

    this.setData({
      records,
      stats,
      goal,
      achievements: this.buildAchievements(stats, records, goal)
    })
  },

  buildAchievements(stats, records, goal) {
    return [
      {
        title: '完成首次打卡',
        desc: '记录任意一次训练',
        done: records.length >= 1
      },
      {
        title: '连续三天',
        desc: '连续训练3天',
        done: stats.streak >= 3
      },
      {
        title: '本周达标',
        desc: '完成当前每周目标',
        done: stats.weekCount >= goal
      },
      {
        title: '十小时训练',
        desc: '累计训练满600分钟',
        done: stats.totalMinutes >= 600
      }
    ]
  },

  onGoalChange(event) {
    const goal = Number(event.detail.value)
    setGoal(goal)
    this.refreshProfile()
    wx.showToast({
      title: '目标已更新',
      icon: 'success'
    })
  },

  copyData() {
    tapFeedback()
    const records = getRecords()
    wx.setClipboardData({
      data: JSON.stringify(records, null, 2),
      success: () => {
        wx.showToast({
          title: '记录已复制',
          icon: 'success'
        })
      }
    })
  },

  resetData() {
    tapFeedback()
    wx.showModal({
      title: '重置数据',
      content: '将删除所有训练记录并恢复默认目标，确定继续吗？',
      confirmText: '重置',
      confirmColor: '#c0392b',
      success: (res) => {
        if (!res.confirm) {
          return
        }
        setRecords([])
        setGoal(4)
        this.refreshProfile()
      }
    })
  }
})
