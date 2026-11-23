const assert = require('node:assert')
const Y = require('yjs')
const { appendPlainText, fragmentToText } = require('./virtual-peer.cjs')

const doc = new Y.Doc()
appendPlainText(doc, '第一行\n\n第二行')
assert.strictEqual(fragmentToText(doc), '第一行\n第二行')
console.log('virtual-peer text helpers OK')
