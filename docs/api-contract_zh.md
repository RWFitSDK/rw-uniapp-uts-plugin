# RWFIT BLE UTS API 契约

本文记录 `rwfit-ble` `0.2.0` 的四端公共契约。Flutter 插件是方法名、字段名、
单位和返回格式的基准；Android、iOS、HarmonyOS NEXT 和微信小程序原生 SDK
的 Bean、Model 与枚举不会泄漏到业务层。

## 调用约定

所有异步方法统一使用 callback options：

```ts
{
  success?: (result) => void
  fail?: (error: RwfitFail) => void
  complete?: (result: any | null) => void
}
```

无返回值的方法成功时调用 `success()` 与 `complete(null)`；有返回值时两个回调
收到同一个标准化值。失败时 `fail` 与 `complete` 收到同一个 `RwfitFail`。

`interface.uts` 为 123 个公开函数逐一声明函数类型；四个平台的实现均以
`export const 方法名: 函数类型` 绑定到同一契约。`any` 只允许出现在平台内部的
原生 SDK 兼容辅助函数中，不能出现在公开函数签名中。

`initialize` 会触发各平台的蓝牙初始化及系统授权：Android 和 HarmonyOS 主动
请求运行时权限，iOS 由 CoreBluetooth 在首次初始化时显示系统授权，微信小程序
调用 `wx.openBluetoothAdapter`。`startScan` 会在 Android、iOS 和 HarmonyOS
再次校验权限；权限被拒绝统一返回 `9201003`。用户禁止系统再次询问后，应用只能
引导其到系统设置恢复权限。

除版本查询、`isConnected` 和事件注册外，命令必须先完成 `initialize`；否则返回
`9201001`。设备业务命令还必须等到 `onFunctionMenu`，否则返回 `9201005`。

## 方法分组

| 分组 | 方法 |
| --- | --- |
| 初始化与连接 | `initialize`、`getSdkVersion`、`getPluginVersion`、`startScan`、`stopScan`、`connect`、`reconnect`、`disconnect`、`isConnected`、`iosSetBindedStatus` |
| 基础信息 | `getPower`、`getFirmwareVersion`、`getFunctionList`、`setUserInfo`、`setTimeFormat`、`setRingBtName` |
| 定时健康监测 | `get/setTimedHeartRate`、`BloodOxygen`、`HRV`、`Stress`、`BloodSugar`、`BloodPressure`、`BodyTemperature`、`PPG` |
| 实时健康监测 | `startRealtimeMeasure`、`stopRealtimeMeasure` |
| 健康历史同步 | `syncAllHealthData`、`removeHealthDataCallback` |
| 运动 | `getWorkoutState`、`controlWorkout`、`setWorkoutRealtimeEnabled`、`getWorkoutReports` |
| 设备控制 | `findDevice`、`powerOff`、`factoryReset`、`controlPhoto`、`controlPhone`、`unbind` |
| 提醒与校准 | `get/setHeartRateAlert`、`get/setBloodOxygenAlert`、`startHeartRateCalibration`、`get/setFallDetect`、`get/setCountReminderInterval` |
| 赞念计数 | `getMuslimCountEnabled`、`setMuslimCountEnabled` |
| 闹钟 | `getAlarm`、`setAlarm`、`deleteAllAlarm` |
| 屏幕与佩戴 | `get/setRaiseBrightScreen`、`get/setBrightScreenTime`、`get/setBrightScreenSleepTime`、`get/setRingLedLevel`、`get/setVideoHid`、`createOrRemoveBond`、`getRingWearDir`、`setRingWearHand` |
| 震动 | `get/setVibrationCount`、`get/setAlarmVibrationDuration`、`get/setVibrationInterval` |
| 原始传感器 | `controlSensorRaw`、`getSensorRawHistory` |
| 消息通知 | `pushMessage`、`setNotificationSwitch`、`getNotificationSwitch` |
| OTA | `ringOta` |

某个平台或设备确实不具备某项能力时，适配器统一返回 `9201007`，不得以成功、
空对象或 `false` 冒充已执行。当前包括 Android 的 `iosSetBindedStatus`、通知开关，
以及 iOS 的 `controlPhone`、`pushMessage`、`createOrRemoveBond`。

## Flutter 字段名对齐

UTS 的 callback options 只改变异步调用方式，业务参数仍沿用 Flutter 命名：
`intervalMs`、`intervalMinutes`、`timeSecond`、`hidOpen`、`duration`。实时测量项为
`hr`、`bloodOxy`、`hrv`、`pressure`、`bloodSugar`、`bloodPressure`；消息推送与
通知开关对象分别放在 `message`、`switches` 字段中。

调用方可直接使用 `RWFIT_REALTIME_METRICS` 和 `RWFIT_SENSOR_RAW_SELECTION`，避免
在业务代码里重复维护实时测量字符串和传感器组合值。事件采用明确的 `on*/off*`
注册函数，不对外暴露事件名字符串常量。

Flutter 的入口校验也保持一致：运动类型为 `7..161`、控制值为 `1..4`，报警
阈值为 `0..254`，震动间隔为 `100..1000 ms`，计数提醒仅接受
`0/30/60/90/120` 分钟，原始传感器仅接受 `RWFIT_SENSOR_RAW_SELECTION` 中的组合。
非法参数四端统一返回 `9201004`。

## 持续事件

每个 `on*` 都有对应 `off*`。全局管理器可以在应用生命周期内只注册一次；页面
直接注册时，应在销毁时取消。平台 SDK 暴露取消订阅或 callback dispose 能力时，
`off*` 必须同时释放原生订阅，不能只清空 UTS 回调引用。

| 注册/取消 | 数据 |
| --- | --- |
| `on/offScanResult` | `BleDevice` |
| `on/offScanFinish` | 无 |
| `on/offConnectState` | `ConnectStateEvent` |
| `on/offFunctionMenu` | `FunctionMenu`；四端统一的设备就绪信号 |
| `on/offRealtimeData` | `RealtimeData` |
| `on/offRealtimeMeasureComplete` | 无 |
| `on/offWorkoutRealtimeData` | `WorkoutRealtimeData` |
| `on/offSyncProgress` | `number`，0–100 |
| `on/offSyncResult` | `SyncResult` |
| `on/offSyncFinish`、`on/offSyncError` | 完成或错误 |
| `on/offOtaProgress`、`on/offOtaFinish` | 进度与 `OtaResult` |
| `on/offTouchEvent`、`on/offCallControl` | 戒指触摸/通话控制 |
| `on/offHealthAlert`、`on/offHeartRateCalibration` | 健康报警/校准结果 |
| `on/offSensorRawData`、`on/offSensorRawStopped` | 原始传感器包/停止原因 |

健康同步的四组 `offSync*` 只取消对应的 UTS 事件接收，不等同于释放原生健康同步
callback。同步完成、失败或页面销毁且不再需要同步时，调用方还应调用一次
`removeHealthDataCallback`。再次同步前无需重复注册 `onSync*`；页面长期复用这些
监听器时，可在页面最终销毁时统一执行 `offSync*`。

## 主要公共模型

- `BleDevice`：`name`、`mac`、`rssi`，可选 `uuid`、`deviceId`、`systemConnected`。
- `FirmwareInfo`：`deviceClazz` 为设备型号，`deviceNo` 为固件版本（沿用 Android
  SDK 的历史字段名），`uiVersion` 为 UI/资源版本。
- `TimedConfig`：`isOpen`、`duration` 与起止小时/分钟。
- `RealtimeData`：`dataType`、`dataValue`、可选 `diastolic`、`time`。
- `SyncResult`：`type` 和标准化日数据数组 `data`。当 `type='step'` 时，
  `totalCalorie` 与明细 `calorie` 已由四端原生 SDK 统一按
  `floor(协议原始值 / 10)` 转换，UTS 层直接透传，不重复缩放。
- `WorkoutState`：`sportType`、`controlType`；控制值 `1/2/3/4` 分别表示开始、
  继续、暂停、结束。
- `WorkoutRealtimeData` 与 `WorkoutReport`：`calorie` 四端统一为整数 cal，等价于
  `floor(WORKOUT 协议原始值 / 10)`。各原生 SDK 的当前换算位置不同，UTS 适配器
  会按内置 SDK 版本补齐换算，但不会重复除以 10。
- `WorkoutReport`：统一的起止时间、步数、距离、热量、心率、配速及明细数组。
- `Alarm`：`alarmId`、`startHour`、`startMin`、`isOpen`、`repeats`。
- `SensorRawPacket`：标准化的 PPG、ACC、Red、IR 与睡眠原始数组。

完整类型定义以 `uni_modules/rwfit-ble/utssdk/interface.uts` 为准。

全天健康监测必须完整透传 `TimedConfig` 的六个字段：开关、间隔和起止小时/分钟；
读取时也必须返回原生 SDK/设备实际值，不得硬编码成 `00:00–23:59`。

## 就绪时序

`onConnectState({ state: 'connected' })` 只代表 BLE 链路已建立。收到
`onFunctionMenu` 后才调用电量、固件、设置、同步等业务指令。

`connect`/`reconnect` 的 `success` 表示连接请求已被适配器接受，不表示设备已经
ready。最终连接结果看 `onConnectState`，业务就绪看 `onFunctionMenu`。

```js
onFunctionMenu(menu => {
  getPower({ success: power => console.log(`${power}%`) })
})
```

## 错误码

| `errCode` | 含义 |
| --- | --- |
| `9201001` | SDK 未初始化 |
| `9201002` | 蓝牙不可用 |
| `9201003` | 权限被拒绝 |
| `9201004` | 参数无效 |
| `9201005` | 设备未连接或未就绪 |
| `9201006` | 原生 SDK 或小程序命令队列明确报告超时 |
| `9201007` | 当前平台或设备不支持 |
| `9201099` | 原生 SDK 错误 |

错误固定包含 `errCode`、`errMsg`；底层数字错误码保存在可选 `nativeCode`。
