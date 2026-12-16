# RWFIT BLE UTS 插件接入指南

## 1. 安装

使用 HBuilderX 5.15 或更高版本，将 [rwfit-ble](../uni_modules/rwfit-ble) 整个目录复制到 uni-app 项目的 `uni_modules/` 下。蓝牙通信请用真机测试。

| 平台 | 接入要求 |
| --- | --- |
| Android 8.0+、iOS 15.0+ | 制作并使用自定义基座，更新插件后重新制作 |
| HarmonyOS NEXT API 12+ | 允许应用访问蓝牙 |
| 微信小程序 | 在 [manifest.json](../manifest.json) 的 `mp-weixin.permission` 中填写 `scope.userLocation.desc`，说明扫描用途 |

## 2. 扫描、连接和读取电量

先注册监听，再初始化并扫描。用户选中设备后，将扫描返回的**完整设备对象**传给 `connectRing(device)`。

**收到 `onFunctionMenu` 后再调用业务接口。** `connected` 只表示蓝牙已连接。根据 `menu.raw` 判断设备支持哪些功能。

```js
import {
  initialize, startScan, stopScan, connect, getPower,
  onScanResult, onConnectState, onFunctionMenu, onBatteryChanged
} from '@/uni_modules/rwfit-ble'

const fail = e => console.error(e.errCode, e.errMsg, e.nativeCode)
const showPower = (power, charging) => console.log(power + '%', charging)

onScanResult(device => console.log(device.name, device.batteryStatus, device))
onConnectState(event => console.log(event.state))
onBatteryChanged(({ power, charging }) => showPower(power, charging))
onFunctionMenu(menu => {
  console.log(menu.raw)
  getPower({ success: showPower, fail })
})

export function connectRing(device) {
  stopScan({ success: () => connect({ device, fail }), fail })
}

initialize({ success: () => startScan({ fail }), fail })
```

| 场景 | 返回值 |
| --- | --- |
| 扫描 `onScanResult` | `batteryStatus` 为 0 未充电、1 充电中、2 已充满、-1 未提供 |
| 主动查询 `getPower` | `success(power, charging)`，电量为 0–100，充电标志为布尔值 |
| 实时推送 `onBatteryChanged` | 接收一个对象 `{ power, charging }`，可直接刷新界面 |

`charging` 为 `false` 时无法判断是否已充满。重连用 `reconnect({ device })`，断开用 `disconnect({})`。iOS 如需自动重连，绑定后调用 `iosSetBindedStatus({ isBinded: true })`。

鸿蒙重连先直连，失败后按真实 MAC 扫描。收到 `onFunctionMenu` 后，用 `menu.uuid` 更新本地的 `deviceId` 和 `uuid`。

四端统一调用 `unbind({ success, fail })` 解绑。成功后再清除本地设备信息并重新搜索。iOS 会自动关闭重连。

## 3. 常用操作

命令按需传入 `success`、`fail`、`complete`。事件用 `onXxx(callback)` 注册，离开页面时用对应的 `offXxx()` 取消，例如 `offBatteryChanged()`。

| 功能 | 调用要点 |
| --- | --- |
| 固件信息 | `getFirmwareVersion` 返回设备型号 `deviceClazz`、固件版本 `deviceNo`、客户型号 `customerModel` 等 |
| 设备外观 | 扫描和固件信息都可读取 `deviceForm`、`deviceBodyColor`、`deviceSize`。缺失时为 -1，鸿蒙暂不支持颜色和尺寸读写 |
| 全天监测 | `setTimedHeartRate({ config: { isOpen: true, duration: 60, startHour: 0, startMin: 0, endHour: 23, endMin: 59 } })`。间隔单位为分钟，Android 固定全天 |
| 单项检测 | `startRealtimeMeasure({ metric: 'hr' })` 启动，`onRealtimeData` 接收数值，`stopRealtimeMeasure({ metric: 'hr' })` 停止。一次测一项 |
| 检测结束 | `onRealtimeMeasureComplete` 返回 `{ isSuccess, errorCode }`，`9` 表示本次检测因未佩戴而结束 |
| 历史同步 | 先监听 `onSyncProgress`、`onSyncResult`、`onSyncFinish`、`onSyncError`，再调用 `syncAllHealthData({})`。结束、失败或页面销毁时调用 `removeHealthDataCallback({})` |
| 固件升级 | 确认固件适用型号与 `deviceClazz` 完全一致后调用 `ringOta({ path })`，传入本地文件路径。监听 `onOtaProgress`（0–1）和 `onOtaFinish`（`success`、`code`） |

单项检测的 `metric` 可选 `hr` 心率、`bloodOxy` 血氧、`hrv` 心率变异性、`pressure` 压力、`bloodSugar` 血糖、`bloodPressure` 血压。

## 4. 接口速查

`get/set` 表示分别提供读取和设置方法。完整参数和返回类型见 [接口定义](../uni_modules/rwfit-ble/utssdk/interface.uts)。

| 分组 | 接口 |
| --- | --- |
| 版本与连接 | `getSdkVersion`、`getPluginVersion`、`onScanFinish`、`isConnected`、`getFunctionList`、`unbind` |
| 设备设置 | `setUserInfo`、`setTimeFormat`、`setRingBtName`、`get/setCustomerModel`、`get/setDeviceBodyColor`、`get/setDeviceSize` |
| 全天监测 | `get/setTimed` 后接 `HeartRate`、`BloodOxygen`、`HRV`、`Stress`、`BloodSugar`、`BloodPressure`、`BodyTemperature` 或 `PPG` |
| 主动推送 | `onBatteryChanged` 电量、`onCountControl` 计数开关、`onRecordStatus` 录音状态、`onTouchEvent` 触摸与跌落、`onRealtimeData` 赞念计数（`dataType = 10`） |
| 运动 | `getWorkoutState`、`controlWorkout`、`setWorkoutRealtimeEnabled`、`onWorkoutRealtimeData`、`getWorkoutReports` |
| 提醒与校准 | `get/setHeartRateAlert`、`get/setBloodOxygenAlert`、`onHealthAlert`、`startHeartRateCalibration`、`onHeartRateCalibration` |
| 闹钟与计数 | `get/setAlarm`、`deleteAllAlarm`、`get/setFallDetect`、`get/setMuslimCountEnabled`、`get/setCountReminderInterval` |
| 屏幕与佩戴 | `get/setRaiseBrightScreen`、`get/setBrightScreenTime`、`get/setBrightScreenSleepTime`、`get/setRingLedLevel`、`getRingWearDir`、`setRingWearHand` |
| 震动 | `get/setVibrationCount`、`get/setVibrationInterval`、`get/setAlarmVibrationDuration` |
| 设备控制 | `findDevice`、`powerOff`、`factoryReset`、`controlPhoto`、`get/setVideoHid`、`createOrRemoveBond` |
| 通话与通知 | `controlPhone`、`onCallControl`、`pushMessage`、`get/setNotificationSwitch`，依平台和设备能力使用 |
| 原始传感器 | `controlSensorRaw`、`getSensorRawHistory`、`onSensorRawData`、`onSensorRawStopped` |

## 5. SDK 日志

- Android、iOS、鸿蒙用 `getSdkLogPath({ success, fail })` 获取日志目录。
- `setLogEnable({ enabled: false })` 在 Android 和鸿蒙上可关闭 SDK 日志。当前 iOS SDK 仅关闭控制台打印，日志文件仍会写入。
- 微信小程序用 `onSdkLog(({ timestamp, type, message }) => {})` 接收日志，调用 `offSdkLog()` 停止监听。

## 6. 错误处理

`fail` 返回 `errCode`、`errMsg` 和可选的 `nativeCode`。
无返回值的操作成功时，`complete` 收到 `{}`。请用 `success` 和 `fail` 判断操作结果。

| 错误码 | 处理建议 |
| --- | --- |
| 9201001 | 先调用 `initialize` |
| 9201002 / 9201003 | 开启蓝牙 / 检查授权 |
| 9201004 | 检查参数 |
| 9201005 | 检查连接并等待 `onFunctionMenu` |
| 9201006 | 操作超时，检查连接后重试 |
| 9201007 | 平台或设备不支持该操作 |
| 9201099 | 查看 `errMsg` 和 `nativeCode` |

---

## UTS 插件修订记录

**v0.0.3_20261212** (2026.12.16)

- Android、iOS、鸿蒙新增日志开关 `setLogEnable` 和日志目录查询 `getSdkLogPath`
- 微信小程序新增日志监听 `onSdkLog` 和取消监听 `offSdkLog`
- Demo 新增日志分享功能，Android 和 iOS 分享 ZIP，鸿蒙分享最新日志文件
