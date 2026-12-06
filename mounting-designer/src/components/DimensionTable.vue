<script setup>
import { computed } from 'vue'

const props = defineProps({ design: { type: Object, required: true } })

const rows = computed(() => {
  const d = props.design
  const p = d.parts
  const b = d.baseline
  return [
    { name: '天头', value: p.sky, baseline: b.sky, note: `占天地 ${(p.sky / (p.sky + p.earth) * 100).toFixed(0)}%，恒大于地头` },
    { name: '地头', value: p.earth, baseline: b.earth, note: '长度受限时第一压缩段' },
    { name: '上/下隔水', value: p.gap, baseline: b.gap, note: '横竖隔水同宽' },
    { name: '左/右边', value: p.edge, baseline: b.edge, note: '宽度方向最后压缩' },
    { name: '惊燕宽', value: p.ribbonWidth || '—', baseline: '—', note: d.input.includeRibbon ? '左右各一，条长同天头' : '已按取舍优先级舍掉' },
    { name: '成品宽', value: d.finished.width, baseline: b.width, note: '画心 + 2隔水 + 2边' },
    { name: '成品长', value: d.finished.length, baseline: b.length, note: '天头 + 隔水 + 画心 + 隔水 + 地头' },
  ]
})
</script>

<template>
  <div>
    <div style="display:flex;gap:8px;align-items:center;margin-bottom:10px;flex-wrap:wrap">
      <span class="tag orient">取向：{{ design.orientationLabel }}</span>
      <span class="tag">天:地 = {{ design.invariants.skyEarthRatio }} : 1</span>
      <span class="tag">绫纹：全程正向不倒裁</span>
    </div>
    <table class="dim">
      <thead>
        <tr><th>部位</th><th>尺寸 cm</th><th>基准值</th><th>说明</th></tr>
      </thead>
      <tbody>
        <tr v-for="r in rows" :key="r.name" :class="{ adjusted: r.baseline !== '—' && Math.abs(r.baseline - r.value) > 0.05 }">
          <td>{{ r.name }}</td>
          <td>{{ r.value }}</td>
          <td>
            <span v-if="r.baseline !== '—' && Math.abs(r.baseline - r.value) > 0.05" class="baseline">{{ r.baseline }}</span>
            <span v-else style="color:var(--muted)">—</span>
          </td>
          <td style="text-align:left;color:var(--muted);font-size:12px">{{ r.note }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
