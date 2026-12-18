// Version/document single-source check for dsh-data-quality.
// Fails when a README's "current version" disagrees with package.json, when the
// version stamped into persisted reports (src/version.ts) drifts, when the
// marketplace compatibility list omits the two host lines we actually test, or
// when the plugin manifest drops its format version.
// Warnings (not failures) cover a README without a version line, CHANGELOG and
// engines.node drift, and duplicate compatibility entries.
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
const version = pkg.version
const failures = []
const warnings = []

// All five README editions are published; every version line present must agree.
const READMES = ['README.md', 'README-en.md', 'README-es.md', 'README-pt.md', 'README-hi.md']
const CURRENT_VERSION = /(?:当前版本|Current version|Versión actual|Versão atual|वर्तमान संस्करण)[^\d`]{0,24}`?\s*v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)/iu

for (const file of READMES) {
  if (!fs.existsSync(path.join(root, file))) {
    warnings.push(`${file}: not found, skipped`)
    continue
  }
  const text = fs.readFileSync(path.join(root, file), 'utf8')
  const match = text.match(CURRENT_VERSION)
  if (match === null) {
    warnings.push(`${file}: no "current version" line found`)
  } else if (match[1] !== version) {
    failures.push(`${file}: says ${match[1]}, package.json says ${version}`)
  }
}

// The report generator's version is a second hand-maintained copy (release.mjs
// bumps both); compare it so a release cannot update only one side.
if (fs.existsSync(path.join(root, 'src', 'version.ts'))) {
  const source = fs.readFileSync(path.join(root, 'src', 'version.ts'), 'utf8')
  const stamped = source.match(/export const VERSION = '([^']+)'/u)
  if (stamped === null) {
    failures.push('src/version.ts declares no VERSION constant')
  } else if (stamped[1] !== version) {
    failures.push(`src/version.ts says ${stamped[1]}, package.json says ${version}`)
  }
}

if (pkg.dsh?.manifestVersion !== 1) {
  failures.push(`dsh.manifestVersion must be 1, got ${JSON.stringify(pkg.dsh?.manifestVersion)}`)
}

const dshVersions = pkg.dshWorkshop?.compatibility?.dshVersions
if (!Array.isArray(dshVersions)) {
  warnings.push('dshWorkshop.compatibility.dshVersions is missing')
} else {
  for (const required of ['0.2.2-rc.5', '0.3.0-rc.3', '0.3.0-rc.4']) {
    if (!dshVersions.includes(required)) failures.push(`dshVersions is missing ${required}`)
  }
  if (new Set(dshVersions).size !== dshVersions.length) {
    warnings.push('dshVersions contains duplicates')
  }
}

if (pkg.dsh?.client?.platform !== 'web' || pkg.exports?.['./client'] === undefined) {
  failures.push('dsh.client.platform must be "web" and exports["./client"] must exist for the Web tool cards')
}

const dshEngine = pkg.engines?.dsh
if (typeof dshEngine !== 'string' || dshEngine.trim() === '') {
  failures.push('engines.dsh is missing')
} else if (dshEngine.includes('||')) {
  failures.push(`engines.dsh must be a single range, got "${dshEngine}"`)
}

const nodeEngine = pkg.engines?.node
if (nodeEngine !== '^24.22.3 || >=26.13.1') {
  warnings.push(`engines.node is "${nodeEngine ?? '<missing>'}"; host requires "^24.22.3 || >=26.13.1"`)
}

if (fs.existsSync(path.join(root, 'CHANGELOG.md'))) {
  const changelog = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8')
  if (!changelog.includes(version) && !changelog.includes('[Unreleased]')) {
    warnings.push(`CHANGELOG.md has neither ${version} nor [Unreleased]`)
  }
}

for (const warning of warnings) console.warn(`warn  ${warning}`)
for (const failure of failures) console.error(`FAIL  ${failure}`)
if (failures.length > 0) {
  console.error(`\nversion sync: ${failures.length} failure(s), ${warnings.length} warning(s)`)
  process.exit(1)
}
console.log(`version sync: ok (${version}), ${warnings.length} warning(s)`)
