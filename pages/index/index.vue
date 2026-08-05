<template>
  <view class="page home-page">
    <view class="hero">
      <view><view class="hero-title">{{ text.greeting }}</view><view class="hero-subtitle">{{ text.subtitle }}</view></view>
      <view class="language" @click="changeLanguage">{{ locale === 'zh' ? 'EN' : '中文' }}</view>
    </view>

    <view v-if="boundDevice" class="device-card" @click="openDevice">
      <view class="ring-icon"></view>
      <view class="device-main"><view class="device-name">{{ boundDevice.name || 'RWFIT Ring' }}</view><view class="device-address">{{ address }}</view></view>
      <view class="device-state">{{ connectionText }}</view>
    </view>
    <view v-else class="unbound-card" @click="openSearch">
      <view class="unbound-icon">+</view><view class="unbound-content"><view class="unbound-title">{{ text.unbound }}</view><view class="unbound-subtitle">{{ text.addTip }}</view></view><text class="chevron">›</text>
    </view>

    <view class="section-title">{{ text.health }}<text class="section-caption">{{ syncCaption }}</text></view>
    <view v-if="syncing" class="sync-progress"><view class="sync-progress-bar" :style="{ width: progress + '%' }"></view></view>
    <view v-if="boundDevice" class="health-grid">
      <view v-for="item in cards" :key="item.type" class="health-card" @click="openHealth(item)">
        <view class="health-top"><view class="health-icon">{{ item.icon }}</view><text class="health-arrow">›</text></view>
        <view class="health-title">{{ item.title }}</view><view class="health-value">{{ item.value }}</view><view class="health-time">{{ item.time }}</view>
      </view>
    </view>
    <view v-else class="card empty-card">
      <view class="empty-title">{{ text.afterBind }}</view><view class="empty-text">{{ text.afterBindTip }}</view><button class="primary-button" @click="openSearch">{{ text.add }}</button>
    </view>
  </view>
</template>

<script>
import { supportedHealthTypes } from '@/common/catalog.js'
import { getLocale, toggleLocale, formatTime } from '@/common/locale.js'
import { subscribe, snapshot, syncHealth, ensureDeviceReady } from '@/common/rwfit.js'

const copy = {
  zh: { greeting: '今天感觉怎么样？', subtitle: '连接戒指，查看你的健康趋势', unbound: '未绑定设备', addTip: '点击搜索并连接 RWFIT 智能戒指', health: '健康数据', afterBind: '绑定后显示健康数据', afterBindTip: '首页会展示计步、心率、睡眠、多运动等健康项目。下拉页面可同步设备历史数据。', add: '添加设备', noData: '暂无数据', history: '点击查看历史', sync: '下拉同步全部健康数据', syncing: '正在同步', last: '上次同步', disconnected: '未连接', connected: '已连接', ready: '已就绪' },
  en: { greeting: 'How are you feeling today?', subtitle: 'Connect your ring and view health trends', unbound: 'No device bound', addTip: 'Tap to find and connect an RWFIT smart ring', health: 'Health data', afterBind: 'Health data appears after binding', afterBindTip: 'Steps, heart rate, sleep, workouts and other health data will appear here. Pull down to sync history.', add: 'Add device', noData: 'No data', history: 'View history', sync: 'Pull down to sync health data', syncing: 'Syncing', last: 'Last sync', disconnected: 'Disconnected', connected: 'Connected', ready: 'Ready' }
}

function timeOf(value) {
  return Number(value && (value.time || value.timestamp || value.timestampSec || value.endTime || value.startTime)) || 0
}

function latestValue(state, definition) {
  if (definition.type === 'workout') return state.workoutReports.length ? `${state.workoutReports.length}` : null
  const realtime = state.realtime[definition.type]
  if (realtime) {
    if (definition.type === 'bp') return `${realtime.dataValue}/${realtime.diastolic || 0}`
    return realtime.dataValue
  }
  const list = state.health[definition.type]
  if (!Array.isArray(list) || !list.length) return null
  const record = list.slice().sort((a, b) => timeOf(b) - timeOf(a))[0]
  // Day totals (totalSteps, totalCount, duration, ...) live on the record
  // itself; the per-interval items[] entries use different field names
  // (e.g. "steps"/"count"), so these two types must read the record directly.
  if (definition.type === 'step') return record && record.totalSteps != null ? record.totalSteps : null
  if (definition.type === 'muslimCount') return record && record.totalCount != null ? record.totalCount : null
  if (definition.type === 'sleep') return record && record.duration != null ? `${Math.round(Number(record.duration))} min` : null
  const items = record && Array.isArray(record.items) ? record.items : []
  const item = items.length ? items.slice().sort((a, b) => timeOf(b) - timeOf(a))[0] : record
  if (definition.type === 'bp') return item && item.systolic != null ? `${item.systolic}/${item.diastolic || 0}` : null
  const keys = { hr: 'hr', bo: 'bloodOxy', hrv: 'hrv', pressure: 'pressure', bloodSugar: 'bloodSugar', temp: 'temp' }
  const key = keys[definition.type]
  return item && key && item[key] != null ? item[key] : null
}

export default {
  data() { return { locale: getLocale(), boundDevice: null, connected: false, ready: false, syncing: false, progress: 0, lastSyncAt: 0, cards: [] } },
  computed: {
    text() { return copy[this.locale] },
    address() { const d = this.boundDevice || {}; return d.mac || d.uuid || d.deviceId || '-' },
    connectionText() { return this.ready ? this.text.ready : this.connected ? this.text.connected : this.text.disconnected },
    syncCaption() { return this.syncing ? `${this.text.syncing} ${this.progress}%` : this.lastSyncAt ? `${this.text.last} ${formatTime(this.lastSyncAt)}` : this.text.sync }
  },
  onLoad() { this.unsubscribe = subscribe(state => this.applyState(state)) },
  onShow() { this.locale = getLocale(); this.applyState(snapshot()) },
  onUnload() { if (this.unsubscribe) this.unsubscribe() },
  async onPullDownRefresh() {
    try {
      if (!this.boundDevice) throw new Error(this.text.unbound)
      await ensureDeviceReady()
      await syncHealth()
      uni.showToast({ title: this.locale === 'zh' ? '同步完成' : 'Sync complete', icon: 'success' })
    } catch (error) {
      const code = error && (error.code != null ? error.code : error.errCode)
      const fallback = this.locale === 'zh' ? '健康数据同步失败' : 'Health data sync failed'
      const suffix = code != null ? ` (code: ${code})` : ''
      const message = error && (error.errMsg || error.message)
      uni.showToast({ title: message || `${fallback}${suffix}`, icon: 'none' })
    }
    finally { uni.stopPullDownRefresh() }
  },
  methods: {
    applyState(state) {
      this.boundDevice = state.boundDevice; this.connected = state.connected; this.ready = state.ready
      this.syncing = state.healthSyncing; this.progress = state.healthSyncProgress; this.lastSyncAt = state.lastHealthSyncAt
      this.cards = supportedHealthTypes(state.functionMenu).map(item => {
        const raw = latestValue(state, item); const unit = raw == null || !item.unit ? '' : ` ${item.unit}`
        return { ...item, title: item[this.locale], value: raw == null ? this.text.noData : `${raw}${unit}`, time: raw == null ? this.text.history : formatTime(state.lastHealthSyncAt || Date.now()) }
      })
    },
    changeLanguage() { this.locale = toggleLocale(); this.applyState(snapshot()) },
    openSearch() { uni.navigateTo({ url: '/pages/search/search' }) },
    openDevice() { uni.switchTab({ url: '/pages/device/device' }) },
    openHealth(item) { uni.navigateTo({ url: item.type === 'workout' ? '/pages/workout/workout' : `/pages/history/history?type=${item.type}` }) }
  }
}
</script>

<style scoped>
.home-page { padding-top: 12rpx; }
.hero { display:flex; align-items:center; justify-content:space-between; padding:22rpx 4rpx 34rpx; }
.hero-title { font-size:40rpx; line-height:54rpx; font-weight:700; }.hero-subtitle { margin-top:7rpx; color:#87928d; font-size:24rpx; }
.language { padding:18rpx 22rpx; border-radius:20rpx; background:#e1f3eb; color:#0c9468; font-size:24rpx; font-weight:650; }
.unbound-card { display:flex; align-items:center; min-height:142rpx; padding:28rpx; box-sizing:border-box; border:2rpx dashed #b9c8c1; border-radius:26rpx; background:rgba(255,255,255,.7); }
.unbound-icon { display:flex; align-items:center; justify-content:center; width:72rpx; height:72rpx; border-radius:50%; background:#e2f3ec; color:#0c9b6c; font-size:42rpx; }.unbound-content { flex:1; margin-left:24rpx; }.unbound-title { font-size:30rpx; font-weight:620; }.unbound-subtitle { margin-top:8rpx; color:#8a958f; font-size:23rpx; }
.health-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:18rpx; }.health-card { min-height:238rpx; padding:24rpx; box-sizing:border-box; border-radius:24rpx; background:#fff; box-shadow:0 8rpx 28rpx rgba(25,60,45,.05); }.health-top { display:flex; align-items:center; justify-content:space-between; }.health-icon { display:flex; align-items:center; justify-content:center; width:54rpx; height:54rpx; border-radius:17rpx; background:#e7f5ef; color:#0b9467; font-size:22rpx; font-weight:650; }.health-arrow { color:#bdc5c1; font-size:36rpx; }.health-title { margin-top:18rpx; color:#53605a; font-size:25rpx; }.health-value { overflow:hidden; margin-top:7rpx; font-size:31rpx; line-height:42rpx; font-weight:650; text-overflow:ellipsis; white-space:nowrap; }.health-time { margin-top:6rpx; color:#9aa39f; font-size:21rpx; }
.sync-progress { overflow:hidden; height:6rpx; margin:-12rpx 0 20rpx; border-radius:6rpx; background:#dfe9e4; }.sync-progress-bar { height:100%; border-radius:6rpx; background:#0c9b6c; }
</style>
