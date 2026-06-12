const {
  getWorkoutTypes,
  addWorkoutType,
  updateWorkoutType,
  deleteWorkoutType,
  moveWorkoutType,
  toggleWorkoutTypeEnabled
} = require('../../utils/fitness')
const { getAppTheme, applyAppTheme } = require('../../utils/theme')
const { tapFeedback } = require('../../utils/feedback')
const { emitPetLook } = require('../../utils/pet-events')

const createEditorState = (item = null) => {
  if (!item) {
    return {
      selectedWorkoutId: '',
      editorMode: 'create',
      editorDirty: false,
      formName: '',
      formDuration: 30,
      formCalories: 200,
      formEnabled: true
    }
  }

  return {
    selectedWorkoutId: item.id,
    editorMode: 'edit',
    editorDirty: false,
    formName: item.name,
    formDuration: item.defaultDuration,
    formCalories: item.defaultCalories,
    formEnabled: item.enabled !== false
  }
}

Page({
  data: {
    workoutTypes: [],
    selectedWorkoutId: '',
    editorMode: 'edit',
    editorDirty: false,
    formName: '',
    formDuration: 30,
    formCalories: 200,
    formEnabled: true,
    enabledCount: 0,
    themeClass: 'theme-default',
    themeBackground: ''
  },

  onShow() {
    this.refreshWorkouts()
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

  refreshWorkouts() {
    const workoutTypes = getWorkoutTypes()
    const theme = applyAppTheme(getAppTheme())
    const selectedWorkout = workoutTypes.find((item) => item.id === this.data.selectedWorkoutId)
    const fallbackWorkout = selectedWorkout || workoutTypes[0] || null
    const nextData = {
      workoutTypes,
      enabledCount: workoutTypes.filter((item) => item.enabled !== false).length,
      themeClass: theme.className,
      themeBackground: theme.backgroundImage
    }

    if (this.data.editorMode === 'create') {
      this.setData(nextData)
      return
    }

    if (!this.data.editorDirty && fallbackWorkout) {
      Object.assign(nextData, createEditorState(fallbackWorkout))
    } else if (!fallbackWorkout) {
      Object.assign(nextData, createEditorState())
    } else if (!selectedWorkout) {
      Object.assign(nextData, createEditorState(fallbackWorkout))
    }

    this.setData(nextData)
  },

  selectWorkout(event) {
    tapFeedback()
    const id = event.currentTarget.dataset.id
    const item = this.data.workoutTypes.find((type) => type.id === id)
    if (!item) {
      return
    }
    this.setData(createEditorState(item))
  },

  createWorkout() {
    tapFeedback()
    this.setData(createEditorState())
  },

  cancelCreateWorkout() {
    tapFeedback()
    const fallback = this.data.workoutTypes[0]
    if (fallback) {
      this.setData(createEditorState(fallback))
    }
  },

  onEditorInput(event) {
    const field = event.currentTarget.dataset.field
    const rawValue = event.detail.value

    if (field === 'formName') {
      this.setData({
        formName: rawValue,
        editorDirty: true
      })
      return
    }

    const value = Number(rawValue)
    if (Number.isNaN(value)) {
      return
    }

    this.setData({
      [field]: Math.max(field === 'formDuration' ? 1 : 0, value),
      editorDirty: true
    })
  },

  onEnabledChange(event) {
    this.setData({
      formEnabled: Boolean(event.detail.value),
      editorDirty: true
    })
  },

  saveWorkout() {
    tapFeedback()
    const name = this.data.formName.trim()
    const duration = Math.max(1, Number(this.data.formDuration) || 0)
    const calories = Math.max(0, Number(this.data.formCalories) || 0)
    const currentId = this.data.selectedWorkoutId
    const currentItem = this.data.workoutTypes.find((item) => item.id === currentId)
    const duplicate = this.data.workoutTypes.find((item) => item.name === name && item.id !== currentId)

    if (!name) {
      wx.showToast({
        title: '请输入训练名称',
        icon: 'none'
      })
      return
    }

    if (duplicate) {
      wx.showToast({
        title: '名称已存在',
        icon: 'none'
      })
      return
    }

    if (
      this.data.editorMode === 'edit' &&
      currentItem &&
      currentItem.enabled !== false &&
      !this.data.formEnabled &&
      this.data.enabledCount <= 1
    ) {
      wx.showToast({
        title: '至少保留一个启用项',
        icon: 'none'
      })
      return
    }

    if (this.data.editorMode === 'create') {
      const nextList = addWorkoutType({
        name,
        defaultDuration: duration,
        defaultCalories: calories,
        enabled: this.data.formEnabled
      })
      const saved = nextList[nextList.length - 1]
      this.setData(saved ? createEditorState(saved) : createEditorState(), () => {
        this.refreshWorkouts()
      })
      wx.showToast({
        title: '训练项已新增',
        icon: 'success'
      })
      return
    }

    if (currentId) {
      updateWorkoutType(currentId, {
        name,
        defaultDuration: duration,
        defaultCalories: calories,
        enabled: this.data.formEnabled
      })
      this.setData({
        editorDirty: false
      }, () => {
        this.refreshWorkouts()
      })
      wx.showToast({
        title: '训练项已保存',
        icon: 'success'
      })
    }
  },

  deleteWorkout(event) {
    tapFeedback()
    const id = event.currentTarget.dataset.id
    const item = this.data.workoutTypes.find((type) => type.id === id)
    if (!item) {
      return
    }
    if (this.data.workoutTypes.length <= 1) {
      wx.showToast({
        title: '至少保留一个训练项',
        icon: 'none'
      })
      return
    }

    wx.showModal({
      title: '删除训练项',
      content: `删除「${item.name}」后不可恢复，确定继续吗？`,
      confirmText: '删除',
      confirmColor: '#c0392b',
      success: (res) => {
        if (!res.confirm) {
          return
        }
        deleteWorkoutType(id)
        this.refreshWorkouts()
        wx.showToast({
          title: '已删除',
          icon: 'success'
        })
      }
    })
  },

  toggleWorkout(event) {
    tapFeedback()
    const id = event.currentTarget.dataset.id
    const item = this.data.workoutTypes.find((type) => type.id === id)
    if (!item) {
      return
    }
    if (item.enabled !== false && this.data.enabledCount <= 1) {
      wx.showToast({
        title: '至少保留一个启用项',
        icon: 'none'
      })
      return
    }
    toggleWorkoutTypeEnabled(id)
    this.refreshWorkouts()
  },

  moveWorkout(event) {
    const id = event.currentTarget.dataset.id
    const step = Number(event.currentTarget.dataset.step)
    const index = this.data.workoutTypes.findIndex((item) => item.id === id)
    const targetIndex = index + step

    if (index < 0 || targetIndex < 0 || targetIndex >= this.data.workoutTypes.length) {
      return
    }

    tapFeedback()
    moveWorkoutType(id, step)
    this.refreshWorkouts()
  }
})
