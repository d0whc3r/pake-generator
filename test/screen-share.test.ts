import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { afterEach, expect, it, vi } from 'vitest'
import { readApp } from '../src/lib/registry'

const filename = 'screen-share.js'
const script = readFileSync(`apps/inject/${filename}`, 'utf8')
const apps = ['slack', 'discord', 'telegram'].map((id) => readApp(id))

function loadPicker(getDisplayMedia: () => Promise<unknown>, origin = new URL(apps[0].url).origin) {
  const mediaDevices = { getDisplayMedia }
  const dialog = Object.assign(new EventTarget(), {
    append: vi.fn(),
    remove: vi.fn(),
    showModal: vi.fn(),
  })
  const choose = new EventTarget()
  const cancel = new EventTarget()
  const elements = [dialog, choose, cancel]
  runInNewContext(script, {
    clearTimeout,
    document: { body: { append: vi.fn() }, createElement: () => elements.shift() },
    DOMException,
    navigator: { language: 'es', mediaDevices },
    setTimeout,
    window: { origin },
  })
  return { cancel, choose, dialog, mediaDevices }
}

afterEach(() => {
  vi.useRealTimers()
})

it.each(apps)(
  '$id retries capture from a fresh click only when WebKit requires it',
  async (app) => {
    expect(app.inject).toContain(filename)
    const capture = vi
      .fn()
      .mockRejectedValueOnce(new DOMException('Gesture required', 'InvalidStateError'))
      .mockResolvedValueOnce('video')
    const { mediaDevices, choose, dialog } = loadPicker(capture, new URL(app.url).origin)
    const result = mediaDevices.getDisplayMedia()
    await vi.waitFor(() => expect(dialog.showModal).toHaveBeenCalledOnce())
    expect(capture).toHaveBeenCalledOnce()
    choose.dispatchEvent(new Event('click'))
    await expect(result).resolves.toBe('video')
    expect(dialog.remove).toHaveBeenCalledOnce()
  },
)

it('propagates native rejection without reopening the picker', async () => {
  const denied = new DOMException('Denied', 'NotAllowedError')
  const { mediaDevices, dialog } = loadPicker(async () => {
    throw denied
  })
  await expect(mediaDevices.getDisplayMedia()).rejects.toBe(denied)
  expect(dialog.showModal).not.toHaveBeenCalled()
})

it('allows cancelling a stuck picker and stops tracks delivered after cancellation', async () => {
  vi.useFakeTimers()
  const native = Promise.withResolvers<unknown>()
  const { mediaDevices, dialog, cancel } = loadPicker(() => native.promise)
  const result = mediaDevices.getDisplayMedia()
  await vi.runOnlyPendingTimersAsync()
  expect(dialog.showModal).toHaveBeenCalledOnce()
  cancel.dispatchEvent(new Event('click'))
  await expect(result).rejects.toMatchObject({ name: 'AbortError' })
  const stop = vi.fn()
  native.resolve({ getTracks: () => [{ stop }] })
  await vi.runOnlyPendingTimersAsync()
  expect(stop).toHaveBeenCalledOnce()
})

it.each([
  'https://accounts.google.com',
  'https://app.slack.com.example.org',
  'http://discord.com',
  'https://telegram.org',
])('leaves capture untouched on %s', (origin) => {
  const capture = vi.fn()
  expect(loadPicker(capture, origin).mediaDevices.getDisplayMedia).toBe(capture)
})

it('rejects overlapping requests and handles Escape', async () => {
  const native = Promise.withResolvers<unknown>()
  const capture = vi.fn().mockReturnValue(native.promise)
  const { mediaDevices, dialog } = loadPicker(capture)
  const first = mediaDevices.getDisplayMedia()
  await expect(mediaDevices.getDisplayMedia()).rejects.toMatchObject({ name: 'InvalidStateError' })
  dialog.dispatchEvent(new Event('cancel'))
  await expect(first).rejects.toMatchObject({ name: 'AbortError' })
  expect(capture).toHaveBeenCalledOnce()
})
