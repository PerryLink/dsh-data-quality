/**
 * Browser face registration: one locale namespace and four keyed tool views,
 * with no host-side I/O. The component itself is exercised by the build gate
 * and the real Web UI; this test pins the registration contract.
 * @module dsh-data-quality/test/client
 */

import { describe, expect, it } from 'vitest'
import { apply, inject } from '../src/client/index.js'

describe('client face', () => {
  it('declares the slot/locale injects and registers four keyed tool views', () => {
    expect(inject).toEqual(['slots', 'locale'])
    const locales: Array<{ ns: string; dicts: Record<string, unknown> }> = []
    const slots: Array<{ name: string; key?: string; locale?: string }> = []
    const ctx = {
      effect(execute: () => unknown) { return execute() },
      locale: {
        register(ns: string, dicts: Record<string, unknown>) {
          locales.push({ ns, dicts })
          return () => {}
        },
      },
      slots: {
        inject(_name: string, execute: () => unknown) { return execute() },
        register(options: { name: string; key?: string; locale?: string }) {
          slots.push(options)
          return () => {}
        },
      },
    }
    apply(ctx as never)
    expect(locales).toHaveLength(1)
    expect(locales[0]?.ns).toBe('data-quality')
    expect(locales[0]?.dicts.zh).toBeDefined()
    expect(locales[0]?.dicts.en).toBeDefined()
    expect(slots.map(slot => slot.key).sort()).toEqual([
      'data_clean',
      'data_profile',
      'data_report',
      'data_verify',
    ])
    for (const slot of slots) {
      expect(slot.name).toBe('tool.call.toolview')
      expect(slot.locale).toBe('data-quality')
    }
  })
})
