const { test } = require('node:test')
const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')
const { waitForState } = require('./virtual-peer.cjs')

test('initial sync waits for both the handshake and acknowledgement, in either event order', async () => {
  for (const order of [['synced', 'unsyncedChanges'], ['unsyncedChanges', 'synced']]) {
    const provider = new EventEmitter()
    provider.synced = false; provider.hasUnsyncedChanges = true
    let resolved = false
    const waiting = waitForState(provider, () => provider.synced && !provider.hasUnsyncedChanges,
      ['synced', 'unsyncedChanges'], 1000).then(() => { resolved = true })
    for (const [index, event] of order.entries()) {
      if (event === 'synced') provider.synced = true
      else provider.hasUnsyncedChanges = false
      provider.emit(event)
      await Promise.resolve()
      assert.equal(resolved, index === 1)
    }
    await waiting
    assert.deepEqual(provider.eventNames(), [])
  }
})

test('unacknowledged writes time out and remove listeners', async () => {
  const provider = new EventEmitter()
  await assert.rejects(waitForState(provider, () => false, 'unsyncedChanges', 20), /timed out/)
  assert.deepEqual(provider.eventNames(), [])
})

test('caller cancellation and lost authentication reject without leaving listeners', async () => {
  for (const reason of ['cancel', 'auth', 'disconnect']) {
    const provider = new EventEmitter(), controller = new AbortController()
    const waiting = waitForState(provider, () => false, 'unsyncedChanges', 1000, controller.signal)
    if (reason === 'cancel') controller.abort(new Error('cancelled'))
    if (reason === 'auth') provider.emit('authenticationFailed', { reason: 'denied' })
    if (reason === 'disconnect') provider.emit('disconnect')
    await assert.rejects(waiting, /cancelled|denied|disconnected/)
    assert.deepEqual(provider.eventNames(), [])
  }
})
