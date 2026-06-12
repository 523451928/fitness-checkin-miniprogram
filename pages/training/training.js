const { tapFeedback } = require('../../utils/feedback')
const { emitPetLook } = require('../../utils/pet-events')
const { getAppTheme, applyAppTheme } = require('../../utils/theme')
const { isPetVisible } = require('../../utils/pet-setting')

const formatTimer = (seconds) => {
  const safeSeconds = Math.max(0, Math.floor(seconds || 0))
  const minutes = Math.floor(safeSeconds / 60)
  const restSeconds = safeSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(restSeconds).padStart(2, '0')}`
}

Page({
  timerId: null,
  timerEndAt: 0,

  data: {
    timerPresets: [
      { label: '1分钟', seconds: 60 },
      { label: '3分钟', seconds: 180 },
      { label: '5分钟', seconds: 300 },
      { label: '10分钟', seconds: 600 }
    ],
    timerPresetSeconds: 180,
    timerRemainingSeconds: 180,
    timerDisplay: '03:00',
    timerPresetLabel: '3分钟',
    timerProgress: 100,
    clockHandDeg: 0,
    timerStatus: 'ready',
    timerStatusText: '准备计时',
    themeClass: 'theme-default',
    themeBackground: '',
    petVisible: true
  },

  onShow() {
    const theme = applyAppTheme(getAppTheme())
    this.setData({
      themeClass: theme.className,
      themeBackground: theme.backgroundImage,
      petVisible: isPetVisible()
    })
    if (this.data.timerStatus === 'running') {
      this.resumeTimer()
    }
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

  onHide() {
    this.clearTimer()
  },

  onUnload() {
    this.clearTimer()
  },

  chooseTimerPreset(event) {
    if (this.data.timerStatus === 'running') {
      wx.showToast({
        title: '请先暂停计时',
        icon: 'none'
      })
      return
    }

    tapFeedback()
    const seconds = Number(event.currentTarget.dataset.seconds)
    this.updateTimer(seconds, seconds, 'ready', '准备计时')
  },

  startTimer() {
    if (this.data.timerRemainingSeconds <= 0) {
      this.updateTimer(this.data.timerPresetSeconds, this.data.timerPresetSeconds, 'ready', '准备计时')
    }

    tapFeedback()
    this.clearTimer()
    this.timerEndAt = Date.now() + this.data.timerRemainingSeconds * 1000
    this.setData({
      timerStatus: 'running',
      timerStatusText: '计时中'
    })
    this.resumeTimer()
  },

  resumeTimer() {
    this.clearTimer()
    this.tickTimer()
    this.timerId = setInterval(() => {
      this.tickTimer()
    }, 1000)
  },

  tickTimer() {
    const nextRemaining = Math.max(0, Math.ceil((this.timerEndAt - Date.now()) / 1000))
    this.updateTimer(this.data.timerPresetSeconds, nextRemaining, 'running', '计时中')

    if (nextRemaining === 0) {
      this.finishTimer()
    }
  },

  pauseTimer() {
    tapFeedback()
    this.clearTimer()
    this.timerEndAt = 0
    this.setData({
      timerStatus: 'paused',
      timerStatusText: '已暂停'
    })
  },

  resetTimer() {
    tapFeedback()
    this.clearTimer()
    this.timerEndAt = 0
    this.updateTimer(this.data.timerPresetSeconds, this.data.timerPresetSeconds, 'ready', '准备计时')
  },

  finishTimer() {
    this.clearTimer()
    this.timerEndAt = 0
    this.setData({
      timerStatus: 'done',
      timerStatusText: '计时完成'
    })
    tapFeedback()
    wx.showToast({
      title: '训练计时完成',
      icon: 'success'
    })
  },

  clearTimer() {
    if (!this.timerId) {
      return
    }
    clearInterval(this.timerId)
    this.timerId = null
  },

  updateTimer(presetSeconds, remainingSeconds, status, statusText) {
    const elapsedSeconds = Math.max(0, presetSeconds - remainingSeconds)
    const timerProgress = presetSeconds ? Math.round((remainingSeconds / presetSeconds) * 100) : 0
    const clockHandDeg = presetSeconds ? Math.round((elapsedSeconds / presetSeconds) * 360) : 0
    const currentPreset = this.data.timerPresets.find((item) => item.seconds === presetSeconds)

    this.setData({
      timerPresetSeconds: presetSeconds,
      timerRemainingSeconds: remainingSeconds,
      timerDisplay: formatTimer(remainingSeconds),
      timerPresetLabel: currentPreset ? currentPreset.label : formatTimer(presetSeconds),
      timerProgress,
      clockHandDeg,
      timerStatus: status,
      timerStatusText: statusText
    })
  }
})
