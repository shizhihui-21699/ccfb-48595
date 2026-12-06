// 立轴装裱规则常量（单位：cm）
// 规则取舍总原则见 README「讲究取舍优先级」

export const UNIT = 'cm'

// 绫子常见料幅宽度（整卷绫子门幅）
export const BOLT_WIDTHS = [
  { value: 68, label: '68 cm（窄门幅）' },
  { value: 83, label: '83 cm（常用门幅）' },
  { value: 97, label: '97 cm（宽门幅）' },
]
export const DEFAULT_BOLT_WIDTH = 83

// 每片裁片四周预留的套裁缝份（拼缝/折边余量），宽、长各加一份
export const DEFAULT_SEAM_ALLOWANCE = 1.0

// 排料时同一条料上裁片之间的间隔
export const PACK_GAP = 0.5

// 正面中线附近不许接缝的禁区半宽（以成品中线为中心 ±此值）
export const CENTER_JOINT_ZONE = 6

// 按画心纵横比划分取向
export const ORIENTATION = {
  LANDSCAPE: { key: 'landscape', label: '横向（扁幅）', ratioLimit: 0.85 }, // h/w < 0.85
  PORTRAIT: { key: 'portrait', label: '竖向（立幅）', ratioLimit: 1.15 },  // h/w > 1.15
  SQUARE: { key: 'square', label: '斗方（近方）' },                         // 介于两者之间
}

// 各取向下的基准比例参数
//   skyEarthFactor : 天地总高 = 画心高 × 此系数
//   skyRatio       : 天头:地头 中的天头占比（T = 总高 × skyRatio，B = 总高 × (1-skyRatio)）
//                    恒有天头 > 地头；画心越横，天地总高越大、天头优势越小
export const LAYOUT_RULES = {
  portrait: {
    label: '竖向立幅',
    skyEarthFactor: 0.9,
    skyRatio: 0.6, // 天:地 = 6:4
    edgeFactor: 0.12,  // 单边宽 = 画心宽 × 0.12
    gapFactor: 0.16,   // 隔水高 = 画心宽 × 0.16（隔水随画心宽度走）
    gapMin: 2.5,
    gapMax: 8,
    ribbonFactor: 0.035, // 惊燕宽 = 画心宽 × 0.035
    ribbonMin: 1.5,
    ribbonMax: 3,
  },
  square: {
    label: '斗方',
    skyEarthFactor: 1.0,
    skyRatio: 0.583, // ≈ 7:5（1.4:1）
    edgeFactor: 0.14,
    gapFactor: 0.18,
    gapMin: 3,
    gapMax: 9,
    ribbonFactor: 0.04,
    ribbonMin: 1.8,
    ribbonMax: 3.2,
  },
  landscape: {
    label: '横向扁幅',
    skyEarthFactor: 1.2,
    skyRatio: 0.565, // ≈ 1.3:1
    edgeFactor: 0.16,
    gapFactor: 0.2,
    gapMin: 3.5,
    gapMax: 10,
    ribbonFactor: 0.045,
    ribbonMin: 2,
    ribbonMax: 3.5,
  },
}

// 墙高受限时，各段可被压缩到基准值的比例下限（硬底线另设绝对值）
export const FLOORS = {
  earth: { ratio: 0.55, abs: 8 },    // 地头先压，可压得最狠
  sky: { ratio: 0.6, abs: 10 },      // 天头其次，且全程保持 天头 ≥ 地头
  gap: { ratio: 0.55, abs: 2 },      // 隔水再压
  edge: { ratio: 0.6, abs: 3 },      // 边（宽度方向）最后压
}

// 墙尺寸换算为成品可用空间时预留的上下/左右余量
export const WALL_HEADROOM = 30 // 墙面上下共留 30cm（杆头、轴头、挂绳与视觉呼吸）
export const WALL_SIDE_CLEARANCE = 20 // 成品两侧各留 20cm

// 取舍优先级（几样讲究顾不全时的放弃顺序，编号越小越先舍弃）
export const PRIORITIES = [
  {
    level: 1,
    name: '惊燕',
    rule: '料不够或天头过窄时，先去掉惊燕（惊燕本属宣和装装饰，非结构必需）。',
  },
  {
    level: 2,
    name: '隔水宽度',
    rule: '长度超墙时，在天地之后压隔水，允许低于基准值但不低于硬底线。',
  },
  {
    level: 3,
    name: '地头',
    rule: '长度受限时地头先于天头压缩，地头是长度方向的第一缓冲。',
  },
  {
    level: 4,
    name: '天头',
    rule: '天头随后压缩，但全程保持天头 ≥ 地头，悬挂重心不被破坏。',
  },
  {
    level: 5,
    name: '边宽与接缝位置',
    rule: '宽度受限时再压边宽；接缝始终避开正面中线禁区，宁可加一条料（三拼）也不在中线接缝。',
  },
  {
    level: 6,
    name: '绫纹方向',
    rule: '花纹方向是硬规矩，任何裁片都不倒裁；空间不够时提示换宽门幅或改尺寸，绝不旋转裁片。',
  },
]
