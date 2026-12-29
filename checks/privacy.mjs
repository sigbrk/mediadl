import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import ts from 'typescript'

// Parse calls so local methods (for example, history.import()) are
// distinguished from actual dynamic module loading.
function dynamicCode(source) {
  const file = ts.createSourceFile(
    'bundle.js',
    source,
    ts.ScriptTarget.Latest,
    false,
    ts.ScriptKind.JS
  )
  function visit(node) {
    if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
      const callee = node.expression
      if (callee.kind === ts.SyntaxKind.ImportKeyword) return 'import'
      if (ts.isIdentifier(callee) && ['eval', 'Function'].includes(callee.text))
        return callee.text
    }
    return ts.forEachChild(node, visit)
  }
  return visit(file)
}

test('local history import is distinct from executable code loading', () => {
  assert.equal(
    dynamicCode('class History {async import(rows) {}}; history.import(rows)'),
    undefined
  )
  assert.equal(dynamicCode('import(url)'), 'import')
  assert.equal(dynamicCode('eval(payload)'), 'eval')
  assert.equal(dynamicCode('new Function(source)'), 'Function')
})

const dir = process.argv[2] || 'build/firefox'
const read = file => readFileSync(join(dir, file), 'utf8')
const manifest = JSON.parse(read('manifest.json'))
test('only the required permissions and exact HTTPS page matches', () => {
  assert.deepEqual([...manifest.permissions].sort(), [
    'downloads',
    'notifications',
    'storage',
  ])
  assert.equal(manifest.optional_permissions, undefined)
  assert.deepEqual(
    manifest.browser_specific_settings.gecko.data_collection_permissions,
    { required: ['none'] }
  )
  assert.equal(manifest.externally_connectable, undefined)
  for (const name of ['sw.js', 'main.js', 'inject.js', 'pages.js'])
    assert.ok(read(name).length > 0)
  assert.equal(manifest.web_accessible_resources, undefined)
  const allowed = [
    'https://x.com/*',
    'https://twitter.com/*',
    'https://mobile.twitter.com/*',
    'https://tweetdeck.twitter.com/*',
  ]
  for (const script of manifest.content_scripts)
    assert.deepEqual([...script.matches].sort(), [...allowed].sort())
  assert.deepEqual([...manifest.host_permissions].sort(), [...allowed].sort())
  assert.equal(
    manifest.browser_specific_settings.gecko.id,
    'mediadl@sigbrk.github.io'
  )
  assert.equal(manifest.browser_specific_settings.gecko.update_url, undefined)
  assert.match(
    manifest.content_security_policy.extension_pages,
    /connect-src 'none';/
  )
})
for (const file of readdirSync(dir, { recursive: true }).filter(name =>
  /\.(?:js|html|css|json)$/.test(name)
)) {
  test(
    file + ' has no reporting, external assets or privileged integrations',
    () => {
      const source = read(file)
      if (file.endsWith('.js')) assert.equal(dynamicCode(source), undefined)
      const match = source.match(
        /data-harvest-ref|\.downloads\.search\(|sentry\.io|@sentry\/|mediaharvest\.app|cognito-identity|amazonaws\.com|googletagmanager|fonts\.googleapis|fonts\.gstatic|placehold\.co|utm_(source|medium|content)|usecase\.downloadTweetMedia|setUninstallURL\s*\(|\.cookies\.get|\.management\.(getAll|setEnabled)\(|\.storage\.sync\b|navigator\.sendBeacon/i
      )
      assert.equal(match?.[0], undefined)
    }
  )
}
