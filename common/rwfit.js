import {
  initialize, getSdkVersion, getPluginVersion, startScan, stopScan, connect, reconnect, disconnect, isConnected,
  getPower, getFirmwareVersion, getFunctionList, unbind, iosSetBindedStatus,
  getDeviceBodyColor, setDeviceBodyColor, getDeviceSize, setDeviceSize, getCustomerModel, setCustomerModel,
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
  onBatteryChanged, onCountControl, onRecordStatus,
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
  getDeviceBodyColor, setDeviceBodyColor, getDeviceSize, setDeviceSize, getCustomerModel, setCustomerModel,
  ringOta, getPower, getFirmwareVersion, getFunctionList
}

const storedDevice = uni.getStorageSync('rwfit-saved-device') || null
// An older iOS scan could persist an invalid UUID before connect rejected it.
// Keep the search entry available until a successful bind replaces that record.
const savedDevice = storedDevice && /^Optional\(.*\)$/.test(storedDevice.uuid) ? null : storedDevice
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
let deviceReadyTimeout = 15000
// #ifdef APP-HARMONY
// Allow for direct connection, one MAC scan, the new link and its function menu.
deviceReadyTimeout = 60000
// #endif
let eventsBound = false
let batteryPushVersion = 0
let initPromise = null
let unbinding = false
let syncResolve = null
let syncReject = null
// Per-type record buffers for the health types received during the current
// sync session; see onSyncResult for why these need to be merged rather than
// overwritten outright. Reset at the start of each syncHealth() call.
let pendingHealthBatches = {}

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

function isIosApp() {
  // APP-IOS is not a valid conditional target in ordinary uni-app JavaScript;
  // APP-PLUS contains both Android and iOS, so distinguish them at runtime.
  // #ifdef APP-PLUS
  return typeof plus !== 'undefined' && plus.os != null && plus.os.name === 'iOS'
  // #endif
  // #ifndef APP-PLUS
  return false
  // #endif
}

// iOS-only: DHBleCentralManager keeps its own auto-reconnect loop and only runs
// it while binded=true. Other platforms reconnect explicitly via reconnect().
function setIosBindedStatus(isBinded) {
  if (!isIosApp()) return Promise.resolve()
  return invoke(iosSetBindedStatus, { isBinded }).catch(error => {
    if (Number(error && error.errCode) !== 9201007) throw error
  })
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
    console.log(`[RWFIT][iOS][callback][business] connectState state=${event.state} uuid=${event.uuid || ''} reason=${event.reason || ''}`)
    state.connectionState = event.state
    state.connected = event.state === 'connected'
    if (!state.connected) state.ready = false
    log(`rwfit:connectState ${event.state}${event.reason ? ` (${event.reason})` : ''}`)
  })
  onFunctionMenu(menu => {
    // A late menu must not recreate a removed binding or restart iOS auto-reconnect.
    if (unbinding || !state.boundDevice) return
    console.log(`[RWFIT][iOS][callback][business] functionMenu uuid=${menu.uuid || ''}`)
    state.connected = true
    state.ready = true
    state.connectionState = 'connected'
    state.functionMenu = menu.raw
    state.boundDevice = { ...(state.boundDevice || {}), name: menu.name, mac: menu.mac, uuid: menu.uuid, supportMenu: menu.raw }
    // #ifdef APP-HARMONY
    if (menu.uuid) state.boundDevice.deviceId = menu.uuid
    // #endif
    uni.setStorageSync('rwfit-saved-device', state.boundDevice)
    // Persisted locally: on iOS this is the point where the native SDK should
    // resume auto-reconnecting after the app is relaunched.
    setIosBindedStatus(true)
      .then(() => console.log(`[RWFIT][iOS][callback][business] binded UUID persisted=${menu.uuid || ''}`))
      .catch(error => log(`rwfit:iosSetBindedStatus ${error && error.errMsg}`))
    log('rwfit:functionMenu ready')
  })
  onBatteryChanged(({ power, charging }) => {
    if (!state.connected || !state.boundDevice) return
    batteryPushVersion++
    if (state.boundDevice.power === power && state.boundDevice.charging === charging) return
    state.boundDevice = { ...state.boundDevice, power, charging }
    uni.setStorageSync('rwfit-saved-device', state.boundDevice)
    notify()
  })
  onCountControl(armed => log(`rwfit:countControl armed=${armed}`))
  onRecordStatus(event => log(`rwfit:recordStatus recording=${event.recording}`))
  onRealtimeData(data => {
    const byType = { 1: 'hr', 3: 'bo', 4: 'bp', 8: 'pressure', 9: 'bloodSugar', 10: 'muslimCount', 13: 'hrv' }
    const type = byType[data.dataType] || state.measuringType
    if (type) state.realtime[type] = { ...data, receivedAt: Date.now() }
    notify()
  })
  onRealtimeMeasureComplete(({ isSuccess, errorCode }) => {
    state.measuringType = ''
    log(`rwfit:realtimeMeasureComplete isSuccess=${isSuccess} errorCode=${errorCode}`)
  })
  onWorkoutRealtimeData(data => { state.workoutRealtime = data; notify() })
  onSyncProgress(progress => { state.healthSyncProgress = Number(progress); notify() })
  onSyncResult(result => {
    if (!state.healthSyncing || !state.boundDevice) return
    // Android/HarmonyOS deliver each health type exactly once per sync, so
    // overwriting state.health[type] is safe there. iOS's startDataSyncing
    // instead streams mixed-type batches through one callback and this
    // bridge emits a separate syncResult per batch per type - a second
    // batch for the same type (e.g. "step") would otherwise wipe out the
    // first one's days instead of adding to them. Merge-by-record-key within
    // the current sync session so multi-batch platforms accumulate correctly
    // while single-shot platforms are unaffected (nothing to merge with).
    const incoming = Array.isArray(result.data) ? result.data : []
    const pending = pendingHealthBatches[result.type] || (pendingHealthBatches[result.type] = new Map())
    incoming.forEach(record => {
      const key = record && (record.date || record.time || record.timestamp || record.timestampSec)
      if (key == null) { pending.set(Symbol(), record); return }
      pending.set(key, record)
    })
    state.health[result.type] = Array.from(pending.values())
    uni.setStorageSync('rwfit-health-data', state.health)
    notify()
  })
  onSyncFinish(() => {
    if (!state.healthSyncing || !state.boundDevice) return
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
    console.log(`[RWFIT][sync][error] ${JSON.stringify(error)}`)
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
  console.log(`[RWFIT][iOS][callback][business] initialize requested savedUuid=${state.boundDevice && state.boundDevice.uuid ? state.boundDevice.uuid : ''}`)
  initPromise = invoke(initialize).then(() => {
    state.initialized = true
    console.log('[RWFIT][iOS][callback][business] initialize success')
    log('RWFIT SDK initialized')
    return Promise.all([
      invoke(getSdkVersion).then(value => { state.sdkVersion = value }),
      invoke(getPluginVersion).then(value => { state.pluginVersion = value }),
      invoke(isConnected).then(value => {
        console.log(`[RWFIT][iOS][callback][business] nativeConnected=${value}`)
      })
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
  const previous = state.boundDevice
  state.boundDevice = device
  // onFunctionMenu persists the confirmed device, including the scan metadata.
  notify()
  try {
    return await invoke(connect, { device })
  } catch (error) {
    if (state.boundDevice === device) { state.boundDevice = previous; notify() }
    throw error
  }
}

async function requestReconnect() {
  await ensureInitialized()
  return invoke(reconnect, state.boundDevice ? { device: state.boundDevice } : {})
}

function waitForDeviceReady(timeoutMs = deviceReadyTimeout, reconnectIfNeeded = false) {
  if (state.ready) return
  return new Promise((resolve, reject) => {
    let timer = null
    // #ifdef APP-HARMONY
    let started = state.connected || state.connectionState === 'connecting'
    // #endif
    const listener = next => {
      if (next.ready) { cleanup(); resolve() }
      else if (next.connectionState === 'failed') { cleanup(); reject(new Error('RWFIT device connection failed')) }
      // #ifdef APP-HARMONY
      else if (next.connectionState === 'connecting' || next.connected) started = true
      else if (started && next.connectionState === 'disconnected') { cleanup(); reject(new Error('RWFIT device disconnected')) }
      // #endif
    }
    const cleanup = () => {
      if (timer) clearTimeout(timer)
      const index = listeners.indexOf(listener)
      if (index >= 0) listeners.splice(index, 1)
    }
    listeners.push(listener)
    timer = setTimeout(() => { cleanup(); reject(new Error('RWFIT device readiness timed out')) }, timeoutMs)
    if (reconnectIfNeeded && !state.connected) requestReconnect().catch(error => { cleanup(); reject(error) })
  })
}

export async function reconnectDevice() {
  if (!state.boundDevice) throw new Error('No RWFIT device is bound')
  // #ifdef APP-HARMONY
  // Subscribe before requesting the connection, since scan errors can be synchronous.
  return waitForDeviceReady(deviceReadyTimeout, true)
  // #endif
  await requestReconnect()
  // iOS native SDK owns its auto-reconnect lifecycle. Submitting reconnect is
  // sufficient here; the UI continues to follow native state events.
  if (isIosApp()) return
  // Android and WeChat only complete the Demo reconnect flow after
  // the function-menu callback marks the device ready.
  return waitForDeviceReady()
}

export async function ensureDeviceReady(timeoutMs = deviceReadyTimeout) {
  if (!state.boundDevice) throw new Error('No RWFIT device is bound')
  if (state.ready) return
  return waitForDeviceReady(timeoutMs, true)
}

export async function disconnectDevice() { return invoke(disconnect) }

export async function unbindDevice() {
  if (unbinding) return
  unbinding = true
  try {
    // Each adapter closes the link. iOS also disables its native auto-reconnect.
    await invoke(unbind)
    state.boundDevice = null; state.functionMenu = null; state.devices = []
    state.connectionState = 'disconnected'; state.connected = false; state.ready = false
    state.health = {}; state.lastHealthSyncAt = 0; state.healthSyncProgress = 0
    state.healthSyncing = false; pendingHealthBatches = {}
    if (syncReject) syncReject(new Error('Device unbound'))
    syncResolve = null; syncReject = null
    state.realtime = {}; state.measuringType = ''; state.rawPackets = []
    state.workoutReports = []
    state.workoutState = { sportType: 0, controlType: -1 }
    state.workoutRealtime = { duration: 0, steps: 0, distance: 0, calorie: 0, heartRate: 0 }
    uni.removeStorageSync('rwfit-saved-device')
    uni.removeStorageSync('rwfit-health-data')
    uni.removeStorageSync('rwfit-workout-reports')
    notify()
  } finally { unbinding = false }
}

export function syncHealth() {
  if (state.healthSyncing) return Promise.reject(new Error('sync in progress'))
  state.healthSyncing = true; state.healthSyncProgress = 0; pendingHealthBatches = {}; notify()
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
  const device = state.boundDevice
  const reports = await invoke(getWorkoutReports)
  if (!isCurrentDevice(device)) return []
  state.workoutReports = reports
  uni.setStorageSync('rwfit-workout-reports', reports)
  notify(); return reports
}

export function enableWorkoutRealtime(enabled) { return invoke(setWorkoutRealtimeEnabled, { enabled }) }

function isCurrentDevice(device) {
  const current = state.boundDevice
  return state.ready && device && current &&
    (current.uuid || current.deviceId || current.mac) === (device.uuid || device.deviceId || device.mac)
}

export async function refreshDeviceInfo() {
  const device = state.boundDevice
  const version = batteryPushVersion
  const readPower = options => getPower({
    ...options,
    success: (power, charging) => options.success({ power, charging })
  })
  const [battery, firmware, functions] = await Promise.all([invoke(readPower), invoke(getFirmwareVersion), invoke(getFunctionList)])
  if (!isCurrentDevice(device)) return state.boundDevice
  // A push can arrive while the firmware or function list is still loading.
  const powerUpdate = version === batteryPushVersion ? battery : {}
  state.functionMenu = functions.supportMenu
  state.boundDevice = { ...state.boundDevice, ...powerUpdate, firmware, supportMenu: functions.supportMenu }
  uni.setStorageSync('rwfit-saved-device', state.boundDevice)
  notify(); return state.boundDevice
}

const deviceSettings = {
  customerModel: { get: getCustomerModel, set: setCustomerModel, param: 'model' },
  deviceBodyColor: { get: getDeviceBodyColor, set: setDeviceBodyColor, param: 'color' },
  deviceSize: { get: getDeviceSize, set: setDeviceSize, param: 'size' }
}

export async function updateDeviceSetting(key, value) {
  const setting = deviceSettings[key]
  const device = state.boundDevice
  if (!device || !state.ready) return
  if (value !== undefined) await invoke(setting.set, { [setting.param]: value })
  const actual = await invoke(setting.get)
  if (!isCurrentDevice(device)) return
  const current = state.boundDevice
  state.boundDevice = { ...current, firmware: { ...current.firmware, [key]: actual } }
  uni.setStorageSync('rwfit-saved-device', state.boundDevice)
  notify()
}
