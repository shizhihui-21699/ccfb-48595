<script setup>
import { computed } from 'vue'

const props = defineProps({ plan: { type: Object, required: true } })

const ZONE_COLORS = {
  sky: '#c4ac7d',
  earth: '#d6c39a',
  hgap: '#cdd8c6',
  vgap: '#cdd8c6',
  edge: '#cfbb90',
  ribbon: '#c98a78',
}

function zoneColor(piece) {
  const id = piece.id.replace(/-s\d+$/, '')
  if (id.startsWith('sky')) return ZONE_COLORS.sky
  if (id.startsWith('earth')) return ZONE_COLORS.earth
  if (id.startsWith('hgap')) return ZONE_COLORS.hgap
  if (id.startsWith('vgap')) return ZONE_COLORS.vgap
  if (id.startsWith('edge')) return ZONE_COLORS.edge
  if (id.startsWith('ribbon')) return ZONE_COLORS.ribbon
  return '#e0d6c0'
}

const geom = computed(() => {
  const p = props.plan
  const s = Math.min(560 / Math.max(p.boltLength, 1), 300 / p.boltWidth)
  const padL = 44
  const frameY = 12
  const svgW = Math.round(p.boltWidth * s + padL + 10)
  const svgH = Math.round(frameY + p.boltLength * s + 8)
  return { s, padL, frameY, svgW, svgH }
})

const levelText = { good: '优', ok: '可', warn: '注意', error: '禁' }
</script>

<template>
  <div>
    <div class="bolt-stats">
      <div class="stat"><div class="v">{{ plan.boltWidth }}</div><div class="k">门幅 cm</div></div>
      <div class="stat"><div class="v">{{ plan.boltLength }}</div><div class="k">用料总长 cm</div></div>
      <div class="stat"><div class="v">{{ plan.pieces.length }}</div><div class="k">裁片数</div></div>
      <div class="stat"><div class="v">{{ plan.seams.length }}</div><div class="k">接缝数</div></div>
    </div>

    <div style="font-size:12px;color:var(--muted);margin-bottom:4px">
      绫料利用率 {{ plan.utilization }}%（净裁面积 {{ plan.usedArea }} / 门幅面积 {{ plan.boltArea }} cm²）
    </div>
    <div class="util-bar"><i :style="{ width: plan.utilization + '%' }"></i></div>

    <div class="legend" style="margin-top:12px">
      <span><i :style="{ background: ZONE_COLORS.sky }"></i>天头</span>
      <span><i :style="{ background: ZONE_COLORS.earth }"></i>地头</span>
      <span><i :style="{ background: ZONE_COLORS.hgap }"></i>隔水</span>
      <span><i :style="{ background: ZONE_COLORS.edge }"></i>边</span>
      <span><i :style="{ background: ZONE_COLORS.ribbon }"></i>惊燕</span>
      <span>↑ 绫纹正向（所有裁片不倒裁）</span>
    </div>

    <div class="svg-wrap">
      <svg :width="geom.svgW" :height="geom.svgH" :viewBox="`0 0 ${geom.svgW} ${geom.svgH}`" role="img">
        <!-- 门幅外框 -->
        <rect :x="geom.padL" :y="geom.frameY" :width="plan.boltWidth * geom.s" :height="plan.boltLength * geom.s"
          fill="#fffdf6" stroke="#6b6252" stroke-width="1.4" />
        <text :x="geom.padL" :y="geom.frameY - 3" font-size="9.5" fill="#8a7f6c">绫料门幅 {{ plan.boltWidth }} cm（顺纹向下延展）</text>

        <g v-for="p in plan.pieces" :key="p.id">
          <rect
            :x="geom.padL + p.rowX * geom.s"
            :y="geom.frameY + p.rowY * geom.s"
            :width="p.cutW * geom.s"
            :height="p.cutH * geom.s"
            :fill="zoneColor(p)"
            stroke="#57503f" stroke-width="0.8"
          >
            <title>{{ p.name }}：裁片 {{ p.cutW }}×{{ p.cutH }} cm（净 {{ p.netW }}×{{ p.netH }}，缝份各 {{ p.seamAllowance }}），绫纹正向</title>
          </rect>
          <!-- 净片内框（缝份） -->
          <rect
            :x="geom.padL + (p.rowX + p.seamAllowance) * geom.s"
            :y="geom.frameY + (p.rowY + p.seamAllowance) * geom.s"
            :width="p.netW * geom.s"
            :height="p.netH * geom.s"
            fill="none" stroke="#57503f" stroke-width="0.5" stroke-dasharray="2 2"
          />
          <!-- 顺纹箭头 -->
          <g v-if="p.cutH * geom.s > 22" :transform="`translate(${geom.padL + (p.rowX + p.cutW / 2) * geom.s} ${geom.frameY + (p.rowY + p.cutH / 2) * geom.s})`">
            <path d="M0 -6 L0 6 M-3.5 2.5 L0 6.5 L3.5 2.5" stroke="#7a2f22" stroke-width="1" fill="none" />
          </g>
          <!-- 名称（空间够才画） -->
          <text
            v-if="p.cutW * geom.s > 46 && p.cutH * geom.s > 34"
            :x="geom.padL + (p.rowX + p.cutW / 2) * geom.s"
            :y="geom.frameY + (p.rowY + p.cutH / 2) + 16"
            text-anchor="middle" font-size="9" fill="#3d372d"
          >{{ p.name }}</text>
          <text
            v-if="p.cutW * geom.s > 46 && p.cutH * geom.s > 48"
            :x="geom.padL + (p.rowX + p.cutW / 2) * geom.s"
            :y="geom.frameY + (p.rowY + p.cutH / 2) + 28"
            text-anchor="middle" font-size="8.5" fill="#6b6252"
          >{{ p.cutW }}×{{ p.cutH }}</text>
        </g>

        <!-- 总长标尺 -->
        <line :x1="geom.padL - 8" :y1="geom.frameY" :x2="geom.padL - 8" :y2="geom.frameY + plan.boltLength * geom.s"
          stroke="#57503f" stroke-width="0.8" />
        <text :x="geom.padL - 12" :y="geom.frameY + plan.boltLength * geom.s / 2"
          text-anchor="middle" font-size="10" fill="#57503f"
          :transform="`rotate(-90 ${geom.padL - 12} ${geom.frameY + plan.boltLength * geom.s / 2})`">
          用料总长 {{ plan.boltLength }} cm
        </text>
      </svg>
    </div>
    <p class="svg-note">虚线内框为净片尺寸，外框含四周缝份；悬停色块查看完整尺寸。每片 ↑ 表示顺绫纹正向排料，不旋转、不倒裁。</p>

    <div v-if="plan.seams.length" style="margin-top:14px">
      <h3 style="font-size:13px;margin-bottom:6px">拼缝位置（均已避开中线 ±6cm 禁区）</h3>
      <table class="dim seam-table">
        <thead><tr><th>部件</th><th>缝位 x (cm)</th><th>判定</th></tr></thead>
        <tbody>
          <tr v-for="(sm, i) in plan.seams" :key="i">
            <td>{{ sm.piece }}</td>
            <td>{{ sm.x }}</td>
            <td :class="'verdict-' + sm.level">{{ levelText[sm.level] }} · {{ sm.text }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-for="(w, i) in plan.warnings" :key="i" class="notice warn" style="margin-top:10px">
      {{ w.piece }}：{{ w.text }}
    </div>
  </div>
</template>
