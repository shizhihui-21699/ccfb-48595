<script setup>
import { computed } from 'vue'
import { CENTER_JOINT_ZONE } from '../lib/constants.js'

const props = defineProps({ design: { type: Object, required: true } })

const COLORS = {
  sky: '#c4ac7d',
  earth: '#d6c39a',
  edge: '#cfbb90',
  gap: '#cdd8c6',
  core: '#fdfaf0',
  ribbon: '#8c3a2e',
}

const geom = computed(() => {
  const d = props.design
  const { parts, finished, ribbons } = d
  const L = finished.length
  const W = finished.width
  const s = Math.min(580 / L, 500 / W, 10) // px/cm
  const marginL = 78
  const marginR = 16
  const marginB = 34
  const svgW = Math.round(W * s + marginL + marginR)
  const svgH = Math.round(L * s + marginB)

  const X = (x) => marginL + x * s
  const Y = (y) => y * s

  const ySky = 0
  const yGapTop = parts.sky
  const yCore = parts.sky + parts.gap
  const yGapBottom = parts.sky + parts.gap + parts.coreH
  const yEarth = parts.sky + parts.gap + parts.coreH + parts.gap
  const midH = parts.gap + parts.coreH + parts.gap

  const bands = [
    { name: '天头', y: ySky, h: parts.sky, color: COLORS.sky },
    { name: '上隔水', y: yGapTop, h: parts.gap, color: COLORS.gap },
    { name: '画心', y: yCore, h: parts.coreH, color: COLORS.core },
    { name: '下隔水', y: yGapBottom, h: parts.gap, color: COLORS.gap },
    { name: '地头', y: yEarth, h: parts.earth, color: COLORS.earth },
  ]

  return { d, parts, finished, ribbons, s, svgW, svgH, marginL, marginB, X, Y, W, L,
    ySky, yGapTop, yCore, yGapBottom, yEarth, midH, bands,
    wall: (() => {
      if (!isFinite(d.limits.maxWidth) || !isFinite(d.limits.maxLength)) return null
      const left = X((W - d.limits.maxWidth) / 2)
      const right = X((W + d.limits.maxWidth) / 2)
      const bottom = d.limits.maxLength * s
      return {
        x: left, y: 0, w: right - left, h: bottom,
        // 标注夹在成品可视宽度内，墙比成品宽时也不会跑出画布
        labelX: Math.min(Math.max(left + 4, X(0) + 2), X(W) - 12),
        labelY: Math.min(bottom, L * s) + 14,
      }
    })(),
  }
})
</script>

<template>
  <div>
        <div class="legend">
      <span><i :style="{ background: COLORS.sky }"></i>天头</span>
      <span><i :style="{ background: COLORS.earth }"></i>地头</span>
      <span><i :style="{ background: COLORS.gap }"></i>隔水</span>
      <span><i :style="{ background: COLORS.edge }"></i>边</span>
      <span><i :style="{ background: COLORS.core }"></i>画心</span>
      <span><i :style="{ background: COLORS.ribbon }"></i>惊燕</span>
    </div>
    <div class="svg-wrap">
      <svg :width="geom.svgW" :height="geom.svgH" :viewBox="`0 0 ${geom.svgW} ${geom.svgH}`" role="img">
        <!-- 墙可用区 -->
        <template v-if="geom.wall">
          <rect
            :x="geom.wall.x" :y="geom.wall.y" :width="geom.wall.w" :height="geom.wall.h"
            fill="none" stroke="#9aa0a6" stroke-width="1.2" stroke-dasharray="5 4"
          />
          <text :x="geom.wall.labelX" :y="geom.wall.labelY" font-size="10" fill="#80868b">
            墙可用区 {{ geom.d.limits.maxWidth }}×{{ geom.d.limits.maxLength }} cm（虚线）
          </text>
        </template>

        <!-- 中线禁区底色 -->
        <rect
          :x="geom.X(geom.W / 2 - 6)" :y="geom.Y(0)"
          :width="12 * geom.s" :height="geom.L * geom.s"
          fill="rgba(162,59,42,0.08)"
        />

        <!-- 天头、地头（通宽） -->
        <rect :x="geom.X(0)" :y="geom.Y(geom.ySky)" :width="geom.W * geom.s" :height="geom.parts.sky * geom.s"
          :fill="COLORS.sky" stroke="#8a744e" stroke-width="1" />
        <rect :x="geom.X(0)" :y="geom.Y(geom.yEarth)" :width="geom.W * geom.s" :height="geom.parts.earth * geom.s"
          :fill="COLORS.earth" stroke="#8a744e" stroke-width="1" />

        <!-- 横隔水上下（通宽，边条压在其上） -->
        <rect :x="geom.X(0)" :y="geom.Y(geom.yGapTop)" :width="geom.W * geom.s" :height="geom.parts.gap * geom.s"
          :fill="COLORS.gap" stroke="#7e9177" stroke-width="0.8" />
        <rect :x="geom.X(0)" :y="geom.Y(geom.yGapBottom)" :width="geom.W * geom.s" :height="geom.parts.gap * geom.s"
          :fill="COLORS.gap" stroke="#7e9177" stroke-width="0.8" />

        <!-- 竖隔水 -->
        <rect :x="geom.X(geom.parts.edge)" :y="geom.Y(geom.yCore)" :width="geom.parts.gap * geom.s" :height="geom.parts.coreH * geom.s"
          :fill="COLORS.gap" stroke="#7e9177" stroke-width="0.8" />
        <rect :x="geom.X(geom.W - geom.parts.edge - geom.parts.gap)" :y="geom.Y(geom.yCore)" :width="geom.parts.gap * geom.s" :height="geom.parts.coreH * geom.s"
          :fill="COLORS.gap" stroke="#7e9177" stroke-width="0.8" />

        <!-- 画心 -->
        <rect :x="geom.X(geom.parts.edge + geom.parts.gap)" :y="geom.Y(geom.yCore)"
          :width="geom.parts.coreW * geom.s" :height="geom.parts.coreH * geom.s"
          :fill="COLORS.core" stroke="#6b6252" stroke-width="1.2" />

        <!-- 左右边（压在横隔水端部之上） -->
        <rect :x="geom.X(0)" :y="geom.Y(geom.yGapTop)" :width="geom.parts.edge * geom.s" :height="geom.midH * geom.s"
          :fill="COLORS.edge" stroke="#8a744e" stroke-width="0.8" />
        <rect :x="geom.X(geom.W - geom.parts.edge)" :y="geom.Y(geom.yGapTop)" :width="geom.parts.edge * geom.s" :height="geom.midH * geom.s"
          :fill="COLORS.edge" stroke="#8a744e" stroke-width="0.8" />

        <!-- 惊燕 -->
        <rect v-for="(r, i) in geom.ribbons" :key="i"
          :x="geom.X(r.x)" :y="geom.Y(0)" :width="r.width * geom.s" :height="r.height * geom.s"
          :fill="COLORS.ribbon" opacity="0.85" stroke="#5e241b" stroke-width="0.6" />

        <!-- 中线 -->
        <line :x1="geom.X(geom.W / 2)" :y1="geom.Y(0)" :x2="geom.X(geom.W / 2)" :y2="geom.L * geom.s"
          stroke="#a23b2a" stroke-width="1" stroke-dasharray="4 3" />
        <text :x="geom.X(geom.W / 2) + 3" :y="geom.L * geom.s - 4" font-size="9" fill="#a23b2a">
          中线（±{{ CENTER_JOINT_ZONE }}cm 禁接缝）
        </text>

        <!-- 段名与尺寸（左侧引线标注） -->
        <g v-for="(b, i) in geom.bands" :key="i">
          <line :x1="geom.marginL - 6" :y1="geom.Y(b.y) + b.h * geom.s / 2"
            :x2="geom.marginL" :y2="geom.Y(b.y) + b.h * geom.s / 2"
            stroke="#57503f" stroke-width="0.8" />
          <text :x="geom.marginL - 9" :y="geom.Y(b.y) + b.h * geom.s / 2 - 2"
            text-anchor="end" font-size="10.5" fill="#2b2620">{{ b.name }}</text>
          <text :x="geom.marginL - 9" :y="geom.Y(b.y) + b.h * geom.s / 2 + 10"
            text-anchor="end" font-size="9.5" fill="#8a7f6c">{{ b.h }} cm</text>
        </g>

        <!-- 边宽标注 -->
        <text :x="geom.X(geom.parts.edge / 2)" :y="geom.Y(geom.yGapTop) + geom.midH * geom.s / 2"
          text-anchor="middle" font-size="9" fill="#57503f"
          :transform="`rotate(-90 ${geom.X(geom.parts.edge / 2)} ${geom.Y(geom.yGapTop) + geom.midH * geom.s / 2})`">
          边 {{ geom.parts.edge }}
        </text>

        <!-- 画心名 -->
        <text :x="geom.X(geom.W / 2)" :y="geom.Y(geom.yCore) + geom.parts.coreH * geom.s / 2"
          text-anchor="middle" font-size="11" fill="#6b6252">画心 {{ geom.parts.coreW }}×{{ geom.parts.coreH }}</text>

        <!-- 总宽标注 -->
        <line :x1="geom.X(0)" :y1="geom.L * geom.s + 18" :x2="geom.X(geom.W)" :y2="geom.L * geom.s + 18"
          stroke="#57503f" stroke-width="0.8" />
        <line :x1="geom.X(0)" :y1="geom.L * geom.s + 14" :x2="geom.X(0)" :y2="geom.L * geom.s + 22" stroke="#57503f" stroke-width="0.8" />
        <line :x1="geom.X(geom.W)" :y1="geom.L * geom.s + 14" :x2="geom.X(geom.W)" :y2="geom.L * geom.s + 22" stroke="#57503f" stroke-width="0.8" />
        <text :x="geom.X(geom.W / 2)" :y="geom.L * geom.s + 30" text-anchor="middle" font-size="10.5" fill="#2b2620">
          成品宽 {{ geom.finished.width }} cm
        </text>
      </svg>
    </div>
    <p class="svg-note">
      按成品真实比例渲染（比例 {{ geom.s.toFixed(2) }} px/cm）；成品总长 {{ geom.finished.length }} cm，
      天:地 = {{ geom.d.invariants.skyEarthRatio }} : 1。
    </p>
  </div>
</template>
