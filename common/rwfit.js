import {
  initialize, getSdkVersion, getPluginVersion, startScan, stopScan, connect, reconnect, disconnect,
  getPower, getFirmwareVersion, getFunctionList, unbind,
  getTimedHeartRate, getTimedBloodOxygen, getTimedHRV, getTimedStress, getTimedBloodSugar,
  getTimedBloodPressure, getTimedBodyTemperature, getTimedPPG,
  setTimedHeartRate, setTimedBloodOxygen, setTimedHRV, setTimedStress, setTimedBloodSugar,
  setTimedBloodPressure, setTimedBodyTemperature, setTimedPPG,
  startRealtimeMeasure, stopRealtimeMeasure, syncAllHealthData, removeHealthDataCallback,
  getWorkoutState, controlWorkout, setWorkoutRealtimeEnabled, getWorkoutReports,
  findDevice, powerOff, factoryReset, controlPhoto,
  getMuslimCountEnabled, setMuslimCountEnabled,
  getHeartRateAlert, setHeartRateAlert, getBloodOxygenAlert, setBloodOxygenAlert,
  getVibrationInterval, setVibrationInterval, getFallDetect, setFallDetect,
  getCountReminderInterval, setCountReminderInterval, startHeartRateCalibration,
  getAlarm, setAlarm, deleteAllAlarm, getRaiseBrightScreen, setRaiseBrightScreen,
  getBrightScreenTime, setBrightScreenTime, getBrightScreenSleepTime, setBrightScreenSleepTime,
  getRingLedLevel, setRingLedLevel, getVideoHid, setVideoHid, getRingWearDir, setRingWearHand,
  getVibrationCount, setVibrationCount, getAlarmVibrationDuration, setAlarmVibrationDuration,
  controlSensorRaw, getSensorRawHistory, ringOta,
  onScanResult, onScanFinish, onConnectState, onFunctionMenu,
  onRealtimeData, onRealtimeMeasureComplete, onWorkoutRealtimeData,
  onSyncProgress, onSyncResult, onSyncFinish, onSyncError,
  onOtaProgress, onOtaFinish, onTouchEvent, onCallControl, onHealthAlert,
  onHeartRateCalibration, onSensorRawData, onSensorRawStopped
} from '@/uni_modules/rwfit-ble'

export const api = {
  getTimedHeartRate, getTimedBloodOxygen, getTimedHRV, getTimedStress, getTimedBloodSugar,
  getTimedBloodPressure, getTimedBodyTemperature, getTimedPPG,
  setTimedHeartRate, setTimedBloodOxygen, setTimedHRV, setTimedStress, setTimedBloodSugar,
  setTimedBloodPressure, setTimedBodyTemperature, setTimedPPG,
  startRealtimeMeasure, stopRealtimeMeasure, getWorkoutState, controlWorkout,
  setWorkoutRealtimeEnabled, getWorkoutReports, findDevice, powerOff, factoryReset, controlPhoto,
  getMuslimCountEnabled, setMuslimCountEnabled, getHeartRateAlert, setHeartRateAlert,
  getBloodOxygenAlert, setBloodOxygenAlert, getVibrationInterval, setVibrationInterval,
  getFallDetect, setFallDetect, getCountReminderInterval, setCountReminderInterval,
  startHeartRateCalibration, getAlarm, setAlarm, deleteAllAlarm, getRaiseBrightScreen,
  setRaiseBrightScreen, getBrightScreenTime, setBrightScreenTime, getBrightScreenSleepTime,
  setBrightScreenSleepTime, getRingLedLevel, setRingLedLevel, getVideoHid, setVideoHid,
  getRingWearDir, setRingWearHand, getVibrationCount, setVibrationCount,
  getAlarmVibrationDuration, setAlarmVibrationDuration, controlSensorRaw, getSensorRawHistory,
  ringOta, getPower, getFirmwareVersion, getFunctionList
}

const savedDevice = uni.getStorageSync('rwfit-saved-device') || null
const savedHealth = uni.getStorageSync('rwfit-health-data') || {}
const state = {
  initialized: false,
  sdkVersion: '',
  pluginVersion: '',
  boundDevice: savedDevice,
  connectionState: 'disconnected',
  connected: false,
  ready: false,
  scanning: false,
  devices: [],
  functionMenu: savedDevice && savedDevice.supportMenu ? savedDevice.supportMenu : null,
  health: savedHealth,
  healthSyncing: false,
  healthSyncProgress: 0,
  lastHealthSyncAt: savedDevice && savedDevice.lastHealthSyncAt ? savedDevice.lastHealthSyncAt : 0,
  realtime: {},
  measuringType: '',
  workoutState: { sportType: 0, controlType: -1 },
  workoutRealtime: { duration: 0, steps: 0, distance: 0, calorie: 0, heartRate: 0 },
  workoutReports: uni.getStorageSync('rwfit-workout-reports') || [],
  otaProgress: 0,
  otaResult: null,
  rawPackets: [],
  logs: [],
  error: ''
}

const listeners = []
let eventsBound = false
let initPromise = null
let syncResolve = null
let syncReject = null

export function snapshot() { return state }

export function subscribe(listener) {
  listeners.push(listener)
  listener(state)
  ensureInitialized().catch(() => undefined)
  return () => {
    const index = listeners.indexOf(listener)
    if (index >= 0) listeners.splice(index, 1)
  }
}

function notify() { listeners.slice().forEach(listener => listener(state)) }

function log(message) {
  state.logs.unshift(`[${new Date().toLocaleTimeString()}] ${message}`)
  if (state.logs.length > 80) state.logs.length = 80
  notify()
}

export function invoke(command, payload = {}) {
  return new Promise((resolve, reject) => {
    command({
      ...payload,
      success: result => resolve(result),
      fail: error => {
        state.error = `${error.errCode || ''} ${error.errMsg || error}`.trim()
        log(state.error)
        reject(error)
      }
    })
  })
}

function bindEvents() {
  if (eventsBound) return
  eventsBound = true
  onScanResult(device => {
    const key = device.uuid || device.deviceId || device.mac
    const index = state.devices.findIndex(item => (item.uuid || item.deviceId || item.mac) === key)
    if (index >= 0) state.devices.splice(index, 1, device)
    else state.devices.push(device)
    state.devices.sort((a, b) => Number(b.rssi) - Number(a.rssi))
    notify()
  })
  onScanFinish(() => { state.scanning = false; log('rwfit:scanFinish') })
  onConnectState(event => {
    state.connectionState = event.state
    state.connected = event.state === 'connected'
    if (!state.connected) state.ready = false
    log(`rwfit:connectState ${event.state}${event.reason ? ` (${event.reason})` : ''}`)
  })
  onFunctionMenu(menu => {
    state.connected = true
    state.ready = true
    state.connectionState = 'connected'
    state.functionMenu = menu.raw
    state.boundDevice = { ...(state.boundDevice || {}), name: menu.name, mac: menu.mac, uuid: menu.uuid, supportMenu: menu.raw }
    uni.setStorageSync('rwfit-saved-device', state.boundDevice)
    log('rwfit:functionMenu ready')
  })
  onRealtimeData(data => {
    const byType = { 1: 'hr', 3: 'bo', 4: 'bp', 8: 'pressure', 9: 'bloodSugar', 13: 'hrv' }
    const type = byType[data.dataType] || state.measuringType
    if (type) state.realtime[type] = { ...data, receivedAt: Date.now() }
    notify()
  })
  onRealtimeMeasureComplete(() => { state.measuringType = ''; log('rwfit:realtimeMeasureComplete') })
  onWorkoutRealtimeData(data => { state.workoutRealtime = data; notify() })
  onSyncProgress(progress => { state.healthSyncProgress = Number(progress); notify() })
  onSyncResult(result => {
    state.health[result.type] = result.data
    uni.setStorageSync('rwfit-health-data', state.health)
    notify()
  })
  onSyncFinish(() => {
    state.healthSyncing = false
    state.healthSyncProgress = 100
    state.lastHealthSyncAt = Date.now()
    if (state.boundDevice) {
      state.boundDevice = { ...state.boundDevice, lastHealthSyncAt: state.lastHealthSyncAt }
      uni.setStorageSync('rwfit-saved-device', state.boundDevice)
    }
    const resolve = syncResolve; syncResolve = null; syncReject = null
    log('rwfit:syncFinish')
    if (resolve) resolve(state.health)
  })
  onSyncError(error => {
    state.healthSyncing = false
    const reject = syncReject; syncResolve = null; syncReject = null
    log(`rwfit:syncError ${JSON.stringify(error)}`)
    if (reject) reject(error)
  })
  onOtaProgress(progress => { state.otaProgress = Math.round(Number(progress) <= 1 ? Number(progress) * 100 : Number(progress)); notify() })
  onOtaFinish(result => { state.otaResult = result; notify() })
  onTouchEvent(event => log(`rwfit:touchEvent ${JSON.stringify(event)}`))
  onCallControl(event => log(`rwfit:callControl ${JSON.stringify(event)}`))
  onHealthAlert(event => log(`rwfit:healthAlert ${JSON.stringify(event)}`))
  onHeartRateCalibration(result => log(`rwfit:heartRateCalibration ${JSON.stringify(result)}`))
  onSensorRawData(packet => {
    state.rawPackets.unshift(packet)
    if (state.rawPackets.length > 20) state.rawPackets.length = 20
    notify()
  })
  onSensorRawStopped(event => log(`rwfit:sensorRawStopped ${JSON.stringify(event)}`))
}

export function ensureInitialized() {
  if (state.initialized) return Promise.resolve()
  if (initPromise) return initPromise
  bindEvents()
  initPromise = invoke(initialize).then(() => {
    state.initialized = true
    log('RWFIT SDK initialized')
    return Promise.all([
      invoke(getSdkVersion).then(value => { state.sdkVersion = value }),
      invoke(getPluginVersion).then(value => { state.pluginVersion = value })
    ])
  }).catch(error => {
    initPromise = null
    throw error
  })
  return initPromise
}

export async function scan() {
  await ensureInitialized()
  state.devices = []; state.scanning = true; state.error = ''; notify()
  try {
    return await invoke(startScan)
  } catch (error) {
    state.scanning = false
    notify()
    throw error
  }
}

export async function stop() {
  if (!state.scanning) return
  state.scanning = false; notify()
  return invoke(stopScan)
}

export async function connectDevice(device) {
  await stop().catch(() => undefined)
  state.boundDevice = device
  uni.setStorageSync('rwfit-saved-device', device)
  notify()
  return invoke(connect, { device })
}

export async function reconnectDevice() {
  await ensureInitialized()
  return invoke(reconnect, state.boundDevice ? { device: state.boundDevice } : {})
}

export async function ensureDeviceReady(timeoutMs = 15000) {
  if (!state.boundDevice) throw new Error('No RWFIT device is bound')
  if (state.ready) return
  return new Promise((resolve, reject) => {
    let timer = null
    const listener = next => {
      if (next.ready) { cleanup(); resolve() }
      else if (next.connectionState === 'failed') { cleanup(); reject(new Error('RWFIT device connection failed')) }
    }
    const cleanup = () => {
      if (timer) clearTimeout(timer)
      const index = listeners.indexOf(listener)
      if (index >= 0) listeners.splice(index, 1)
    }
    listeners.push(listener)
    timer = setTimeout(() => { cleanup(); reject(new Error('RWFIT device readiness timed out')) }, timeoutMs)
    if (!state.connected) reconnectDevice().catch(error => { cleanup(); reject(error) })
  })
}

export async function disconnectDevice() { return invoke(disconnect) }

export async function unbindDevice() {
  try { await invoke(unbind) }
  catch (error) {
    if (Number(error && error.errCode) !== 9201007) throw error
    await invoke(disconnect).catch(() => undefined)
  }
  state.boundDevice = null; state.functionMenu = null; state.health = {}; state.connected = false; state.ready = false
  uni.removeStorageSync('rwfit-saved-device'); uni.removeStorageSync('rwfit-health-data'); notify()
}

export function syncHealth() {
  if (state.healthSyncing) return Promise.reject(new Error('sync in progress'))
  state.healthSyncing = true; state.healthSyncProgress = 0; notify()
  return new Promise((resolve, reject) => {
    syncResolve = resolve; syncReject = reject
    invoke(syncAllHealthData).catch(error => {
      state.healthSyncing = false; syncResolve = null; syncReject = null; notify(); reject(error)
    })
  })
}

export function removeSyncCallbacks() { return invoke(removeHealthDataCallback) }

export async function measure(type, metric, enabled) {
  await invoke(enabled ? startRealtimeMeasure : stopRealtimeMeasure, { metric })
  state.measuringType = enabled ? type : ''
  notify()
}

export async function refreshWorkoutState() {
  const result = await invoke(getWorkoutState)
  state.workoutState = result; notify(); return result
}

export async function runWorkout(sportType, controlType) {
  await invoke(controlWorkout, { sportType, controlType })
  state.workoutState = { sportType, controlType }; notify(); return state.workoutState
}

export async function loadWorkoutReports() {
  const reports = await invoke(getWorkoutReports)
  state.workoutReports = reports
  uni.setStorageSync('rwfit-workout-reports', reports)
  notify(); return reports
}

export function enableWorkoutRealtime(enabled) { return invoke(setWorkoutRealtimeEnabled, { enabled }) }

export async function refreshDeviceInfo() {
  const [power, firmware, functions] = await Promise.all([invoke(getPower), invoke(getFirmwareVersion), invoke(getFunctionList)])
  state.functionMenu = functions.supportMenu
  state.boundDevice = { ...(state.boundDevice || {}), power, firmware, supportMenu: functions.supportMenu }
  uni.setStorageSync('rwfit-saved-device', state.boundDevice)
  notify(); return state.boundDevice
}
