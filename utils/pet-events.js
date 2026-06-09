const lookListeners = []

const onPetLook = (listener) => {
  if (typeof listener !== 'function') {
    return () => {}
  }

  lookListeners.push(listener)

  return () => {
    const index = lookListeners.indexOf(listener)
    if (index >= 0) {
      lookListeners.splice(index, 1)
    }
  }
}

const emitPetLook = (point) => {
  if (!point || typeof point.x !== 'number' || typeof point.y !== 'number') {
    return
  }

  lookListeners.slice().forEach((listener) => {
    listener(point)
  })
}

module.exports = {
  onPetLook,
  emitPetLook
}
