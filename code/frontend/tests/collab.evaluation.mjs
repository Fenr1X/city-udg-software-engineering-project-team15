import assert from 'node:assert/strict'
import os from 'node:os'
import { writeFile } from 'node:fs/promises'
import { account, harness, ok, output, report, until, version } from './collab-harness.mjs'

const result = {
  date: new Date().toISOString(), baseCommit: version(), workingTree: true,
  environment: { os: `${os.type()} ${os.release()}`, cpu: os.cpus()[0].model, logicalCpus: os.cpus().length,
    memoryGB: os.totalmem() / 1024 ** 3, node: process.version, transport: 'loopback WebSocket, one Node controller, Y.Map application callback; no browser DOM',
    authorization: 'real isolated Spring/H2 backend, revalidated for each incoming message' },
  protocol: { clients: [2, 6], rounds: 3, warmup: 10, operationsPerRound: 200, timeoutMs: 5000,
    clock: 'performance.now() in one process', percentile: 'nearest rank ceil(.95*n)',
    operation: 'unique Y.Map marker, rotating writer; latency until all other clients observe marker',
    limitations: 'sequential operations; tiny synthetic document; shared process/event loop and local network; not multi-device or DOM latency' },
  scenarios: [], errors: [],
}
const rows = ['clients,round,operation,latencyMs,status']
let collab
try {
  collab = await harness(1237)
  const owner = await account('latency')
  for (const count of [2, 6]) {
    const room = (await ok('/docs', owner.token, { title: `Latency ${count} clients`, docType: 'board' })).docId
    const clients = await Promise.all(Array.from({ length: count }, () => collab.connect(owner.token, room)))
    const maps = clients.map(client => client.doc.getMap('latency'))
    const scenario = { clients: count, rounds: [], samples: 0, timeouts: 0, converged: true }
    result.scenarios.push(scenario)
    for (let round = 1; round <= 3; round++) {
      const latencies = []
      for (let index = -10; index < 200; index++) {
        const writer = ((index + 10) % count), key = `${round}:${index}`
        const start = performance.now()
        let timer
        const observers = []
        let status = 'PASS', elapsed
        try {
          await new Promise((resolve, reject) => {
            const seen = new Set([writer])
            maps.forEach((map, client) => {
              if (client === writer) return
              const listener = () => {
                if (map.get(key) === key) seen.add(client)
                if (seen.size === count) resolve()
              }
              map.observe(listener); observers.push([map, listener])
            })
            timer = setTimeout(() => reject(new Error('timeout')), 5000)
            maps[writer].set(key, key)
          })
          elapsed = performance.now() - start
        } catch {
          status = 'TIMEOUT'; elapsed = performance.now() - start; scenario.timeouts++
        } finally {
          clearTimeout(timer); observers.forEach(([map, listener]) => map.unobserve(listener))
        }
        if (index >= 0) {
          rows.push(`${count},${round},${index},${elapsed.toFixed(3)},${status}`)
          if (status === 'PASS') latencies.push(elapsed)
        }
      }
      latencies.sort((a, b) => a - b)
      const metric = { round, valid: latencies.length, medianMs: latencies[Math.ceil(latencies.length / 2) - 1],
        p95Ms: latencies[Math.ceil(0.95 * latencies.length) - 1], maxMs: latencies.at(-1) }
      scenario.rounds.push(metric); scenario.samples += latencies.length
      console.log(JSON.stringify({ clients: count, ...metric }))
    }
    await until(() => maps.every(map => map.size === 630), 'all markers converge')
    const canonical = map => JSON.stringify([...map.entries()].sort(([a], [b]) => a.localeCompare(b)))
    scenario.converged = maps.every(map => canonical(map) === canonical(maps[0]))
    assert.ok(scenario.converged)
    scenario.pass = scenario.timeouts === 0 && scenario.rounds.every(round => round.valid === 200 && round.p95Ms < 500)
    // Stop completed scenario sockets so six-client measurement has six active clients.
    clients.forEach(({ provider }) => provider.disconnect())
  }
} catch (error) { result.errors.push(error.message); console.error(error.message) }
finally {
  await collab?.close()
  await report('latency.json', result)
  await writeFile(new URL('latency.csv', output), `${rows.join('\n')}\n`)
  if (result.errors.length || result.scenarios.some(s => !s.pass)) process.exitCode = 1
}
