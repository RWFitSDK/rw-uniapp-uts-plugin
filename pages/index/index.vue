<template>
  <view class="page">
    <view class="hero">
      <view>
        <text class="eyebrow">RWFIT SDK</text>
        <text class="title">RWFIT Ring</text>
      </view>
      <button class="language" @click="toggleLanguage">{{ languageLabel }}</button>
    </view>

    <view class="status" :class="ready ? 'status-ready' : ''">
      <text>{{ t.connection }}: {{ connectionText }}</text>
    </view>

    <view class="card">
      <text class="section-title">{{ t.connection }}</text>
      <text class="muted">{{ t.sdkVersion }}: {{ sdkVersion || '-' }}</text>
      <text v-if="savedDevice" class="muted">
        {{ t.savedDevice }}: {{ savedDevice.name }} ({{ savedDevice.mac || savedDevice.uuid || savedDevice.deviceId }})
      </text>

      <view class="actions">
        <button class="primary" :disabled="scanning" @click="scan">{{ scanning ? t.scanning : t.scan }}</button>
        <button @click="reconnectDevice">{{ t.reconnect }}</button>
        <button :disabled="!connected" @click="disconnectDevice">{{ t.disconnect }}</button>
      </view>
    </view>

    <view v-if="devices.length" class="card">
      <text class="section-title">{{ t.devices }}</text>
      <view v-for="device in devices" :key="deviceKey(device)" class="device" @click="connectDevice(device)">
        <view>
          <text class="device-name">{{ device.name || t.unnamed }}</text>
          <text class="muted">{{ device.mac || device.uuid || device.deviceId }}</text>
        </view>
        <text class="rssi">{{ device.rssi }} dBm</text>
      </view>
    </view>

    <view class="card">
      <text class="section-title">{{ t.deviceInfo }}</text>
      <view class="actions">
        <button :disabled="!ready" @click="readPower">{{ t.power }}</button>
        <button :disabled="!ready" @click="readFirmware">{{ t.firmware }}</button>
        <button :disabled="!ready" @click="readFunctions">{{ t.functions }}</button>
      </view>
      <text class="result">{{ resultText || t.waiting }}</text>
    </view>

    <view class="card log-card">
      <view class="log-head">
        <text class="section-title">{{ t.logs }}</text>
        <text class="clear" @click="logs = []">{{ t.clear }}</text>
      </view>
      <text v-if="logs.length === 0" class="muted">{{ t.noLogs }}</text>
      <text v-for="(line, index) in logs" :key="index" class="log-line">{{ line }}</text>
    </view>
  </view>
</template>

<script>
import {
  initialize,
  getSdkVersion,
  startScan,
  stopScan,
  connect,
  reconnect,
  disconnect,
  getPower,
  getFirmwareVersion,
  getFunctionList,
  onScanResult,
  onScanFinish,
  onConnectState,
  onFunctionMenu,
  offScanResult,
  offScanFinish,
  offConnectState,
  offFunctionMenu
} from '@/uni_modules/rwfit-ble'

const messages = {
  zh: {
    connection: '连接状态', disconnected: '未连接', connecting: '连接中', connected: '已连接', ready: '已连接（就绪）', failed: '连接失败',
    sdkVersion: 'SDK 版本', savedDevice: '已保存设备', scan: '扫描设备', scanning: '正在扫描…', reconnect: '重新连接', disconnect: '断开连接',
    devices: '发现的设备', unnamed: '未命名设备', deviceInfo: '设备信息', power: '读取电量', firmware: '读取固件', functions: '读取功能表',
    waiting: '设备就绪后可读取', logs: '运行日志', clear: '清空', noLogs: '暂无日志', initOk: 'SDK 初始化成功', scanDone: '扫描结束', functionReady: '功能表已就绪'
  },
  en: {
    connection: 'Connection', disconnected: 'Disconnected', connecting: 'Connecting', connected: 'Connected', ready: 'Connected (Ready)', failed: 'Connection failed',
    sdkVersion: 'SDK version', savedDevice: 'Saved device', scan: 'Scan devices', scanning: 'Scanning…', reconnect: 'Reconnect', disconnect: 'Disconnect',
    devices: 'Devices', unnamed: 'Unnamed device', deviceInfo: 'Device information', power: 'Read power', firmware: 'Read firmware', functions: 'Read function menu',
    waiting: 'Available after the device is ready', logs: 'Runtime log', clear: 'Clear', noLogs: 'No logs', initOk: 'SDK initialized', scanDone: 'Scan finished', functionReady: 'Function menu is ready'
  }
}

export default {
  data() {
    return {
      locale: uni.getStorageSync('rwfit-demo-locale') || 'zh',
      sdkVersion: '',
      connectionState: 'disconnected',
      connected: false,
      ready: false,
      scanning: false,
      devices: [],
      savedDevice: uni.getStorageSync('rwfit-saved-device') || null,
      resultText: '',
      logs: []
    }
  },
  computed: {
    t() { return messages[this.locale] },
    languageLabel() { return this.locale === 'zh' ? 'EN' : '中文' },
    connectionText() { return this.t[this.ready ? 'ready' : this.connectionState] || this.connectionState }
  },
  onLoad() {
    this.bindEvents()
    this.call(initialize, null, () => {
      this.log(this.t.initOk)
      this.call(getSdkVersion, null, version => { this.sdkVersion = version })
    })
  },
  onUnload() {
    offScanResult(); offScanFinish(); offConnectState(); offFunctionMenu()
  },
  methods: {
    call(api, params, success) {
      const options = {
        ...(params || {}),
        success: success || (() => {}),
        fail: error => this.log(`${error.errCode}: ${error.errMsg}`)
      }
      api(options)
    },
    bindEvents() {
      onScanResult(device => {
        const key = this.deviceKey(device)
        const index = this.devices.findIndex(item => this.deviceKey(item) === key)
        if (index >= 0) this.devices.splice(index, 1, device)
        else this.devices.push(device)
        this.devices.sort((a, b) => b.rssi - a.rssi)
      })
      onScanFinish(() => { this.scanning = false; this.log(this.t.scanDone) })
      onConnectState(event => {
        this.connectionState = event.state
        this.connected = event.state === 'connected'
        if (event.state !== 'connected') this.ready = false
        this.log(`rwfit:connectState ${event.state}${event.reason ? ` (${event.reason})` : ''}`)
      })
      onFunctionMenu(menu => {
        this.connected = true
        this.ready = true
        this.connectionState = 'connected'
        this.log(this.t.functionReady)
        this.resultText = JSON.stringify(menu.raw)
      })
    },
    toggleLanguage() {
      this.locale = this.locale === 'zh' ? 'en' : 'zh'
      uni.setStorageSync('rwfit-demo-locale', this.locale)
    },
    scan() {
      this.devices = []
      this.scanning = true
      this.call(startScan)
    },
    connectDevice(device) {
      this.call(stopScan)
      this.savedDevice = device
      uni.setStorageSync('rwfit-saved-device', device)
      this.call(connect, { device })
    },
    reconnectDevice() {
      if (!this.savedDevice) return this.scan()
      this.call(reconnect, { device: this.savedDevice })
    },
    disconnectDevice() { this.call(disconnect) },
    readPower() { this.call(getPower, null, power => { this.resultText = `${power}%` }) },
    readFirmware() { this.call(getFirmwareVersion, null, info => { this.resultText = JSON.stringify(info) }) },
    readFunctions() { this.call(getFunctionList, null, result => { this.resultText = JSON.stringify(result.supportMenu) }) },
    deviceKey(device) { return device.uuid || device.deviceId || device.mac },
    log(message) {
      const now = new Date().toLocaleTimeString()
      this.logs.unshift(`[${now}] ${message}`)
      if (this.logs.length > 80) this.logs.length = 80
    }
  }
}
</script>

<style scoped>
.page { padding: 32rpx; }
.hero { display: flex; align-items: center; justify-content: space-between; padding: 28rpx 10rpx 36rpx; }
.eyebrow { display: block; color: #087d70; font-size: 22rpx; letter-spacing: 4rpx; font-weight: 700; }
.title { display: block; margin-top: 8rpx; font-size: 54rpx; font-weight: 700; }
.language { width: auto; margin: 0; color: #087d70; background: transparent; font-size: 28rpx; }
.language::after { border: 0; }
.status { margin-bottom: 24rpx; padding: 24rpx; border-radius: 22rpx; color: #665c22; background: #fff9d9; }
.status-ready { color: #205c2b; background: #e8f5e9; }
.card { margin-bottom: 24rpx; padding: 30rpx; border-radius: 26rpx; background: #fff; box-shadow: 0 8rpx 28rpx rgba(27, 70, 63, .06); }
.section-title { display: block; margin-bottom: 18rpx; font-size: 32rpx; font-weight: 700; }
.muted { display: block; margin-top: 8rpx; color: #687471; font-size: 25rpx; word-break: break-all; }
.actions { display: flex; flex-wrap: wrap; gap: 16rpx; margin-top: 24rpx; }
.actions button { width: auto; min-width: 190rpx; margin: 0; color: #087d70; border: 1px solid #9bb8b3; background: #fff; font-size: 27rpx; }
.actions .primary { color: #fff; border-color: #087d70; background: #087d70; }
.device { display: flex; align-items: center; justify-content: space-between; padding: 22rpx 0; border-top: 1px solid #edf2f1; }
.device-name { display: block; font-size: 29rpx; font-weight: 600; }
.rssi { color: #687471; font-size: 24rpx; }
.result { display: block; margin-top: 24rpx; padding: 20rpx; border-radius: 16rpx; color: #34423f; background: #f5f8f7; font-size: 24rpx; word-break: break-all; }
.log-head { display: flex; justify-content: space-between; }
.clear { color: #087d70; font-size: 25rpx; }
.log-line { display: block; padding: 8rpx 0; color: #4a5754; font-family: Menlo, monospace; font-size: 22rpx; word-break: break-all; }
</style>
