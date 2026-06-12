const PET_VISIBLE_KEY = 'fitness_pet_visible_v1'

const isPetVisible = () => wx.getStorageSync(PET_VISIBLE_KEY) !== false

const setPetVisible = (visible) => {
  const nextVisible = Boolean(visible)
  wx.setStorageSync(PET_VISIBLE_KEY, nextVisible)
  return nextVisible
}

module.exports = {
  PET_VISIBLE_KEY,
  isPetVisible,
  setPetVisible
}
