const tapFeedback = () => {
  if (typeof wx === 'undefined' || !wx.vibrateShort) {
    return
  }

  wx.vibrateShort({
    type: 'light'
  })
}

module.exports = {
  tapFeedback
}
