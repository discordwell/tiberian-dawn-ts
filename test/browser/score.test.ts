import assert from 'node:assert/strict'
import { test } from 'node:test'
import { KN_A, KN_RETURN, Keyboard } from '../../src/engine/all.ts'
import '../../src/browser/draw/all.ts'
import { Alloc_Object, Input_Name, MAXSCOREOBJS, ScoreObjs, ScorePrintClass } from '../../src/browser/draw/score.ts'
import { Set_Font } from '../../src/browser/draw/shared.ts'

// Found with a list of best scores that was still empty: the original never comes back from this.
test('a key that is pressed while every place for a moving object is taken still gets into the name', () => {
  Set_Font(new Uint8Array(1024)) // every letter is empty
  ScoreObjs.fill(null)
  ScoreObjs[0] = { Update() {} } as never // as the clock at the top, which stays
  for (let i = 1; i < MAXSCOREOBJS; i++) Alloc_Object(new ScorePrintClass('    ', 0, 0, []))
  const fame = { name: ' '.repeat(11), score: 1, level: 1 }
  Keyboard.Clear()
  Keyboard.Put(KN_A)

  const screen = Input_Name(fame, 0, 0, [])
  for (let tick = 0; tick < 60; tick++) assert.ok(!screen.next().done)
  Keyboard.Put(KN_RETURN)
  assert.ok(screen.next().done)
  assert.equal(fame.name, 'A')
})
