const {
  formatDate,
  getRecords,
  getGoal,
  getTodayRecord,
  saveRecord,
  getWeekDates,
  getMonthLabel,
  buildStats,
  getHolidayInfo,
  buildDateMood
} = require('../../utils/fitness')
const { tapFeedback } = require('../../utils/feedback')
const { emitPetLook } = require('../../utils/pet-events')

const weekdayNames = ['一', '二', '三', '四', '五', '六', '日']

Page({
  data: {
    workoutTypes: [
      { name: '力量训练', defaultDuration: 45, defaultCalories: 260 },
      { name: '跑步', defaultDuration: 35, defaultCalories: 320 },
      { name: '骑行', defaultDuration: 50, defaultCalories: 360 },
      { name: '俯卧撑', defaultDuration: 20, defaultCalories: 150 },
      { name: '仰卧起坐', defaultDuration: 20, defaultCalories: 130 },
      { name: '自由训练', defaultDuration: 40, defaultCalories: 220 }
    ],
    intensities: ['轻松', '适中', '高强度'],
    activeTypeIndex: 0,
    intensityIndex: 1,
    duration: 45,
    calories: 260,
    note: '',
    heroTitle: '开始今天的训练',
    heroCopy: '保持稳定节奏，比一次爆发更重要',
    heroKicker: 'TODAY',
    todayMood: buildDateMood(),
    submitText: '完成打卡',
    submitting: false,
    goal: 4,
    stats: buildStats([]),
    weekDays: [],
    todayRecord: null
  },

  onShow() {
    this.refreshPage()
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

  refreshPage() {
    const records = getRecords()
    const stats = buildStats(records)
    const todayRecord = getTodayRecord()
    const goal = getGoal()
    const checkedDateSet = new Set(records.map((record) => record.date))
    const todayMood = buildDateMood(stats.today, todayRecord)

    const weekDays = getWeekDates().map((date, index) => {
      const holiday = getHolidayInfo(date)

      return {
        date,
        name: weekdayNames[index],
        label: getMonthLabel(date),
        holidayName: holiday ? holiday.shortName : '',
        done: checkedDateSet.has(date),
        today: date === stats.today
      }
    })

    const nextData = {
      stats,
      goal,
      weekDays,
      todayRecord,
      todayMood,
      heroKicker: todayMood.kicker,
      heroTitle: todayRecord ? todayMood.doneTitle : todayMood.title,
      heroCopy: todayRecord ? todayMood.doneCopy : todayMood.copy,
      submitText: todayRecord ? '更新今日打卡' : '完成打卡'
    }

    if (todayRecord) {
      const activeTypeIndex = this.data.workoutTypes.findIndex((type) => type.name === todayRecord.type)
      nextData.activeTypeIndex = activeTypeIndex >= 0 ? activeTypeIndex : 0
      nextData.duration = todayRecord.duration
      nextData.calories = todayRecord.calories
      nextData.intensityIndex = Math.max(0, this.data.intensities.indexOf(todayRecord.intensity))
      nextData.note = todayRecord.note || ''
    }

    this.setData(nextData)
  },

  chooseType(event) {
    tapFeedback()
    const activeTypeIndex = Number(event.currentTarget.dataset.index)
    const type = this.data.workoutTypes[activeTypeIndex]
    this.setData({
      activeTypeIndex,
      duration: type.defaultDuration,
      calories: type.defaultCalories
    })
  },

  chooseIntensity(event) {
    tapFeedback()
    this.setData({
      intensityIndex: Number(event.currentTarget.dataset.index)
    })
  },

  onDurationSlide(event) {
    const duration = Number(event.detail.value)
    this.setData({
      duration,
      calories: this.estimateCalories(duration)
    })
  },

  onNumberInput(event) {
    const field = event.currentTarget.dataset.field
    const value = Number(event.detail.value)
    if (Number.isNaN(value)) {
      return
    }
    this.setData({
      [field]: Math.max(0, value)
    })
  },

  changeNumber(event) {
    tapFeedback()
    const field = event.currentTarget.dataset.field
    const step = Number(event.currentTarget.dataset.step)
    const minValue = field === 'duration' ? 5 : 0
    const value = Math.max(minValue, Number(this.data[field]) + step)
    const nextData = {
      [field]: value
    }
    if (field === 'duration') {
      nextData.calories = this.estimateCalories(value)
    }
    this.setData(nextData)
  },

  onNoteInput(event) {
    this.setData({
      note: event.detail.value
    })
  },

  estimateCalories(duration) {
    const type = this.data.workoutTypes[this.data.activeTypeIndex]
    return Math.round((duration / type.defaultDuration) * type.defaultCalories)
  },

  submitCheckin() {
    if (this.data.submitting) {
      return
    }

    tapFeedback()
    this.setData({
      submitting: true
    })

    const duration = Number(this.data.duration)
    const calories = Number(this.data.calories)

    if (!duration || duration < 5) {
      this.setData({
        submitting: false
      })
      wx.showToast({
        title: '时长至少5分钟',
        icon: 'none'
      })
      return
    }

    const date = formatDate()
    const currentType = this.data.workoutTypes[this.data.activeTypeIndex]
    const record = {
      id: this.data.todayRecord ? this.data.todayRecord.id : `${date}-${Date.now()}`,
      date,
      type: currentType.name,
      duration,
      calories: Math.max(0, calories),
      intensity: this.data.intensities[this.data.intensityIndex],
      note: this.data.note.trim(),
      createdAt: this.data.todayRecord ? this.data.todayRecord.createdAt : Date.now(),
      updatedAt: Date.now()
    }

    saveRecord(record)
    this.refreshPage()
    wx.showToast({
      title: '打卡成功',
      icon: 'success'
    })
    setTimeout(() => {
      this.setData({
        submitting: false
      })
    }, 260)
  }
})
