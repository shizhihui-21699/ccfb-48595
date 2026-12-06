<script setup>
import { BOLT_WIDTHS } from '../lib/constants.js'

const form = defineModel('form', { required: true })
const activeId = defineModel('activeId', { type: String, default: '' })
defineProps({ samples: { type: Array, required: true } })
const emit = defineEmits(['select'])

function pick(s) {
  emit('select', s)
}
</script>

<template>
  <div>
    <div class="card">
      <h2>画心与墙面</h2>
      <div class="field-row">
        <div class="field">
          <label>画心宽 <span class="unit">cm</span></label>
          <input v-model.number="form.coreW" type="number" min="5" max="400" step="0.5" />
        </div>
        <div class="field">
          <label>画心高 <span class="unit">cm</span></label>
          <input v-model.number="form.coreH" type="number" min="5" max="400" step="0.5" />
        </div>
      </div>
      <div class="field-row">
        <div class="field">
          <label>挂处墙高 <span class="unit">cm</span></label>
          <input v-model.number="form.wallHeight" type="number" min="50" max="600" step="5" />
        </div>
        <div class="field">
          <label>挂处墙宽 <span class="unit">cm</span></label>
          <input v-model.number="form.wallWidth" type="number" min="30" max="600" step="5" />
        </div>
      </div>
      <label class="check">
        <input v-model="form.includeRibbon" type="checkbox" />
        裱惊燕（宣和装饰带，料紧张时按优先级最先舍）
      </label>
    </div>

    <div class="card">
      <h2>绫子料幅</h2>
      <div class="field">
        <label>门幅宽 <span class="unit">cm</span></label>
        <select v-model.number="form.boltWidth">
          <option v-for="b in BOLT_WIDTHS" :key="b.value" :value="b.value">{{ b.label }}</option>
        </select>
      </div>
      <div class="field">
        <label>四周缝份 <span class="unit">cm/片</span></label>
        <input v-model.number="form.seamAllowance" type="number" min="0" max="5" step="0.5" />
      </div>
    </div>

    <div class="card">
      <h2>示例画心（八幅）</h2>
      <div class="samples">
        <button
          v-for="s in samples"
          :key="s.id"
          :class="{ active: activeId === s.id }"
          @click="pick(s)"
        >{{ s.id }} · {{ s.name }}</button>
      </div>
      <p class="sample-note">
        {{ samples.find((s) => s.id === activeId)?.note || '可直接修改上方尺寸自定义画心。' }}
      </p>
    </div>
  </div>
</template>
