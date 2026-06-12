const {
  getRecords,
  setRecords,
  deleteRecord,
  formatDate,
  getMonthLabel,
  buildStats,
  buildMonthCalendar,
  shiftMonth,
  getHolidayInfo,
  buildDateMood,
  buildWorkoutTypeFilters
} = require('../../utils/fitness')
const { tapFeedback } = require('../../utils/feedback')
const { emitPetLook } = require('../../utils/pet-events')
const { getAppTheme, applyAppTheme } = require('../../utils/theme')
const { isPetVisible } = require('../../utils/pet-setting')

Page({
  data: {
    records: [],
    filteredRecords: [],
    filters: ['全部'],
    activeFilter: '全部',
    stats: buildStats([]),
    calendarAnchor: formatDate(),
    activeCalendarDate: formatDate(),
    activeCalendarMood: buildDateMood(formatDate()),
    calendarTitle: '',
    calendarPickerValue: formatDate().slice(0, 7),
    calendarWeekdays: ['一', '二', '三', '四', '五', '六', '日'],
    calendarCells: [],
    themeClass: 'theme-default',
    themeBackground: '',
    petVisible: true
  },

  onShow() {
    this.refreshList()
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

  refreshList() {
    const records = getRecords().map((record) => ({
      ...record,
      dateLabel: getMonthLabel(record.date),
      holidayName: (() => {
        const holiday = getHolidayInfo(record.date)
        return holiday ? holiday.shortName : ''
      })()
    }))
    const filters = buildWorkoutTypeFilters(records)
    const theme = applyAppTheme(getAppTheme())

    const activeCalendarDate = this.data.activeCalendarDate || formatDate()
    const activeRecord = records.find((record) => record.date === activeCalendarDate)
    const calendar = buildMonthCalendar(this.data.calendarAnchor, records, activeCalendarDate)

    this.setData({
      records,
      filters,
      stats: buildStats(records),
      filteredRecords: this.filterRecords(records, this.data.activeFilter),
      activeCalendarDate,
      activeCalendarMood: buildDateMood(activeCalendarDate, activeRecord),
      calendarTitle: calendar.title,
      calendarPickerValue: this.data.calendarAnchor.slice(0, 7),
      calendarCells: calendar.cells,
      themeClass: theme.className,
      themeBackground: theme.backgroundImage,
      petVisible: isPetVisible()
    })
  },

  filterRecords(records, filter) {
    if (filter === '全部') {
      return records
    }
    return records.filter((record) => record.type === filter)
  },

  changeFilter(event) {
    tapFeedback()
    const activeFilter = event.currentTarget.dataset.value
    this.setData({
      activeFilter,
      filteredRecords: this.filterRecords(this.data.records, activeFilter)
    })
  },

  changeMonth(event) {
    tapFeedback()
    const step = Number(event.currentTarget.dataset.step)
    const anchor = new Date(`${this.data.calendarAnchor}T00:00:00`)
    const nextAnchor = formatDate(shiftMonth(anchor, step))
    const activeRecord = this.data.records.find((record) => record.date === nextAnchor)
    const calendar = buildMonthCalendar(nextAnchor, this.data.records, nextAnchor)

    this.setData({
      calendarAnchor: nextAnchor,
      activeCalendarDate: nextAnchor,
      activeCalendarMood: buildDateMood(nextAnchor, activeRecord),
      calendarTitle: calendar.title,
      calendarPickerValue: nextAnchor.slice(0, 7),
      calendarCells: calendar.cells
    })
  },

  chooseCalendarMonth(event) {
    tapFeedback()
    const monthValue = event.detail.value
    const nextAnchor = `${monthValue}-01`
    const activeRecord = this.data.records.find((record) => record.date === nextAnchor)
    const calendar = buildMonthCalendar(nextAnchor, this.data.records, nextAnchor)

    this.setData({
      calendarAnchor: nextAnchor,
      activeCalendarDate: nextAnchor,
      activeCalendarMood: buildDateMood(nextAnchor, activeRecord),
      calendarTitle: calendar.title,
      calendarPickerValue: monthValue,
      calendarCells: calendar.cells
    })
  },

  selectCalendarDate(event) {
    tapFeedback()
    const date = event.currentTarget.dataset.date
    const activeRecord = this.data.records.find((record) => record.date === date)
    const calendar = buildMonthCalendar(this.data.calendarAnchor, this.data.records, date)

    this.setData({
      activeCalendarDate: date,
      activeCalendarMood: buildDateMood(date, activeRecord),
      calendarCells: calendar.cells
    })
  },

  deleteOne(event) {
    tapFeedback()
    const id = event.currentTarget.dataset.id
    wx.showModal({
      title: '删除记录',
      content: '删除后无法恢复，确定继续吗？',
      confirmText: '删除',
      confirmColor: '#c0392b',
      success: (res) => {
        if (!res.confirm) {
          return
        }
        deleteRecord(id)
        this.refreshList()
      }
    })
  },

  clearRecords() {
    tapFeedback()
    wx.showModal({
      title: '清空全部记录',
      content: '所有打卡记录都会被删除，确定继续吗？',
      confirmText: '清空',
      confirmColor: '#c0392b',
      success: (res) => {
        if (!res.confirm) {
          return
        }
        setRecords([])
        this.refreshList()
      }
    })
  }
})
