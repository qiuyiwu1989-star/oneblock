// Offline survey of the exposed perimeter on generated 16 x 16 modules.
// No models, inventories, orders or machine state are changed by a scan.
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const assert = require('node:assert/strict')
global.window = global
require('../web/library.js')
require('../web/model.js')

const size = 16
const edge = size - 1
const args = process.argv.slice(2)
let radius = 5
let write = false
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--write') write = true
  else if (args[i] === '--radius') {
    const n = Number(args[++i])
    if (!Number.isSafeInteger(n) || n < 1) throw Error('--radius 需要正整数')
    radius = n
  } else if (args[i] === '--help') {
    console.log('node scripts/seams.cjs [--radius 5] [--write]\n默认输出 JSON，--write 更新 data/seams.json。')
    process.exit(0)
  } else throw Error('未知参数 ' + args[i])
}

function summary (axis) {
  return {
    offset_axis: axis, pairs: 0, pairs_with_flat_1x2: 0,
    flat_1x2_by_offset: {}, flat_2x2_by_start: {},
    step_1_to_2_by_start: {}, step_2_to_1_by_start: {},
    recommended: {flat: 0, stepped: 0, unresolved: 0},
    unresolved_examples: []
  }
}

function borders (x, z) {
  const parts = B.generate(x, z)
  const {last} = B.check(parts)
  assert.equal(last.length, size * size, '世界地块大小已变更，请更新边界算法')
  function height (i) {
    const top = last[i]
    if (top && [1, 2].includes(top.top) &&
        ['Plate', 'Brick'].includes(B.types[top.part.id].family)) return top.top
    return null
  }
  const line = fn => Array.from({length: size}, (_, i) => height(fn(i)))
  return {
    module: x + '_' + z,
    xmin: line(i => size * i), xmax: line(i => size * i + edge),
    zmin: line(i => i), zmax: line(i => size * edge + i)
  }
}

function count (obj, key) { obj[key] = (obj[key] || 0) + 1 }

function compare (result, first, second, dir) {
  const a = first[dir + 'max'], b = second[dir + 'min']
  let single = false, flat = false, step = false
  result.pairs++
  for (let i = 0; i < size; i++) {
    if (a[i] == null || b[i] == null) continue
    if (a[i] === b[i]) {
      single = true
      count(result.flat_1x2_by_offset, i)
    }
    // Each two-cell strip must be level within its own module.
    if (i === edge || a[i + 1] !== a[i] || b[i + 1] !== b[i]) continue
    if (a[i] === b[i]) {
      count(result.flat_2x2_by_start, i)
      flat = true
    } else {
      count(a[i] === 1 ? result.step_1_to_2_by_start : result.step_2_to_1_by_start, i)
      step = true
    }
  }
  if (single) result.pairs_with_flat_1x2++
  // One choice per boundary, preferring an existing unshimmed 2 x 2.
  if (flat) result.recommended.flat++
  else if (step) result.recommended.stepped++
  else {
    result.recommended.unresolved++
    if (result.unresolved_examples.length < 5) result.unresolved_examples.push([first.module, second.module])
  }
}

const plusX = summary('z'), plusZ = summary('x')
let previous
for (let z = -radius; z <= radius; z++) {
  const row = []
  for (let x = -radius; x <= radius; x++) {
    const tile = borders(x, z)
    if (row.length) compare(plusX, row[row.length - 1], tile, 'x')
    if (previous) compare(plusZ, previous[row.length], tile, 'z')
    row.push(tile)
  }
  previous = row
}
const side = radius * 2 + 1
for (const dir of [plusX, plusZ]) {
  assert.equal(dir.pairs, side * (side - 1))
  assert.equal(Object.values(dir.recommended).reduce((a, b) => a + b, 0), dir.pairs)
}
const flat = plusX.recommended.flat + plusZ.recommended.flat
const stepped = plusX.recommended.stepped + plusZ.recommended.stepped
const modelPath = path.join(__dirname, '../web/model.js')
const result = {
  format: 'brick-seams/v1',
  model_sha256: createHash('sha256').update(fs.readFileSync(modelPath)).digest('hex'),
  grid: {min_xz: -radius, max_xz: radius, modules: side * side, adjacent_pairs: plusX.pairs + plusZ.pairs},
  scope: '仅生成器原始地块。按单条边独立筛选，不验证多边同时占用、实际装配、受力、可供货性或认证。',
  rule: '只计最高面有凸点且高度为 1 或 2 板的边格。连续两列在各自一侧需等高。起点 i 覆盖 i 和 i+1，索引从 0 开始。',
  plus_x: plusX, plus_z: plusZ,
  estimate: {
    assumption: '每条有候选位的边只接一次，优先用一块 3022，错层时先用一块 3023b 垫平。仅估算新增量。',
    existing_parts: {'3022': flat + stepped, '3023b': stepped},
    potential_single_part_replacements: stepped,
    unresolved: plusX.recommended.unresolved + plusZ.recommended.unresolved
  }
}
const json = JSON.stringify(result, null, 2) + '\n'
if (write) fs.writeFileSync(path.join(__dirname, '../data/seams.json'), json)
else process.stdout.write(json)
