// 绫子排料引擎：在定长门幅的绫料上排裁片
// 硬规矩：① 花纹有方向，所有裁片顺绫纹正向排，绝不旋转倒裁
//         ② 料幅不够宽时只允许顺纹竖拼，接缝避开正面中线禁区，优先藏在惊燕/边内
import { CENTER_JOINT_ZONE, DEFAULT_SEAM_ALLOWANCE, PACK_GAP } from './constants.js'

const round1 = (n) => Math.round(n * 10) / 10

// 生成全部净片（未加缝份），x 为该部件在成品宽度方向上的左缘
function netPieces(design) {
  const { parts, finished, ribbons, input } = design
  const W = finished.width
  const pieces = []

  // 通宽三片：天头、地头、上下横隔水（横隔水共两片同尺寸）
  pieces.push({ id: 'sky', name: '天头', netW: W, netH: parts.sky, x: 0, fullWidth: true, zone: 'sky' })
  pieces.push({ id: 'earth', name: '地头', netW: W, netH: parts.earth, x: 0, fullWidth: true, zone: 'earth' })
  for (let i = 0; i < 2; i++) {
    pieces.push({ id: `hgap${i + 1}`, name: `横隔水${i === 0 ? '（上）' : '（下）'}`, netW: W, netH: parts.gap, x: 0, fullWidth: true, zone: 'hgap' })
  }

  // 竖隔水 ×2：画心左右，高同画心
  pieces.push({ id: 'vgapL', name: '竖隔水（左）', netW: parts.gap, netH: parts.coreH, x: parts.edge, fullWidth: false })
  pieces.push({ id: 'vgapR', name: '竖隔水（右）', netW: parts.gap, netH: parts.coreH, x: W - parts.edge - parts.gap, fullWidth: false })

  // 边 ×2：高 = 画心 + 上下隔水
  const sideH = parts.coreH + 2 * parts.gap
  pieces.push({ id: 'edgeL', name: '边（左）', netW: parts.edge, netH: sideH, x: 0, fullWidth: false })
  pieces.push({ id: 'edgeR', name: '边（右）', netW: parts.edge, netH: sideH, x: W - parts.edge, fullWidth: false })

  // 惊燕 ×2：条长同天头
  if (input.includeRibbon && ribbons.length === 2) {
    ribbons.forEach((r, i) => {
      pieces.push({
        id: `ribbon${i === 0 ? 'L' : 'R'}`,
        name: `惊燕（${i === 0 ? '左' : '右'}）`,
        netW: r.width, netH: r.height, x: r.x, fullWidth: false,
      })
    })
  }
  return pieces
}

// 判定成品坐标 x 处的接缝落在什么区域，返回说明与是否告警
function classifySeam(x, design) {
  const { parts, finished, ribbons, input } = design
  // 画心投影区边缘（竖隔水交界）——无惊燕时的优选缝位
  const coreL = parts.edge + parts.gap
  const coreR = coreL + parts.coreW
  const center = finished.width / 2

  // 中线禁区
  if (Math.abs(x - center) <= CENTER_JOINT_ZONE) {
    return { ok: false, level: 'error', text: `接缝落在正面中线禁区（距中线 ${round1(Math.abs(x - center))} cm）` }
  }
  // 对齐画心侧缘（竖隔水与画心交界，拼缝被折压掩盖）
  if (Math.abs(x - coreL) <= 0.15 || Math.abs(x - coreR) <= 0.15) {
    return { ok: true, level: 'ok', text: '接缝对齐画心侧缘（竖隔水交界）' }
  }
  // 天头优先藏惊燕下
  if (input.includeRibbon) {
    for (const r of ribbons) {
      if (x >= r.x - 0.05 && x <= r.x + r.width + 0.05) {
        return { ok: true, level: 'good', text: '接缝藏于惊燕带下' }
      }
    }
  }
  // 边内
  if (x <= parts.edge + 0.05 || x >= finished.width - parts.edge - 0.05) {
    return { ok: true, level: 'ok', text: '接缝落在边内' }
  }
  // 画心投影区（中线禁区之外）
  if (x >= coreL - 0.05 && x <= coreR + 0.05) {
    return { ok: true, level: 'warn', text: '接缝落在画心投影区（已避开中线，建议加窄绫条掩盖）' }
  }
  return { ok: true, level: 'ok', text: '接缝落在侧区' }
}

// 对一片通宽料做顺纹竖拼拆分；返回若干裁片条（净尺寸）+ 接缝说明
function splitPiece(piece, design, boltWidth, seamAllowance) {
  const usable = boltWidth - 2 * seamAllowance // 每条料在门幅内可用的净宽
  const w = piece.netW

  if (w + 2 * seamAllowance <= boltWidth) {
    return { strips: [{ ...piece, stripIndex: 0, stripOf: 1 }], seams: [] }
  }

  const warnings = []
  const half = w / 2
  // 首选缝位：画心侧缘（天头处恰为惊燕内缘，可藏缝）
  const preferred = design.parts.edge + design.parts.gap

  // 只允许奇数拼（3、5、7…）：偶数拼必有一条缝正对成品中线。
  // 奇数拼为对称布局，两侧条宽 a，中间 (n-2) 条等宽 b，中线落在中条内部。
  let n = 0
  let a = 0
  let b = 0
  for (const cand of [3, 5, 7]) {
    const aCandidate = round1(Math.min(usable, preferred, half - CENTER_JOINT_ZONE))
    const remaining = w - 2 * aCandidate
    const middleCount = cand - 2
    const bCandidate = round1(remaining / middleCount)
    if (aCandidate >= 4 && bCandidate >= 4 && bCandidate <= usable) {
      n = cand
      a = aCandidate
      b = bCandidate
      break
    }
  }
  if (!n) {
    warnings.push({ piece: piece.name, text: '门幅过窄，七道条以内无法避开中线接缝，请换宽门幅绫料。' })
    return { strips: [], seams: [], warnings }
  }

  const strips = []
  const seams = []
  let cursor = 0
  for (let i = 0; i < n; i++) {
    // 两侧条宽 a；中间各条名义宽 b，最后一条取余量，保证累计净宽精确等于 w
    const isEdge = i === 0 || i === n - 1
    const sw = isEdge ? a : (i === n - 2 ? round1(w - a - cursor) : b)
    strips.push({
      ...piece,
      id: `${piece.id}-s${i + 1}`,
      name: `${piece.name}·第${i + 1}拼`,
      netW: round1(sw),
      netH: piece.netH,
      x: round1(piece.x + cursor),
      stripIndex: i,
      stripOf: n,
    })
    if (i > 0) {
      const seamX = round1(cursor)
      const verdict = classifySeam(piece.x + seamX, design)
      seams.push({ piece: piece.name, x: round1(piece.x + seamX), ...verdict })
      if (verdict.level === 'warn' || verdict.level === 'error') warnings.push({ piece: piece.name, text: verdict.text })
    }
    cursor = round1(cursor + sw)
  }
  return { strips, seams, warnings }
}

// 首次适应递减装箱：裁片按料长方向高度递减，逐条门幅行从左到右排
function packRows(cutPieces, boltWidth) {
  const sorted = [...cutPieces].sort((p, q) => q.cutH - p.cutH || q.cutW - p.cutW)
  const rows = []
  for (const p of sorted) {
    let placed = false
    for (const row of rows) {
      const used = row.pieces.reduce((s, x) => s + x.cutW, 0) + PACK_GAP * row.pieces.length
      if (used + p.cutW + PACK_GAP <= boltWidth) {
        row.pieces.push(p)
        placed = true
        break
      }
    }
    if (!placed) rows.push({ pieces: [p] })
  }
  // 行内坐标
  let boltLength = 0
  rows.forEach((row, ri) => {
    let x = 0
    row.rowIndex = ri
    row.rowH = Math.max(...row.pieces.map((p) => p.cutH))
    row.pieces.forEach((p) => {
      p.rowX = round1(x)
      p.rowY = round1(boltLength)
      x = round1(x + p.cutW + PACK_GAP)
    })
    row.rowWidth = round1(x - PACK_GAP)
    boltLength = round1(boltLength + row.rowH + (ri < rows.length - 1 ? PACK_GAP : 0))
  })
  return { rows, boltLength }
}

/**
 * 排料主入口
 * @param {object} design designScroll 的返回
 * @param {number} boltWidth 绫子门幅
 * @param {number} seamAllowance 缝份
 */
export function planCutting(design, boltWidth, seamAllowance = DEFAULT_SEAM_ALLOWANCE) {
  const nets = netPieces(design)
  const cutPieces = []
  const allSeams = []
  const warnings = []

  for (const piece of nets) {
    if (piece.fullWidth) {
      const { strips, seams, warnings: sw } = splitPiece(piece, design, boltWidth, seamAllowance)
      allSeams.push(...seams)
      if (sw) warnings.push(...sw)
      for (const s of strips) {
        cutPieces.push({
          ...s,
          cutW: round1(s.netW + 2 * seamAllowance),
          cutH: round1(s.netH + 2 * seamAllowance),
          seamAllowance,
          grain: 'up', // 顺绫纹正向，禁止旋转
        })
      }
    } else {
      cutPieces.push({
        ...piece,
        cutW: round1(piece.netW + 2 * seamAllowance),
        cutH: round1(piece.netH + 2 * seamAllowance),
        seamAllowance,
        grain: 'up',
      })
    }
  }

  const overWidth = cutPieces.filter((p) => p.cutW > boltWidth)
  overWidth.forEach((p) => warnings.push({ piece: p.name, text: `裁片宽 ${p.cutW} cm 超门幅 ${boltWidth} cm，无法排料。` }))

  const { rows, boltLength } = packRows(cutPieces.filter((p) => p.cutW <= boltWidth), boltWidth)
  const usedArea = round1(cutPieces.reduce((s, p) => s + p.cutW * p.cutH, 0))
  const boltArea = round1(boltWidth * boltLength)

  return {
    boltWidth,
    boltLength,
    rows,
    pieces: cutPieces,
    seams: allSeams,
    warnings,
    seamAllowance,
    utilization: boltArea ? Math.round((usedArea / boltArea) * 1000) / 10 : 0,
    usedArea,
    boltArea,
  }
}
