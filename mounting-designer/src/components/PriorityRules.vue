<script setup>
import { PRIORITIES } from '../lib/constants.js'
</script>

<template>
  <div>
    <p style="font-size:12.5px;color:var(--ink-soft);margin:0 0 8px">
      几样讲究顾不全时，按下列顺序依次让步；绫纹方向是硬规矩，任何情况下不倒裁。
    </p>
    <ul class="priority-list">
      <li v-for="p in PRIORITIES" :key="p.level">
        <span class="lvl">{{ p.level }}</span>
        <span class="pname">{{ p.name }}</span>
        <span class="prule">{{ p.rule }}</span>
      </li>
    </ul>
  </div>
</template>
