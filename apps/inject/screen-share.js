;(() => {
  const media = navigator.mediaDevices
  const allowedOrigin = /^https:\/\/(?:(?:[\w-]+\.)*(?:slack|discord)\.com|web\.telegram\.org)$/
  if (
    !allowedOrigin.test(window.origin) ||
    !('mediaDevices' in navigator) ||
    typeof media.getDisplayMedia !== 'function'
  ) {
    return
  }

  const capture = media.getDisplayMedia.bind(media)
  const pickerDelayMs = 5000
  const spanish = navigator.language.startsWith('es')
  let pending = false

  media.getDisplayMedia = async (options) => {
    if (pending) {
      throw new DOMException('Screen picker already open', 'InvalidStateError')
    }
    const dialog = document.createElement('dialog')
    const choose = document.createElement('button')
    const cancel = document.createElement('button')
    choose.textContent = spanish ? 'Elegir pantalla' : 'Choose screen'
    cancel.textContent = spanish ? 'Cancelar' : 'Cancel'
    dialog.append(spanish ? 'Compartir pantalla ' : 'Share screen ', choose, cancel)

    let timer
    let cancelled = false
    /** @type {Promise<never>} */
    const cancellation = new Promise((_, reject) => {
      function abort() {
        cancelled = true
        reject(new DOMException('Screen sharing cancelled', 'AbortError'))
      }
      cancel.addEventListener('click', abort)
      dialog.addEventListener('cancel', abort)
    })

    function showDialog() {
      if (!dialog.isConnected) {
        document.body.append(dialog)
      }
      if (!dialog.open) {
        dialog.showModal()
      }
    }

    async function request() {
      choose.hidden = true
      timer = setTimeout(showDialog, pickerDelayMs)
      const stream = await capture(options)
      // WebKit cannot abort the native picker. Release a late selection immediately.
      if (cancelled) {
        for (const track of stream.getTracks()) {
          track.stop()
        }
      }
      return stream
    }

    pending = true
    try {
      return await Promise.race([request(), cancellation])
    } catch (error) {
      if (error.name !== 'InvalidStateError') {
        throw error
      }
      // WebKit requires a fresh gesture when the original click has expired.
      clearTimeout(timer)
      choose.hidden = false
      showDialog()
      /** @type {Promise<MediaStream>} */
      const retry = new Promise((resolve) => {
        choose.addEventListener('click', () => resolve(request()), { once: true })
      })
      return await Promise.race([retry, cancellation])
    } finally {
      clearTimeout(timer)
      dialog.remove()
      pending = false
    }
  }
})()
