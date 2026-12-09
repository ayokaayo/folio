// Exercise the compiled semantic utilities and their resolved colours, including alpha variants.
// Reverting a semantic utility to a fixed paper colour or pairing white with mint fails this check.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import postcss from 'postcss'
import tailwind from 'tailwindcss'
import config from '../../tailwind.config.js'

const classes = 'bg-bg-primary bg-bg-surface bg-bg-grid bg-background bg-background-light bg-brand-card bg-brand-cardHover text-text-primary text-text-secondary text-text-tertiary text-text text-text-light text-text-muted bg-accent text-on-accent bg-bg-surface/95'
const css = await postcss([tailwind({ ...config, content: [{ raw: classes }] })]).process(readFileSync('app/globals.css', 'utf8'), { from: 'app/globals.css' })
const vars = {}
css.root.walkRules(':root', rule => {
  if (rule.parent.type === 'root') rule.walkDecls(d => { vars[d.prop] = d.value })
})
css.root.walkRules(rule => {
  if (rule.parent.type === 'root' && rule.selector.split(',').map(s => s.trim()).includes(':root[data-theme="dark"]')) rule.walkDecls(d => { vars[d.prop] = d.value })
})
function resolve(value, scope = vars) {
  return value.replace(/var\((--[\w-]+)(?:,\s*([^)]*))?\)/g, (_, key, fallback) => resolve(scope[key] ?? fallback ?? '', scope))
}
function rgb(value) {
  const resolved = resolve(value)
  if (resolved.startsWith('#')) return resolved.slice(1).match(/../g).map(x => parseInt(x, 16))
  return resolved.match(/[\d.]+/g)?.slice(0, 3).map(Number) ?? []
}
function luminance(c) {
  return c.map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0)
}
function contrast(a, b) { const x = luminance(a), y = luminance(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05) }
function utility(name, property) {
  let value
  css.root.walkRules('.' + name, rule => {
    const local = { ...vars }
    rule.walkDecls(d => { if (d.prop.startsWith('--')) local[d.prop] = d.value })
    rule.walkDecls(property, d => { value = resolve(d.value, local) })
  })
  assert.ok(value, `utility ${name} is emitted`)
  return rgb(value)
}
const surfaces = ['bg-bg-primary', 'bg-bg-surface', 'bg-bg-grid', 'bg-background', 'bg-background-light', 'bg-brand-card', 'bg-brand-cardHover'].map(name => {
  const color = utility(name, 'background-color')
  assert.ok(luminance(color) < .06, `${name} is a dark surface: ${color}`)
  assert.ok(color[1] > color[0] && color[2] > color[0], `${name} retains teal`)
  return color
})
for (const name of ['text-text-primary', 'text-text-secondary', 'text-text-tertiary', 'text-text', 'text-text-light', 'text-text-muted']) {
  for (const surface of surfaces) assert.ok(contrast(utility(name, 'color'), surface) >= 4.5, `${name} readable on ${surface}`)
}
for (const bg of ['--accent', '--accent-hover']) assert.ok(contrast(utility('text-on-accent', 'color'), rgb(vars[bg])) >= 4.5, `button contrast ${bg}`)
for (const text of ['--accent', '--quiet-text', '--tag-text', '--danger']) assert.ok(contrast(rgb(vars[text]), surfaces[1]) >= 4.5, `surface text ${text}`)
assert.equal(vars['color-scheme'], 'dark', 'native controls use dark appearance')
console.log('PASS: compiled dark surfaces, teal hue, semantic text and button contrast')
