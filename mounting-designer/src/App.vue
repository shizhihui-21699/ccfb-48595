<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { designScroll } from './lib/layout.js'
import { planCutting } from './lib/cutting.js'
import { SAMPLES } from './lib/samples.js'
import { DEFAULT_BOLT_WIDTH, DEFAULT_SEAM_ALLOWANCE } from './lib/constants.js'
import InputPanel from './components/InputPanel.vue'
import ScrollPreview from './components/ScrollPreview.vue'
import CuttingPlan from './components/CuttingPlan.vue'
import DimensionTable from './components/DimensionTable.vue'
import PriorityRules from './components/PriorityRules.vue'

function sampleById(id) {
  return SAMPLES.find((s) => s.id === id) || SAMPLES[0]
}

const initial = sampleById(window.location.hash.replace('#', ''))

const form = ref({
  coreW: initial.coreW,
  coreH: initial.coreH,
  wallHeight: initial.wallHeight,
  wallWidth: initial.wallWidth,
  includeRibbon: initial.includeRibbon,
  boltWidth: DEFAULT_BOLT_WIDTH,
  seamAllowance: DEFAULT_SEAM_ALLOWANCE,
})
const activeId = ref(initial.id)

function pickSample(s) {
  activeId.value = s.id
  form.value.coreW = s.coreW
  form.value.coreH = s.coreH
  form.value.wallHeight = s.wallHeight
  form.value.wallWidth = s.wallWidth
  form.value.includeRibbon = s.includeRibbon
  if (window.location.hash !== `#${s.id}`) {
    history.replaceState(null, '', `#${s.id}`)
  }
}

function onHashChange() {
  const s = SAMPLES.find((x) => x.id === window.location.hash.replace('#', ''))
  if (s) pickSample(s)
}
onMounted(() => window.addEventListener('hashchange', onHashChange))
onUnmounted(() => window.removeEventListener('hashchange', onHashChange))

const inputError = computed(() => {
  const f = form.value
  if (!(f.coreW > 0) || !(f.coreH > 0)) return '画心宽、高必须为正数。'
  if (f.coreW > 400 || f.coreH > 400) return '画心尺寸超出常见范围（≤400 cm），请核对单位。'
  if (f.wallHeight && f.wallHeight < f.coreH) return '墙高小于画心高，无法装裱，请核对。'
  if (f.seamAllowance < 0) return '缝份不能为负。'
  return ''
})

const design = computed(() => {
  if (inputError.value) return null
  return designScroll(form.value)
})

const plan = computed(() => {
  if (!design.value) return null
  return planCutting(design.value, form.value.boltWidth, form.value.seamAllowance)
})
</script>

<template>
  <header class="masthead">
    <h1>立轴装裱设计台</h1>
    <span class="sub">画心尺寸 · 墙面约束 · 分料讲究 · 绫子排料</span>
    <span class="seal">装裱作</span>
  </header>

  <div class="layout">
    <aside>
      <InputPanel v-model:form="form" v-model:active-id="activeId" :samples="SAMPLES" @select="pickSample" />
      <div class="card">
        <h2>讲究取舍优先级</h2>
        <PriorityRules />
      </div>
    </aside>

    <main>
      <div v-if="inputError" class="notice error">{{ inputError }}</div>

      <template v-else-if="design && plan">
        <div class="two-col">
          <section class="card">
            <h2>成品比例预览</h2>
            <ScrollPreview :design="design" />
          </section>

          <section class="card">
            <h2>各段尺寸</h2>
            <DimensionTable :design="design" />

            <div v-if="design.adjustments.length" style="margin-top:14px">
              <h3 style="font-size:13px;margin-bottom:8px">墙尺寸触发的压缩记录（按讲究顺序）</h3>
              <ul class="adjust-list">
                <li v-for="(a, i) in design.adjustments" :key="i">
                  <b>{{ a.part }}</b>：{{ a.from }} → {{ a.to }} cm —— {{ a.reason }}
                </li>
              </ul>
            </div>

            <div v-if="design.warnings.length" class="notice warn">
              <b>装裱可行性提示</b>
              <ul><li v-for="(w, i) in design.warnings" :key="i">{{ w }}</li></ul>
            </div>
            <div v-else class="notice good">成品尺寸在墙面可用范围内，各段无需突破硬底线。</div>
          </section>
        </div>

        <section class="card">
          <h2>绫子料幅排裁图</h2>
          <CuttingPlan :plan="plan" />
        </section>
      </template>
    </main>
  </div>
</template>
