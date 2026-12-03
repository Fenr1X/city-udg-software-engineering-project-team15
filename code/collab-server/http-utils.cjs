// Bound request memory while draining rejected bodies so callers receive JSON errors.
function readJson(req, maxBytes = 65536) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0, rejected = false
    req.on('data', chunk => {
      size += chunk.length
      if (size > maxBytes) {
        if (!rejected) reject(Object.assign(new Error('request body too large'), { status: 413 }))
        rejected = true; chunks.length = 0
      } else if (!rejected) chunks.push(chunk)
    })
    req.on('error', reject)
    req.on('end', () => {
      if (rejected) return
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')) }
      catch { reject(Object.assign(new Error('invalid JSON'), { status: 400 })) }
    })
  })
}

module.exports = { readJson }
