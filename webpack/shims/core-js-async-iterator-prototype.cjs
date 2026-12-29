// Derive the native AsyncIterator prototype without compiling strings.
const iterator = (async function* () {})()
const parent = Object.getPrototypeOf
module.exports = parent(parent(parent(iterator)))
