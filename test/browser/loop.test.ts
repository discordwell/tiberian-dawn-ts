import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LoopClass } from '../../src/browser/page/loop.ts'

test('each picture of a 60 Hz screen gets one step, and a faster or slower one 60 steps a second', () => {
  // Browsers round the time of a picture. With that some pictures got two steps and the next ones none, so scrolling jerked.
  const Steps = (hz: number): number[] => {
    const loop = new LoopClass(() => {})
    return Array.from({ length: hz * 10 }, (_, picture) => {
      const before = loop.TickCount
      loop.Advance(Math.round((picture * 10000) / hz) / 10)
      return loop.TickCount - before
    }).slice(1)
  }
  assert.deepEqual(new Set(Steps(60)), new Set([1]))
  for (const hz of [25, 75, 120, 144]) {
    const sum = Steps(hz).reduce((sum, steps) => sum + steps)
    assert.ok(Math.abs(sum - 600) <= 6, `${sum} steps in 10 seconds of ${hz} Hz`)
  }
})
