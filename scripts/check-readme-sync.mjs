#!/usr/bin/env node
// Five-language README sync gate (v2.1): every README must carry the same
// number of `## ` sections, the install command, the language switcher, and
// every configuration-table key.
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const FILES = ['README.md', 'README-en.md', 'README-es.md', 'README-pt.md', 'README-hi.md']
const SOURCE = 'README-en.md'
const INSTALL_COMMAND = 'dsh plugin --profile web add dsh-data-quality'
const SWITCHER = '[简体中文](README.md) · [English](README-en.md)'
const HEADER_CELLS = new Set(['Key', 'Flag', 'Option', 'Name', 'Setting', 'Field', '键', '配置键', '配置项', '参数', '选项', '字段', 'Clave', 'Chave', 'कुंजी'])

const failures = []
const read = (file) => {
  const filePath = path.join(root, file)
  if (!existsSync(filePath)) {
    failures.push(`${file} is missing`)
    return ''
  }
  return readFileSync(filePath, 'utf8')
}

const sectionCount = (text) => (text.match(/^## /gmu) ?? []).length

const configKeysOf = (text) => {
  const lines = text.split(/\r?\n/u)
  const start = lines.findIndex((line) => /^##\s+(?:Configuration|配置)\s*$/u.test(line))
  if (start === -1) return []
  const end = lines.findIndex((line, index) => index > start && /^##\s+/u.test(line))
  const section = lines.slice(start, end === -1 ? undefined : end)
  const keys = []
  for (let i = 0; i < section.length; i++) {
    const line = section[i]
    if (!line.startsWith('|')) continue
    const nextLine = section[i + 1] ?? ''
    if (/^\|\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/u.test(nextLine)) continue
    const cells = line.split('|').map((cell) => cell.trim())
    const key = cells[1]
    if (key === undefined || key === '' || HEADER_CELLS.has(key) || /^[\s:-]+$/u.test(key)) continue
    const tokens = [...key.matchAll(/`([^`]+)`/gu)].map((match) => match[1])
    if (tokens.length > 0) keys.push(...tokens)
    else keys.push(key)
  }
  return [...new Set(keys)]
}

const contents = FILES.map(read)
const sourceText = read(SOURCE)
if (sourceText === '') process.exit(1)
const expectedSections = sectionCount(sourceText)
const expectedKeys = configKeysOf(sourceText)

for (const [index, file] of FILES.entries()) {
  const text = contents[index]
  if (text === undefined || text === '') continue
  if (sectionCount(text) !== expectedSections) {
    failures.push(`${file}: ${sectionCount(text)} '## ' sections, expected ${expectedSections}`)
  }
  if (!text.includes(INSTALL_COMMAND)) {
    failures.push(`${file}: missing the install command`)
  }
  if (!text.includes(SWITCHER)) {
    failures.push(`${file}: missing or altered language switcher`)
  }
  for (const key of expectedKeys) {
    if (!text.includes(`\`${key}\``)) failures.push(`${file}: missing the config key \`${key}\``)
  }
}

if (failures.length > 0) {
  console.error('readme-sync failed:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}
console.log(`readme-sync: all ${FILES.length} READMEs share ${expectedSections} sections, the install command, the switcher, and ${expectedKeys.length} config keys`)
