// lodash.mergewith still contains an eval-based fallback for pre-globalThis hosts.
// Use the native global in every supported target, including extension workers.
module.exports = function nativeGlobal(source) {
  return source.replace(/Function\(['"]return this['"]\)\(\)/g, 'globalThis')
}
