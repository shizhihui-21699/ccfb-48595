// 校验脚本：node scripts/verify.mjs
// 对全部示例画心 × 全部门幅，验证装裱布局与排料的硬规矩
import { designScroll } from '../src/lib/layout.js'
import { planCutting } from '../src/lib/cutting.js'
import { SAMPLES } from '../src/lib/samples.js'
import { BOLT_WIDTHS, CENTER_JOINT_ZONE, FLOORS } from '../src/lib/constants.js'

let failures = 0
const check = (cond, msg) => {
  if (!cond) {
    failures++
    console.error(`  ✗ ${msg}`)
  }
}

for (const s of SAMPLES) {
  console.log(`\n【${s.id} ${s.name}】画心 ${s.coreW}×${s.coreH}，墙 ${s.wallHeight}×${s.wallWidth}`)
  const d = designScroll(s)
  const p = d.parts

  // —— 布局不变量 ——
  check(p.sky > p.earth, `天头(${p.sky}) 必须大于地头(${p.earth})`)
  check(d.finished.length === Math.round((p.sky + p.gap + p.coreH + p.gap + p.earth) * 10) / 10,
    '成品总长 = 天头+上隔水+画心+下隔水+地头')
  check(d.finished.width === Math.round((p.coreW + 2 * p.gap + 2 * p.edge) * 10) / 10,
    '成品宽 = 画心+2隔水+2边')

  // 墙高受限：成品长不得超过墙可用长，除非已给出不可行告警
  const hardLength = s.wallHeight - 30
  const feasibleLength = d.finished.length <= hardLength + 0.01
  check(feasibleLength || d.warnings.length > 0,
    `成品长 ${d.finished.length} 超墙可用 ${hardLength} 时必须有告警`)

  // 压缩顺序：有调整记录时，地头必须先于天头先于隔水
  const order = d.adjustments.map((a) => a.part)
  const idx = (name) => order.indexOf(name)
  if (idx('天头') >= 0) check(idx('地头') < idx('天头'), '地头先于天头压缩')
  if (idx('隔水') >= 0) {
    check(idx('天头') < 0 || idx('天头') < idx('隔水'), '天头先于隔水压缩')
    check(idx('地头') < idx('隔水'), '地头先于隔水压缩')
  }
  // 压缩不得破硬底线
  check(p.earth >= Math.max(FLOORS.earth.abs, Math.round(d.baseline.earth * FLOORS.earth.ratio * 10) / 10) - 0.01,
    `地头 ${p.earth} 不得低于硬底线`)
  check(p.gap >= FLOORS.gap.abs - 0.01, `隔水 ${p.gap} 不得低于硬底线 ${FLOORS.gap.abs}`)
  check(p.edge >= FLOORS.edge.abs - 0.01, `边 ${p.edge} 不得低于硬底线 ${FLOORS.edge.abs}`)

  // 惊燕
  if (s.includeRibbon) {
    check(d.ribbons.length === 2, '惊燕应为左右两条')
    const [l, r] = d.ribbons
    check(Math.abs(l.x - (p.edge + p.gap - p.ribbonWidth)) < 0.01, '左惊燕内缘对齐画心侧缘')
    check(Math.abs(r.x - (p.edge + p.gap + p.coreW)) < 0.01, '右惊燕内缘对齐画心侧缘')
    check(l.height === p.sky && r.height === p.sky, '惊燕条长同天头')
  } else {
    check(d.ribbons.length === 0, '去惊燕时不应生成饰带')
  }

  console.log(`  取向=${d.orientationLabel} 天=${p.sky} 地=${p.earth}(比 ${d.invariants.skyEarthRatio}) ` +
    `隔水=${p.gap} 边=${p.edge} 成品=${d.finished.width}×${d.finished.length}` +
    `${d.adjustments.length ? ' 压缩: ' + d.adjustments.map((a) => `${a.part}${a.from}→${a.to}`).join('，') : ''}`)
  for (const w of d.warnings) console.log(`  ⚠ 布局告警：${w}`)

  // —— 排料不变量（三种门幅各跑一遍）——
  for (const bw of BOLT_WIDTHS) {
    const plan = planCutting(d, bw.value)
    check(plan.pieces.every((c) => c.grain === 'up'), `${bw.value}门幅：所有裁片顺纹不倒裁`)
    check(plan.pieces.every((c) => c.cutW <= bw.value), `${bw.value}门幅：裁片宽不得超门幅（超宽必须先拆分）`)
    // 接缝禁区
    for (const seam of plan.seams) {
      check(Math.abs(seam.x - d.finished.width / 2) > CENTER_JOINT_ZONE,
        `${bw.value}门幅 ${seam.piece}：接缝 x=${seam.x} 落入中线 ±${CENTER_JOINT_ZONE} 禁区`)
    }
    // 装箱不重叠且不超门幅
    for (const row of plan.rows) {
      const used = row.pieces.reduce((sum, c) => sum + c.cutW, 0) + 0.5 * (row.pieces.length - 1)
      check(used <= bw.value + 0.01, `${bw.value}门幅：行内排料不超门幅`)
    }
    const seamCount = plan.seams.length
    console.log(`  门幅 ${bw.value}cm：用料长 ${plan.boltLength}cm，${plan.rows.length} 行，` +
      `${plan.pieces.length} 片，接缝 ${seamCount} 条，利用率 ${plan.utilization}%` +
      `${plan.warnings.length ? '，告警 ' + plan.warnings.map((w) => w.text).join('；') : ''}`)
  }
}

console.log(`\n${failures === 0 ? '✅ 全部硬规矩校验通过' : `❌ ${failures} 项校验失败`}`)
process.exit(failures === 0 ? 0 : 1)
