// 立轴装裱布局引擎：由画心尺寸 + 墙尺寸，算出天头、地头、隔水、惊燕、边各段尺寸
import { LAYOUT_RULES, ORIENTATION, FLOORS, WALL_HEADROOM, WALL_SIDE_CLEARANCE } from './constants.js'

const round1 = (n) => Math.round(n * 10) / 10
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

export function getOrientation(coreW, coreH) {
  const r = coreH / coreW
  if (r < ORIENTATION.LANDSCAPE.ratioLimit) return 'landscape'
  if (r > ORIENTATION.PORTRAIT.ratioLimit) return 'portrait'
  return 'square'
}

// 未受墙尺寸约束时的基准设计
function baseline(coreW, coreH, orientation, includeRibbon) {
  const rule = LAYOUT_RULES[orientation]

  // 单边宽（小幅画心也不低于边的硬底线）、隔水高、惊燕宽
  const edge = round1(Math.max(FLOORS.edge.abs, coreW * rule.edgeFactor))
  const gap = round1(clamp(coreW * rule.gapFactor, rule.gapMin, rule.gapMax))
  const ribbonWidth = includeRibbon
    ? round1(clamp(coreW * rule.ribbonFactor, rule.ribbonMin, rule.ribbonMax))
    : 0

  // 天地总高按画心高放大，再按天:地比例拆分（天头恒大于地头）
  const skyEarth = coreH * rule.skyEarthFactor
  let sky = skyEarth * rule.skyRatio
  let earth = skyEarth * (1 - rule.skyRatio)
  sky = round1(sky)
  earth = round1(earth)

  // 成品宽 = 画心 + 左右竖隔水 + 左右边
  const width = round1(coreW + 2 * gap + 2 * edge)
  // 成品长 = 天头 + 上隔水 + 画心 + 下隔水 + 地头
  const length = round1(sky + gap + coreH + gap + earth)

  return {
    edge, gap, ribbonWidth,
    sky, earth,
    width, length,
    skyEarthRatio: round1(sky / earth),
  }
}

// 长度方向压缩：按 地头 → 天头 → 隔水 的讲究依次压缩
function compressLength(base, coreH, maxLength, log) {
  let { sky, earth, gap } = base
  const need = () => round1(sky + gap + coreH + gap + earth)

  if (need() <= maxLength) return { sky, earth, gap, lengthExceeded: false }

  const shrink = (current, floor, deficit) => {
    const next = Math.max(floor, round1(current - deficit))
    return { value: next, cut: round1(current - next) }
  }

  // 1) 压地头（第一缓冲）
  let deficit = need() - maxLength
  const earthFloor = Math.max(FLOORS.earth.abs, round1(base.earth * FLOORS.earth.ratio))
  {
    const r = shrink(earth, earthFloor, deficit)
    if (r.cut > 0) log.push({ part: '地头', from: earth, to: r.value, reason: '墙高受限，地头先压' })
    earth = r.value
    deficit = need() - maxLength
  }

  // 2) 压天头，底线是不小于当前地头（天≥地）与自身硬底线
  if (deficit > 0) {
    const skyFloor = Math.max(
      FLOORS.sky.abs,
      round1(base.sky * FLOORS.sky.ratio),
      earth,
    )
    const r = shrink(sky, skyFloor, deficit)
    if (r.cut > 0) log.push({ part: '天头', from: sky, to: r.value, reason: '地头压到底仍超长，再压天头（保持天≥地）' })
    sky = r.value
    deficit = need() - maxLength
  }

  // 3) 压上下隔水（两片一起，故缺口由两片分摊）
  if (deficit > 0) {
    const gapFloor = Math.max(FLOORS.gap.abs, round1(base.gap * FLOORS.gap.ratio))
    const target = Math.max(gapFloor, round1(gap - deficit / 2))
    if (target < gap) log.push({ part: '隔水', from: gap, to: target, reason: '天地压到底仍超长，再压上下隔水' })
    gap = target
    deficit = need() - maxLength
  }

  return {
    sky, earth, gap,
    lengthExceeded: deficit > 0,
    residual: round1(Math.max(0, deficit)),
  }
}

// 宽度方向压缩：只动边宽（画心、隔水宽度不可压）
function compressWidth(base, maxWidth, log) {
  let edge = base.edge
  const widthNow = () => round1(base._coreW + 2 * base.gap + 2 * edge)
  if (widthNow() <= maxWidth) return { edge, widthExceeded: false }

  const edgeFloor = Math.max(FLOORS.edge.abs, round1(base.edge * FLOORS.edge.ratio))
  const target = round1((maxWidth - base._coreW - 2 * base.gap) / 2)
  const next = Math.max(edgeFloor, target)
  if (next < edge) log.push({ part: '边', from: edge, to: next, reason: '墙宽受限，最后压左右边宽' })
  edge = next
  return {
    edge,
    widthExceeded: widthNow() > maxWidth,
    widthResidual: round1(Math.max(0, widthNow() - maxWidth)),
  }
}

/**
 * 主入口
 * @param {{coreW:number, coreH:number, wallHeight:number, wallWidth:number, includeRibbon:boolean}} input
 */
export function designScroll(input) {
  const coreW = round1(Number(input.coreW))
  const coreH = round1(Number(input.coreH))
  const wallHeight = Number(input.wallHeight) || 0
  const wallWidth = Number(input.wallWidth) || 0
  const includeRibbon = input.includeRibbon !== false

  const warnings = []
  const adjustments = []
  const orientation = getOrientation(coreW, coreH)
  const rule = LAYOUT_RULES[orientation]

  const base = baseline(coreW, coreH, orientation, includeRibbon)
  base._coreW = coreW

  // 墙可用空间（留挂绳/杆头/两侧呼吸）
  const maxLength = wallHeight > 0 ? round1(wallHeight - WALL_HEADROOM) : Infinity
  const maxWidth = wallWidth > 0 ? round1(wallWidth - 2 * WALL_SIDE_CLEARANCE) : Infinity

  // 长度依次压缩
  const lenResult = compressLength(base, coreH, maxLength, adjustments)
  let { sky, earth, gap } = lenResult
  if (lenResult.lengthExceeded) {
    warnings.push(`各段压到硬底线后仍超长约 ${lenResult.residual} cm，建议换更大墙面或缩小画心装裱。`)
  }

  // 宽度压缩（只压边）
  const widthBase = { ...base, gap, _coreW: coreW }
  const widResult = compressWidth(widthBase, maxWidth, adjustments)
  const edge = widResult.edge
  if (widResult.widthExceeded) {
    warnings.push(`边宽压到硬底线后成品仍超墙宽约 ${widResult.widthResidual} cm，建议换宽门幅思路或减窄装裱。`)
  }

  const width = round1(coreW + 2 * gap + 2 * edge)
  const length = round1(sky + gap + coreH + gap + earth)
  const ribbonWidth = base.ribbonWidth

  // 惊燕定位：内缘对齐画心两侧外缘，条长同天头，贴在天头之上
  const ribbons = includeRibbon && ribbonWidth > 0
    ? [
        { x: round1(edge + gap - ribbonWidth), width: ribbonWidth, height: sky },
        { x: round1(edge + gap + coreW), width: ribbonWidth, height: sky },
      ]
    : []

  return {
    input: { coreW, coreH, wallHeight, wallWidth, includeRibbon },
    orientation,
    orientationLabel: rule.label,
    parts: {
      sky, earth, gap, edge,
      ribbonWidth,
      coreW, coreH,
    },
    ribbons,
    finished: { width, length },
    limits: { maxLength, maxWidth },
    baseline: {
      sky: base.sky, earth: base.earth, gap: base.gap, edge: base.edge,
      length: base.length, width: base.width,
    },
    adjustments,
    warnings,
    invariants: {
      skyGreaterThanEarth: sky > earth,
      skyEarthRatio: round1(sky / earth),
      grainUpright: true, // 绫纹方向在排料阶段强制保证
    },
  }
}
