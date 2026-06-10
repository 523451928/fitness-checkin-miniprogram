const STORAGE_KEY = 'fitness_pet_dog_v1'
const BARK_SOUND_SRC = '/assets/audio/dog-bark.wav'
let createScopedThreejs = null

try {
  ({ createScopedThreejs } = require('../../miniprogram_npm/threejs-miniprogram/index.js'))
} catch (error) {
  createScopedThreejs = null
}

const { onPetLook } = require('../../utils/pet-events')

const actionMap = {
  feed: {
    delta: 6,
    moodClass: 'dog-happy',
    message: '吃饱啦，今天也要动起来'
  },
  play: {
    delta: 8,
    moodClass: 'dog-excited',
    message: '汪，陪你完成下一组'
  },
  rest: {
    delta: 4,
    moodClass: 'dog-rest',
    message: '休息一下，节奏更稳'
  }
}

const tapResponses = [
  '汪！我看到你啦',
  '摸摸头，马上出发',
  '一起动起来',
  '今天也陪你练',
  '我准备好啦'
]

const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

Component({
  properties: {
    training: {
      type: Boolean,
      value: false,
      observer(value) {
        this.setData({
          message: value ? '我也开始训练啦' : '点我互动，一起打卡',
          moodClass: value ? 'dog-training-mood' : this.data.savedMoodClass || 'dog-idle',
          panelOpen: value ? false : this.data.panelOpen
        })
      }
    }
  },

  data: {
    x: 230,
    y: 520,
    lastX: 230,
    lastY: 520,
    dragStartX: 0,
    dragStartY: 0,
    dragOffsetX: 0,
    dragOffsetY: 0,
    dragMoved: false,
    skipNextTap: false,
    panelOpen: false,
    jumping: false,
    barking: false,
    useThree: true,
    dogFocused: false,
    lookClass: 'look-center',
    affection: 42,
    moodClass: 'dog-idle',
    savedMoodClass: 'dog-idle',
    message: '点我互动，一起打卡'
  },

  lifetimes: {
    attached() {
      const windowInfo = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
      const defaultX = Math.max(12, windowInfo.windowWidth - 230)
      const defaultY = Math.max(120, windowInfo.windowHeight - 330)
      const saved = wx.getStorageSync(STORAGE_KEY)

      if (saved) {
        const x = clamp(typeof saved.x === 'number' ? saved.x : defaultX, 8, Math.max(8, windowInfo.windowWidth - 230))
        const y = clamp(typeof saved.y === 'number' ? saved.y : defaultY, 80, Math.max(80, windowInfo.windowHeight - 260))
        this.setData({
          ...saved,
          x,
          y,
          lastX: x,
          lastY: y,
          lookClass: 'look-center',
          savedMoodClass: saved.moodClass || 'dog-idle'
        })
      } else {
        this.setData({
          x: defaultX,
          y: defaultY,
          lastX: defaultX,
          lastY: defaultY
        })
      }

      this.unsubscribePetLook = onPetLook((point) => {
        this.lookAtPoint(point)
      })
    },

    ready() {
      this.initThree()
    },

    detached() {
      if (this.unsubscribePetLook) {
        this.unsubscribePetLook()
        this.unsubscribePetLook = null
      }
      if (this.focusTimer) {
        clearTimeout(this.focusTimer)
        this.focusTimer = null
      }
      if (this.barkTimer) {
        clearTimeout(this.barkTimer)
        this.barkTimer = null
      }
      this.stopThreeLoop()
      this.disposeThree()
    }
  },

  methods: {
    initThree() {
      if (this.threeInitStarted) {
        return
      }
      this.threeInitStarted = true

      if (!createScopedThreejs || !wx.createSelectorQuery) {
        this.setData({
          useThree: false
        })
        return
      }

      wx.createSelectorQuery()
        .in(this)
        .select('#petDogCanvas')
        .node()
        .exec((res) => {
          const canvas = res && res[0] && res[0].node
          if (!canvas) {
            this.setData({
              useThree: false
            })
            return
          }

          const windowInfo = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
          const rpxToPx = windowInfo.windowWidth / 750
          const size = Math.max(140, Math.round(220 * rpxToPx))
          const pixelRatio = windowInfo.pixelRatio || 1

          canvas.width = size * pixelRatio
          canvas.height = size * pixelRatio

          const THREE = createScopedThreejs(canvas)
          const renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: true,
            alpha: true
          })

          renderer.setClearColor(0x000000, 0)
          renderer.setPixelRatio(pixelRatio)
          renderer.setSize(size, size, false)

          this.THREE = THREE
          this.canvas = canvas
          this.renderer = renderer
          this.scene = new THREE.Scene()
          this.scene.background = new THREE.Color(0xf7fbff)
          this.scene.fog = null
          this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
          this.camera.position.set(0, 0, 7.8)
          this.dogPulse = 1
          this.lookRotation = { x: 0, y: 0 }

          this.addLights()
          this.buildDog()
          this.setData({
            useThree: true
          })
          this.startThreeLoop()
        })
    },

    addLights() {
      const THREE = this.THREE
      const ambient = new THREE.AmbientLight(0xffffff, 1.7)
      const key = new THREE.DirectionalLight(0xffffff, 2.1)
      key.position.set(3, 4, 6)
      const fill = new THREE.DirectionalLight(0xffd29a, 0.85)
      fill.position.set(-3, -1, 4)
      const accent = new THREE.PointLight(0xffffff, 0.75, 14)
      accent.position.set(-1.4, 1.4, 3.2)
      this.scene.add(ambient)
      this.scene.add(key)
      this.scene.add(fill)
      this.scene.add(accent)
    },

    buildDog() {
      const THREE = this.THREE
      const group = new THREE.Group()
      this.scene.add(group)
      this.dogRoot = group

      const outlineMaterial = new THREE.MeshBasicMaterial({
        color: 0x5a3a1d,
        side: THREE.BackSide
      })
      const skin = new THREE.MeshPhongMaterial({
        color: 0xe9bd6a,
        shininess: 62,
        specular: 0x8f6430
      })
      const skinLight = new THREE.MeshPhongMaterial({
        color: 0xf9dda0,
        shininess: 64,
        specular: 0xa87935
      })
      const cream = new THREE.MeshPhongMaterial({
        color: 0xfff2da,
        shininess: 70,
        specular: 0xb9874f
      })
      const dark = new THREE.MeshPhongMaterial({
        color: 0x121b25,
        shininess: 48,
        specular: 0x303844
      })
      const eyeMaterial = new THREE.MeshPhongMaterial({
        color: 0x101820,
        shininess: 80,
        specular: 0x505866
      })
      const highlight = new THREE.MeshBasicMaterial({
        color: 0xffffff
      })
      const patch = new THREE.MeshPhongMaterial({
        color: 0x8b5329,
        shininess: 52,
        specular: 0x6f421f
      })
      const innerEar = new THREE.MeshPhongMaterial({
        color: 0xc37a4a,
        shininess: 45,
        specular: 0x7e4c2c
      })
      const tongue = new THREE.MeshPhongMaterial({
        color: 0xf07a87,
        shininess: 58,
        specular: 0xba5b65
      })

      const addOutline = (mesh, scale = 1.08) => {
        const outline = new THREE.Mesh(mesh.geometry.clone(), outlineMaterial)
        outline.position.copy(mesh.position)
        outline.rotation.copy(mesh.rotation)
        outline.scale.copy(mesh.scale).multiplyScalar(scale)
        group.add(outline)
        return outline
      }

      const addSphere = (radius, material, scale, position, rotation) => {
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 36, 24), material)
        mesh.scale.set(scale[0], scale[1], scale[2])
        mesh.position.set(position[0], position[1], position[2])
        if (rotation) {
          mesh.rotation.set(rotation[0], rotation[1], rotation[2])
        }
        group.add(mesh)
        return mesh
      }

      const faceShadow = new THREE.Mesh(
        new THREE.CircleGeometry(1.46, 60),
        new THREE.MeshBasicMaterial({
          color: 0x172033,
          transparent: true,
          opacity: 0.12
        })
      )
      faceShadow.position.set(0.16, -0.15, -0.62)
      faceShadow.scale.set(1.12, 0.92, 1)
      group.add(faceShadow)

      const earGeo = new THREE.SphereGeometry(0.5, 32, 22)
      const makeEar = (side) => {
        const ear = new THREE.Mesh(earGeo, patch)
        ear.scale.set(0.76, 1.64, 0.5)
        ear.position.set(side * 0.96, -0.03, -0.12)
        ear.rotation.z = side * 0.38
        ear.rotation.y = side * -0.12
        group.add(ear)
        addOutline(ear, 1.08)

        const inner = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), innerEar)
        inner.scale.set(0.7, 1.32, 0.28)
        inner.position.set(side * 0.97, -0.06, 0.12)
        inner.rotation.z = side * 0.29
        inner.rotation.y = side * -0.08
        group.add(inner)
        return ear
      }

      const earLeft = makeEar(-1)
      const earRight = makeEar(1)
      this.ears = [earLeft, earRight]

      const head = addSphere(1.02, skin, [1.22, 1.16, 0.8], [0, 0.06, 0])
      addOutline(head, 1.075)
      this.head = head

      const foreheadPatch = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), skinLight)
      foreheadPatch.scale.set(0.86, 0.6, 0.16)
      foreheadPatch.position.set(-0.16, 0.5, 0.82)
      foreheadPatch.rotation.z = -0.12
      group.add(foreheadPatch)

      const muzzleBase = addSphere(0.58, cream, [1.44, 0.8, 0.46], [0, -0.39, 0.96])
      addOutline(muzzleBase, 1.055)
      this.muzzle = muzzleBase

      const leftCheek = addSphere(0.28, cream, [0.92, 0.72, 0.3], [-0.28, -0.38, 1.08])
      const rightCheek = addSphere(0.28, cream, [0.92, 0.72, 0.3], [0.28, -0.38, 1.08])
      this.cheeks = [leftCheek, rightCheek]

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 16), dark)
      nose.scale.set(1.16, 0.82, 0.7)
      nose.position.set(0, -0.25, 1.34)
      group.add(nose)
      this.nose = nose

      const mouthBridge = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.16, 0.018), dark)
      mouthBridge.position.set(0, -0.36, 1.3)
      group.add(mouthBridge)

      const mouthLeft = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 8, 24, Math.PI), dark)
      mouthLeft.position.set(-0.095, -0.47, 1.26)
      mouthLeft.rotation.x = Math.PI / 2
      mouthLeft.rotation.z = Math.PI * 0.96
      group.add(mouthLeft)

      const mouthRight = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 8, 24, Math.PI), dark)
      mouthRight.position.set(0.095, -0.47, 1.26)
      mouthRight.rotation.x = Math.PI / 2
      mouthRight.rotation.z = Math.PI * 1.04
      group.add(mouthRight)
      this.mouth = [mouthLeft, mouthRight]

      const tongueMesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 28, 18), tongue)
      tongueMesh.scale.set(0.7, 1.32, 0.26)
      tongueMesh.position.set(0, -0.67, 1.38)
      group.add(tongueMesh)
      this.tongue = tongueMesh

      const tongueTop = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 12), tongue)
      tongueTop.scale.set(1.1, 0.58, 0.26)
      tongueTop.position.set(0, -0.55, 1.39)
      group.add(tongueTop)
      this.tongueTop = tongueTop

      const tongueLine = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.22, 0.014), new THREE.MeshBasicMaterial({
        color: 0xc95b69,
        transparent: true,
        opacity: 0.46
      }))
      tongueLine.position.set(0, -0.68, 1.43)
      group.add(tongueLine)
      this.tongueLine = tongueLine

      const eyeGeo = new THREE.SphereGeometry(0.15, 26, 18)
      const eyeLeft = new THREE.Mesh(eyeGeo, eyeMaterial)
      eyeLeft.scale.set(0.9, 1.08, 0.64)
      eyeLeft.position.set(-0.39, 0.2, 1.14)
      group.add(eyeLeft)
      const eyeRight = new THREE.Mesh(eyeGeo, eyeMaterial)
      eyeRight.scale.set(0.9, 1.08, 0.64)
      eyeRight.position.set(0.39, 0.2, 1.14)
      group.add(eyeRight)
      this.eyes = [eyeLeft, eyeRight]

      const eyeHighlightGeo = new THREE.SphereGeometry(0.04, 10, 8)
      const eyeLeftHighlight = new THREE.Mesh(eyeHighlightGeo, highlight)
      eyeLeftHighlight.position.set(-0.43, 0.26, 1.24)
      group.add(eyeLeftHighlight)
      const eyeRightHighlight = new THREE.Mesh(eyeHighlightGeo, highlight)
      eyeRightHighlight.position.set(0.35, 0.26, 1.24)
      group.add(eyeRightHighlight)
      this.eyeHighlights = [eyeLeftHighlight, eyeRightHighlight]

      group.rotation.x = -0.03
      group.rotation.y = -0.04
      group.position.set(0, -0.02, 0)
      this.dogBaseScale = 1.62
      group.scale.set(this.dogBaseScale, this.dogBaseScale, this.dogBaseScale)
    },

    startThreeLoop() {
      if (!this.renderer || !this.scene || !this.camera) {
        return
      }

      this.stopThreeLoop()
      const step = (time) => {
        if (!this.renderer || !this.scene || !this.camera) {
          return
        }
        this.updateThreeDog(time || Date.now())
        this.renderer.render(this.scene, this.camera)

        const nextFrame = this.canvas && this.canvas.requestAnimationFrame
          ? this.canvas.requestAnimationFrame(step)
          : setTimeout(() => step(Date.now()), 16)
        this.threeFrameId = nextFrame
      }

      step(Date.now())
    },

    stopThreeLoop() {
      if (!this.threeFrameId) {
        return
      }
      if (this.canvas && this.canvas.cancelAnimationFrame) {
        this.canvas.cancelAnimationFrame(this.threeFrameId)
      } else {
        clearTimeout(this.threeFrameId)
      }
      this.threeFrameId = null
    },

    updateThreeDog(time) {
      const elapsed = time / 1000
      const target = this.lookRotation || { x: 0, y: 0 }
      const gaze = this.gazeVector || { x: 0, y: 0 }
      const trainingBoost = this.properties.training ? 1.4 : 1
      const barkBoost = this.data.barking ? 1.08 : 1
      const baseScale = this.dogBaseScale || 1.62
      const baseTurn = -0.05
      const baseLift = -0.025
      const autoSpin = this.data.dogFocused ? 0 : Math.sin(elapsed * 0.72) * 0.035

      if (this.dogRoot) {
        this.dogRoot.rotation.y += (baseTurn + target.y + autoSpin - this.dogRoot.rotation.y) * 0.18
        this.dogRoot.rotation.x += (baseLift + target.x - this.dogRoot.rotation.x) * 0.18
        this.dogRoot.rotation.z = Math.sin(elapsed * 1.18) * 0.03 + target.y * 0.03
        this.dogRoot.position.y = Math.sin(elapsed * 2.1) * 0.06 * trainingBoost
        this.dogRoot.position.z = Math.sin(elapsed * 1.35) * 0.025
        this.dogRoot.scale.set(
          baseScale * barkBoost,
          baseScale * barkBoost + Math.sin(elapsed * 3.1) * 0.025,
          baseScale * barkBoost
        )
      }

      if (this.head) {
        this.head.rotation.z = Math.sin(elapsed * 2.2) * 0.04
        this.head.rotation.x = Math.sin(elapsed * 1.8) * 0.035
      }

      if (this.eyes && this.eyes.length === 2) {
        const eyeOffset = clamp(gaze.x * 0.13, -0.13, 0.13)
        const eyeLift = clamp(gaze.y * 0.095, -0.095, 0.095)
        const eyeScale = this.data.barking ? 1.16 : 1
        this.eyes[0].position.y = 0.2 + eyeLift
        this.eyes[1].position.y = 0.2 + eyeLift
        this.eyes[0].position.x = -0.39 + eyeOffset
        this.eyes[1].position.x = 0.39 + eyeOffset
        this.eyes[0].scale.set(0.9 * eyeScale, 1.08 * eyeScale, 0.64 * eyeScale)
        this.eyes[1].scale.set(0.9 * eyeScale, 1.08 * eyeScale, 0.64 * eyeScale)
      }

      if (this.eyeHighlights && this.eyeHighlights.length === 2) {
        const shineOffset = clamp(gaze.x * 0.09, -0.09, 0.09)
        const shineLift = clamp(gaze.y * 0.065, -0.065, 0.065)
        this.eyeHighlights[0].position.x = -0.43 + shineOffset
        this.eyeHighlights[1].position.x = 0.35 + shineOffset
        this.eyeHighlights[0].position.y = 0.26 + shineLift
        this.eyeHighlights[1].position.y = 0.26 + shineLift
      }

      if (this.ears && this.ears.length === 2) {
        const earWag = Math.sin(elapsed * 5.2) * (this.properties.training ? 0.22 : 0.12)
        this.ears[0].rotation.z = -0.31 + earWag * 0.45
        this.ears[1].rotation.z = 0.31 - earWag * 0.45
      }

      if (this.tongue) {
        const tongueDrop = this.data.barking ? 0.07 : 0
        const tonguePulse = Math.sin(elapsed * 4.2) * (this.data.barking ? 0.035 : 0.012)
        this.tongue.position.y = -0.67 - tongueDrop + tonguePulse
        this.tongue.scale.y = this.data.barking ? 1.5 : 1.32
      }

      if (this.tongueTop) {
        this.tongueTop.position.y = this.data.barking ? -0.57 : -0.55
      }

      if (this.tongueLine) {
        this.tongueLine.position.y = this.data.barking ? -0.75 : -0.68
      }

      if (this.data.barking) {
        this.dogPulse = Math.max(0.92, (this.dogPulse || 1) * 0.94)
      } else {
        this.dogPulse += (1 - this.dogPulse) * 0.08
      }
    },

    disposeThree() {
      if (this.scene && this.scene.traverse) {
        this.scene.traverse((obj) => {
          if (obj.geometry && obj.geometry.dispose) {
            obj.geometry.dispose()
          }
          if (obj.material) {
            if (Array.isArray(obj.material)) {
              obj.material.forEach((material) => {
                if (material && material.dispose) {
                  material.dispose()
                }
              })
            } else if (obj.material.dispose) {
              obj.material.dispose()
            }
          }
        })
      }

      this.THREE = null
      this.renderer = null
      this.scene = null
      this.camera = null
      this.dogRoot = null
      this.body = null
      this.head = null
      this.eyes = null
      this.ears = null
      this.eyeHighlights = null
      this.muzzle = null
      this.nose = null
      this.mouth = null
      this.tongue = null
      this.tongueTop = null
      this.tongueLine = null
      this.cheeks = null
      this.dogBaseScale = null
      this.tail = null
    },

    startDrag(event) {
      const touch = event.touches && event.touches[0]
      if (!touch) {
        return
      }
      this.setData({
        dragStartX: touch.clientX,
        dragStartY: touch.clientY,
        dragOffsetX: touch.clientX - this.data.x,
        dragOffsetY: touch.clientY - this.data.y,
        dragMoved: false,
        skipNextTap: false
      })
      this.lookAtPoint({
        x: touch.clientX,
        y: touch.clientY
      })
    },

    moveDog(event) {
      const touch = event.touches && event.touches[0]
      if (!touch) {
        return
      }
      const windowInfo = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
      const nextX = Math.max(8, Math.min(windowInfo.windowWidth - 230, touch.clientX - this.data.dragOffsetX))
      const nextY = Math.max(80, Math.min(windowInfo.windowHeight - 260, touch.clientY - this.data.dragOffsetY))
      const moved = Math.abs(touch.clientX - this.data.dragStartX) > 6 || Math.abs(touch.clientY - this.data.dragStartY) > 6

      this.setData({
        x: nextX,
        y: nextY,
        lastX: nextX,
        lastY: nextY,
        dragMoved: moved
      })
    },

    endDrag() {
      if (this.data.dragMoved) {
        this.setData({
          skipNextTap: true
        })
      }
      const state = this.getSavedState()
      wx.setStorageSync(STORAGE_KEY, {
        ...state,
        x: this.data.lastX,
        y: this.data.lastY
      })
    },

    togglePanel() {
      if (this.data.skipNextTap) {
        this.setData({
          skipNextTap: false
        })
        return
      }

      if (this.data.panelOpen) {
        this.setData({
          panelOpen: false,
          barking: false
        })
        return
      }

      this.barkTwice()
      const response = tapResponses[Math.floor(Math.random() * tapResponses.length)]
      this.setData({
        panelOpen: true,
        jumping: true,
        dogFocused: true,
        message: this.properties.training ? '汪汪！训练中，我陪你坚持' : `汪汪！${response}`
      })
      this.clearFocusLater()
      setTimeout(() => {
        this.setData({
          jumping: false
        })
      }, 260)
    },

    barkTwice() {
      if (this.barkTimer) {
        clearTimeout(this.barkTimer)
      }

      this.setData({
        barking: true
      })
      this.tapFeedback()
      this.playBarkSound()

      this.barkTimer = setTimeout(() => {
        this.setData({
          barking: false
        })
        this.barkTimer = null
      }, 820)
    },

    playBarkSound() {
      if (!wx.createInnerAudioContext) {
        return
      }

      const audio = wx.createInnerAudioContext()
      audio.src = BARK_SOUND_SRC
      audio.obeyMuteSwitch = false
      audio.volume = 1
      audio.onEnded(() => {
        audio.destroy && audio.destroy()
      })
      audio.onError(() => {
        audio.destroy && audio.destroy()
      })
      audio.play()
    },

    handleAction(event) {
      const action = actionMap[event.currentTarget.dataset.action]
      if (!action) {
        return
      }

      this.tapFeedback()
      const affection = Math.min(100, this.data.affection + action.delta)
      const moodClass = this.properties.training ? 'dog-training-mood' : action.moodClass
      const nextData = {
        affection,
        moodClass,
        savedMoodClass: action.moodClass,
        message: this.properties.training ? '边训练边互动，状态拉满' : action.message,
        jumping: true
      }

      this.setData(nextData)
      wx.setStorageSync(STORAGE_KEY, {
        ...this.getSavedState(),
        affection,
        moodClass: action.moodClass,
        message: action.message
      })

      setTimeout(() => {
        this.setData({
          jumping: false
        })
      }, 260)
    },

    getSavedState() {
      return {
        affection: this.data.affection,
        moodClass: this.data.savedMoodClass,
        message: this.data.message,
        x: this.data.lastX,
        y: this.data.lastY
      }
    },

    lookAtPoint(point) {
      const center = this.getDogCenter()
      const dx = point.x - center.x
      const dy = point.y - center.y
      const absX = Math.abs(dx)
      const absY = Math.abs(dy)
      let lookClass = 'look-center'

      if (Math.max(absX, absY) > 18) {
        if (absX > absY * 0.78) {
          lookClass = dx > 0 ? 'look-right' : 'look-left'
        } else {
          lookClass = dy > 0 ? 'look-down' : 'look-up'
        }
      }

      this.lookRotation = {
        x: clamp((dy / 180) * 0.22, -0.22, 0.22),
        y: clamp((dx / 180) * 0.32, -0.32, 0.32)
      }
      this.gazeVector = {
        x: clamp(dx / 120, -1, 1),
        y: clamp(-dy / 120, -1, 1)
      }

      this.setData({
        lookClass,
        dogFocused: true
      })
      this.clearFocusLater()
    },

    getDogCenter() {
      const windowInfo = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
      const rpxToPx = windowInfo.windowWidth / 750

      return {
        x: this.data.x + 320 * rpxToPx,
        y: this.data.y + 300 * rpxToPx
      }
    },

    clearFocusLater() {
      if (this.focusTimer) {
        clearTimeout(this.focusTimer)
      }
      this.focusTimer = setTimeout(() => {
        this.setData({
          dogFocused: false
        })
        this.focusTimer = null
      }, 900)
    },

    tapFeedback() {
      if (!wx.vibrateShort) {
        return
      }
      wx.vibrateShort({
        type: 'light'
      })
    }
  }
})
