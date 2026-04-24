// Phase 3 — formatter contract (CLAUDE.md §7).
// We don't assert exact glyphs (Node's ICU data can differ between hosts).
// Instead we check the shape: currency symbol present, percent sign present,
// compact notation applied, signDisplay shows + on positives.

import { describe, expect, test } from 'vitest'
import { compact, pct, pctSigned, usd, usdSigned } from '@/lib/format'

describe('usd', () => {
  test('renders positive values with $ and two decimals', () => {
    const s = usd.format(1234.5)
    expect(s).toMatch(/\$/)
    expect(s).toMatch(/1,234\.50/)
  })

  test('renders negatives with a leading minus', () => {
    const s = usd.format(-42)
    expect(s).toMatch(/-/)
  })
})

describe('usdSigned', () => {
  test('shows + on positives', () => {
    expect(usdSigned.format(10)).toMatch(/\+/)
  })

  test('no sign on zero', () => {
    expect(usdSigned.format(0)).not.toMatch(/[+-]/)
  })
})

describe('pct', () => {
  test('scales the number into a percent with two decimals', () => {
    const s = pct.format(0.1234)
    expect(s).toMatch(/12\.34%/)
  })
})

describe('pctSigned', () => {
  test('shows + on positive percent changes', () => {
    expect(pctSigned.format(0.01)).toMatch(/\+/)
  })

  test('shows - on negative percent changes', () => {
    expect(pctSigned.format(-0.01)).toMatch(/-/)
  })
})

describe('compact', () => {
  test('formats billions with a B suffix', () => {
    const s = compact.format(2_340_000_000)
    expect(s).toMatch(/B/)
  })

  test('formats millions with an M suffix', () => {
    const s = compact.format(4_500_000)
    expect(s).toMatch(/M/)
  })
})
