const THEME_KEY = 'fitness_app_theme_v1'

const THEMES = [
  {
    key: 'default',
    name: '默认风格',
    desc: '清爽绿色训练风格',
    className: 'theme-default',
    backgroundImage: '',
    accent: '#0f8f72',
    navBg: '#0b1220',
    navTextStyle: 'white',
    tabBg: '#ffffff'
  },
  {
    key: 'kobe',
    name: '科比',
    desc: '紫金配色，偏竞技感',
    className: 'theme-kobe',
    backgroundImage: '/assets/theme/theme-kobe.jpg',
    accent: '#f5b301',
    navBg: '#2b145f',
    navTextStyle: 'white',
    tabBg: '#fff8e1'
  },
  {
    key: 'lol',
    name: '英雄联盟',
    desc: '深蓝金色，偏峡谷氛围',
    className: 'theme-lol',
    backgroundImage: '/assets/theme/theme-lol.jpg',
    accent: '#c89b3c',
    navBg: '#071a2f',
    navTextStyle: 'white',
    tabBg: '#f7f2e6'
  },
  {
    key: 'ios26',
    name: 'iOS26',
    desc: '通透浅色，偏系统质感',
    className: 'theme-ios26',
    backgroundImage: '/assets/theme/theme-ios26.jpg',
    accent: '#007aff',
    navBg: '#f8fbff',
    navTextStyle: 'black',
    tabBg: '#fbfdff'
  },
  {
    key: 'nba',
    name: 'NBA',
    desc: '红蓝对比，偏赛场能量',
    className: 'theme-nba',
    backgroundImage: '/assets/theme/theme-nba.jpg',
    accent: '#c8102e',
    navBg: '#17408b',
    navTextStyle: 'white',
    tabBg: '#ffffff'
  }
]

const getThemeByKey = (key) => THEMES.find((theme) => theme.key === key) || THEMES[0]

const getAppTheme = () => {
  const key = wx.getStorageSync(THEME_KEY) || 'default'
  return getThemeByKey(key)
}

const setAppTheme = (key) => {
  const theme = getThemeByKey(key)
  wx.setStorageSync(THEME_KEY, theme.key)
  applyAppTheme(theme)
  return theme
}

const applyAppTheme = (theme = getAppTheme()) => {
  if (wx.setNavigationBarColor) {
    wx.setNavigationBarColor({
      frontColor: theme.navTextStyle === 'black' ? '#000000' : '#ffffff',
      backgroundColor: theme.navBg
    })
  }

  if (wx.setTabBarStyle) {
    wx.setTabBarStyle({
      color: '#7a8494',
      selectedColor: theme.accent,
      backgroundColor: theme.tabBg,
      borderStyle: theme.key === 'default' ? 'white' : 'black',
      fail: () => {}
    })
  }

  return theme
}

module.exports = {
  THEME_KEY,
  THEMES,
  getThemeByKey,
  getAppTheme,
  setAppTheme,
  applyAppTheme
}
