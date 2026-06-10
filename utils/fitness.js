const RECORD_KEY = 'fitness_records_v1'
const GOAL_KEY = 'fitness_weekly_goal_v1'
const WORKOUT_TYPE_ALIASES = {
  '瑜伽拉伸': '俯卧撑',
  HIIT: '仰卧起坐'
}

const pad = (value) => String(value).padStart(2, '0')
const DAY_MS = 86400000
const WEEKDAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

const DATE_COPY = {
  0: {
    title: '周日轻训练，给身体留点余量',
    copy: '做一组不赶时间的训练，把状态收回来'
  },
  1: {
    title: '新一周从一次打卡开始',
    copy: '今天先稳住节奏，完成比强度更重要'
  },
  2: {
    title: '周二继续推进训练节奏',
    copy: '把动作做标准，今天的打卡会更扎实'
  },
  3: {
    title: '周三补能，保持训练不断档',
    copy: '选一个熟悉动作，让本周状态继续在线'
  },
  4: {
    title: '周四稳住，给周末留个好底子',
    copy: '今天适合做一次中等强度训练'
  },
  5: {
    title: '周五收尾，完成本周关键一练',
    copy: '轻松一点也没关系，把今天记录下来'
  },
  6: {
    title: '周六有空档，适合多动一会儿',
    copy: '用一段完整训练，给假日加一点活力'
  }
}

const FIXED_HOLIDAYS = {
  '01-01': {
    name: '元旦',
    shortName: '元旦',
    tone: 'new-year',
    title: '元旦开练，新年状态从今天开始',
    copy: '假日也可以轻一点，完成一次打卡就很好'
  },
  '05-01': {
    name: '劳动节',
    shortName: '劳动',
    tone: 'labor',
    title: '劳动节动起来，给身体放个主动假',
    copy: '假日训练不用追求极限，保持节奏就够了'
  },
  '05-02': {
    name: '劳动节',
    shortName: '劳动',
    tone: 'labor',
    title: '劳动节继续动，保持轻快状态',
    copy: '选择一个熟悉动作，把假期活力延续下去'
  },
  '10-01': {
    name: '国庆节',
    shortName: '国庆',
    tone: 'national',
    title: '国庆也打卡，假期状态不掉线',
    copy: '热闹的日子里，留一段时间给自己'
  },
  '10-02': {
    name: '国庆节',
    shortName: '国庆',
    tone: 'national',
    title: '国庆假期继续保持训练感',
    copy: '不用太重，动起来就是假日里的好节奏'
  },
  '10-03': {
    name: '国庆节',
    shortName: '国庆',
    tone: 'national',
    title: '国庆第三天，轻训练更容易坚持',
    copy: '用一次打卡把假期安排得更有秩序'
  }
}

const YEAR_HOLIDAYS = {
  '2025-01-28': { name: '除夕', shortName: '除夕', tone: 'spring', title: '除夕轻动一会儿，带着好状态过年', copy: '今天适合短训练，给团圆饭前留一点活力' },
  '2025-01-29': { name: '春节', shortName: '春节', tone: 'spring', title: '春节开年动一动，喜气也有好状态', copy: '做一组轻松训练，把新年的第一份打卡留下' },
  '2025-02-12': { name: '元宵节', shortName: '元宵', tone: 'lantern', title: '元宵节也可以轻松打卡', copy: '团圆的日子，完成一次训练更有仪式感' },
  '2025-04-04': { name: '清明节', shortName: '清明', tone: 'qingming', title: '清明保持舒缓节奏', copy: '今天适合低强度训练，慢一点也很好' },
  '2025-05-31': { name: '端午节', shortName: '端午', tone: 'dragon-boat', title: '端午动一动，假日更清爽', copy: '完成一次打卡，再安心享受假日节奏' },
  '2025-10-06': { name: '中秋节', shortName: '中秋', tone: 'mid-autumn', title: '中秋训练一小段，团圆也有好状态', copy: '节日不必练太重，保持连续就很不错' },
  '2026-02-16': { name: '除夕', shortName: '除夕', tone: 'spring', title: '除夕轻训练，带着好状态迎新年', copy: '今天做短一点，把运动也放进年味里' },
  '2026-02-17': { name: '春节', shortName: '春节', tone: 'spring', title: '春节开年打卡，喜气和状态都在线', copy: '用一组轻训练开启新年，热闹也不耽误坚持' },
  '2026-03-03': { name: '元宵节', shortName: '元宵', tone: 'lantern', title: '元宵节动一动，节日更圆满', copy: '训练不用太长，完成一次就有仪式感' },
  '2026-04-04': { name: '清明节', shortName: '清明', tone: 'qingming', title: '清明舒缓训练，保持身体松弛', copy: '今天适合轻强度，慢慢完成也算好打卡' },
  '2026-06-19': { name: '端午节', shortName: '端午', tone: 'dragon-boat', title: '端午也要动起来，假期更有精神', copy: '做一组熟悉动作，再去享受节日氛围' },
  '2026-09-25': { name: '中秋节', shortName: '中秋', tone: 'mid-autumn', title: '中秋轻训练，团圆也有好状态', copy: '节日里留一段时间给自己，打卡更有仪式感' },
  '2027-02-05': { name: '除夕', shortName: '除夕', tone: 'spring', title: '除夕轻训练，带着好状态过年', copy: '短一点也没关系，节日前的坚持更珍贵' },
  '2027-02-06': { name: '春节', shortName: '春节', tone: 'spring', title: '春节开年训练，喜气和活力一起到', copy: '新年第一练不求重，完成就很好' },
  '2027-02-20': { name: '元宵节', shortName: '元宵', tone: 'lantern', title: '元宵节打卡，给团圆加点活力', copy: '轻松动一动，再享受节日的热闹' },
  '2027-04-05': { name: '清明节', shortName: '清明', tone: 'qingming', title: '清明舒缓训练，慢一点完成', copy: '保持呼吸和动作稳定，今天适合低强度' },
  '2027-06-09': { name: '端午节', shortName: '端午', tone: 'dragon-boat', title: '端午轻训练，假期更清爽', copy: '完成一次打卡，把活力留在今天' },
  '2027-09-15': { name: '中秋节', shortName: '中秋', tone: 'mid-autumn', title: '中秋也打卡，团圆和状态都不落下', copy: '节日训练不必太长，连续才是重点' }
}

const formatDate = (date = new Date()) => {
  const year = date.getFullYear()
  const month = pad(date.getMonth() + 1)
  const day = pad(date.getDate())
  return `${year}-${month}-${day}`
}

const parseDateText = (dateText) => new Date(`${dateText}T00:00:00`)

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

const buildMonthCalendar = (anchorDateText, records = getRecords(), selectedDateText = formatDate()) => {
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
    const holiday = getHolidayInfo(date)
    const className = [
      inMonth ? '' : 'calendar-cell-out',
      done ? 'calendar-cell-done' : '',
      today ? 'calendar-cell-today' : '',
      date === selectedDateText ? 'calendar-cell-selected' : '',
      holiday ? 'calendar-cell-holiday' : '',
      holiday ? `calendar-cell-${holiday.tone}` : ''
    ].filter(Boolean).join(' ')

    return {
      date,
      day: current.getDate(),
      inMonth,
      done,
      today,
      holidayName: holiday ? holiday.shortName : '',
      holidayTone: holiday ? holiday.tone : '',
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

const getHolidayInfo = (dateText) => {
  const fixedKey = dateText.slice(5)
  const holiday = YEAR_HOLIDAYS[dateText] || FIXED_HOLIDAYS[fixedKey]

  if (!holiday) {
    return null
  }

  return {
    ...holiday,
    themeClass: `holiday-theme-${holiday.tone}`
  }
}

const buildDateMood = (dateText = formatDate(), record = null) => {
  const holiday = getHolidayInfo(dateText)
  const date = parseDateText(dateText)
  const weekdayIndex = date.getDay()
  const weekdayLabel = WEEKDAY_LABELS[weekdayIndex]
  const dateLabel = `${getMonthLabel(dateText)} ${weekdayLabel}`
  const baseCopy = DATE_COPY[weekdayIndex]
  const themeClass = holiday ? holiday.themeClass : ''

  return {
    date: dateText,
    dateLabel,
    weekdayLabel,
    holidayName: holiday ? holiday.name : '',
    holidayShortName: holiday ? holiday.shortName : '',
    themeClass,
    kicker: holiday ? `${dateLabel} · ${holiday.name}` : dateLabel,
    title: holiday ? holiday.title : baseCopy.title,
    copy: holiday ? holiday.copy : baseCopy.copy,
    doneTitle: holiday ? `${holiday.name}训练已完成` : '今天已完成',
    doneCopy: record
      ? `${record.type} · ${record.duration}分钟${holiday ? ` · ${holiday.name}` : ''}`
      : (holiday ? holiday.copy : baseCopy.copy)
  }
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
  getHolidayInfo,
  buildDateMood,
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
