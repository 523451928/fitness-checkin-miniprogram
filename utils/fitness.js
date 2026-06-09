const RECORD_KEY = 'fitness_records_v1'
const GOAL_KEY = 'fitness_weekly_goal_v1'
const WORKOUT_TYPE_ALIASES = {
  '瑜伽拉伸': '俯卧撑',
  HIIT: '仰卧起坐'
}

const pad = (value) => String(value).padStart(2, '0')
const DAY_MS = 86400000

const formatDate = (date = new Date()) => {
  const year = date.getFullYear()
  const month = pad(date.getMonth() + 1)
  const day = pad(date.getDate())
  return `${year}-${month}-${day}`
}

const normalizeWorkoutType = (type) => WORKOUT_TYPE_ALIASES[type] || type

const normalizeRecord = (record) => ({
  ...record,
  type: normalizeWorkoutType(record.type)
})

const getRecords = () => {
  const records = wx.getStorageSync(RECORD_KEY) || []
  const normalizedRecords = records.map(normalizeRecord)
  const hasLegacyType = normalizedRecords.some((record, index) => record.type !== records[index].type)

  if (hasLegacyType) {
    wx.setStorageSync(RECORD_KEY, normalizedRecords)
  }

  return normalizedRecords
}

const setRecords = (records) => wx.setStorageSync(RECORD_KEY, records.map(normalizeRecord))

const getGoal = () => wx.getStorageSync(GOAL_KEY) || 4

const setGoal = (goal) => wx.setStorageSync(GOAL_KEY, goal)

const getTodayRecord = () => {
  const today = formatDate()
  return getRecords().find((record) => record.date === today) || null
}

const saveRecord = (record) => {
  const records = getRecords()
  const normalizedRecord = normalizeRecord(record)
  const nextRecords = records.filter((item) => item.date !== normalizedRecord.date)
  nextRecords.unshift(normalizedRecord)
  setRecords(nextRecords.sort((a, b) => b.date.localeCompare(a.date)))
  return nextRecords
}

const deleteRecord = (id) => {
  const nextRecords = getRecords().filter((record) => record.id !== id)
  setRecords(nextRecords)
  return nextRecords
}

const getWeekStart = (date = new Date()) => {
  const current = new Date(date)
  const day = current.getDay() || 7
  current.setHours(0, 0, 0, 0)
  current.setDate(current.getDate() - day + 1)
  return current
}

const getWeekDates = () => {
  const start = getWeekStart()
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return formatDate(date)
  })
}

const getMonthStart = (date = new Date()) => {
  const current = new Date(date)
  current.setHours(0, 0, 0, 0)
  current.setDate(1)
  return current
}

const shiftMonth = (date, offset) => {
  const current = new Date(date)
  current.setDate(1)
  current.setMonth(current.getMonth() + offset)
  return current
}

const getMonthTitle = (date = new Date()) => `${date.getFullYear()}年${date.getMonth() + 1}月`

const buildMonthCalendar = (anchorDateText, records = getRecords()) => {
  const anchorDate = anchorDateText ? new Date(`${anchorDateText}T00:00:00`) : new Date()
  const monthStart = getMonthStart(anchorDate)
  const weekStartOffset = monthStart.getDay() || 7
  const gridStart = new Date(monthStart)
  gridStart.setDate(monthStart.getDate() - weekStartOffset + 1)
  const checkedDateSet = new Set(records.map((record) => normalizeRecord(record).date))

  const cells = Array.from({ length: 42 }, (_, index) => {
    const current = new Date(gridStart)
    current.setDate(gridStart.getDate() + index)
    const date = formatDate(current)
    const inMonth = current.getMonth() === monthStart.getMonth()
    const done = checkedDateSet.has(date)
    const today = date === formatDate()
    const className = [
      inMonth ? '' : 'calendar-cell-out',
      done ? 'calendar-cell-done' : '',
      today ? 'calendar-cell-today' : ''
    ].filter(Boolean).join(' ')

    return {
      date,
      day: current.getDate(),
      inMonth,
      done,
      today,
      className
    }
  })

  return {
    title: getMonthTitle(monthStart),
    cells
  }
}

const getMonthLabel = (dateText) => {
  const [, month, day] = dateText.split('-')
  return `${Number(month)}月${Number(day)}日`
}

const daysBetween = (dateText, baseDate = new Date()) => {
  const target = new Date(`${dateText}T00:00:00`)
  const base = new Date(baseDate)
  base.setHours(0, 0, 0, 0)
  return Math.round((base.getTime() - target.getTime()) / DAY_MS)
}

const buildStats = (records = getRecords()) => {
  const normalizedRecords = records.map(normalizeRecord)
  const today = formatDate()
  const weekDates = getWeekDates()
  const checkedDateSet = new Set(normalizedRecords.map((record) => record.date))
  const weekCount = weekDates.filter((date) => checkedDateSet.has(date)).length
  const monthCount = normalizedRecords.filter((record) => {
    const gap = daysBetween(record.date)
    return gap >= 0 && gap < 30
  }).length

  let streak = 0
  while (checkedDateSet.has(formatDate(new Date(Date.now() - streak * DAY_MS)))) {
    streak += 1
  }

  const totalMinutes = normalizedRecords.reduce((sum, record) => sum + Number(record.duration || 0), 0)
  const totalCalories = normalizedRecords.reduce((sum, record) => sum + Number(record.calories || 0), 0)

  return {
    today,
    weekDates,
    weekCount,
    monthCount,
    streak,
    totalMinutes,
    totalCalories,
    hasToday: checkedDateSet.has(today)
  }
}

module.exports = {
  RECORD_KEY,
  GOAL_KEY,
  formatDate,
  getRecords,
  setRecords,
  getGoal,
  setGoal,
  getTodayRecord,
  saveRecord,
  deleteRecord,
  getWeekDates,
  getMonthLabel,
  buildStats,
  normalizeWorkoutType,
  normalizeRecord,
  getMonthStart,
  shiftMonth,
  getMonthTitle,
  buildMonthCalendar
}
