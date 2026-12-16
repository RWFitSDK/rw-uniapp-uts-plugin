# RWFIT BLE UTS Plugin

[中文集成指南](../../docs/integration_guide_zh.md)

RWFIT 智能戒指 BLE UTS 插件，通过一套统一 API 适配 Android、iOS、
HarmonyOS NEXT 和微信小程序。插件封装各端原生 SDK，并统一公共字段、单位、
事件、错误码和生命周期语义，业务层无需直接处理平台 Bean、Model 或枚举。

## 平台支持

| 平台 | 最低环境 | 集成方式 |
| --- | --- | --- |
| Android | Android 8.0 / API 26 | 插件内置原生 AAR |
| iOS | iOS 15.0 | 插件内置 `DHBleSDK.xcframework` |
| HarmonyOS NEXT | API 12 | 插件内置 `rw_ble_sdk.har` |
| 微信小程序 | HBuilderX 5.15 编译工具链 | 插件内置微信 BLE SDK |

iOS XCFramework 同时包含真机 `arm64` 和模拟器 `arm64`/`x86_64` 切片，支持在
iOS 模拟器中构建和运行；扫描和设备通信仍需使用真机验证。

## 核心能力

- 初始化、扫描、连接、重连及连接状态
- 电量、固件、用户资料、时间格式及设备功能表
- 定时/实时健康检测与历史健康数据同步
- 多运动控制、实时运动数据及历史报告
- 闹钟、屏幕、佩戴方向、震动、跌落和计数提醒
- PPG、ACC、Red、IR 与睡眠原始传感器数据
- 触摸、拍照、音乐、通话、健康报警及校准事件
- 消息通知、固件文件传输和 OTA 升级
- 所有持续事件均提供对应的 `on*` / `off*` 接口

实际支持能力由戒指固件动态决定。收到设备功能表后，应根据 `menu.raw` 隐藏或
禁用当前设备不支持的功能。

## 安装

将 `rwfit-ble` 放入项目的 `uni_modules` 目录：

```text
your-project/
└── uni_modules/
    └── rwfit-ble/
```

Android 和 iOS 集成了原生依赖，请按 HBuilderX 提示制作并使用 UTS 自定义基座。
应用签名、证书、描述文件、私钥及密码由接入方自行配置，不应放入插件目录。

`initialize` 会主动触发平台蓝牙授权，`startScan` 会再次检查权限作为兜底。用户
已经拒绝并禁止再次询问时，需要引导其前往系统设置重新授权；微信小程序的系统
蓝牙授权应使用真机调试验证。

微信小程序宿主还需在 `manifest.json` 的 `mp-weixin` 节点声明授权用途：

```json
"permission": {
  "scope.userLocation": {
    "desc": "部分手机系统需要定位权限才能扫描附近的蓝牙设备"
  }
}
```

`scope.bluetooth` 由插件通过 `wx.authorize` 申请，不能写入微信
`app.json.permission`。插件默认只申请蓝牙权限；仅当微信扫描接口明确返回定位
权限错误时，才申请定位权限并自动重试一次扫描。

## 快速接入

持续事件应在扫描、连接前注册：

```js
import {
  initialize,
  startScan,
  connect,
  getPower,
  onScanResult,
  onConnectState,
  onFunctionMenu
} from '@/uni_modules/rwfit-ble'

onScanResult(device => {
  console.log('发现设备', device.name, device.batteryStatus, device.deviceBodyColor)
  // 用户选择设备后，将完整 device 对象传给 connect。
})

onConnectState(event => {
  console.log('连接状态', event.state)
})

onFunctionMenu(menu => {
  // onFunctionMenu 是四端统一的设备就绪信号。
  console.log('设备能力', menu.raw)
  getPower({
    success: (power, charging) => console.log(`${power}%`, charging),
    fail: error => console.error(error.errCode, error.errMsg)
  })
})

initialize({
  success: () => startScan({
    fail: error => console.error(error.errCode, error.errMsg, error.nativeCode)
  }),
  fail: error => console.error(error.errCode, error.errMsg)
})

export function connectRing(device) {
  connect({ device })
}
```

鸿蒙启动扫描失败时会调用 `startScan.fail`。蓝牙关闭时返回 `errCode: 9201002` 和
`nativeCode: 2900003`，可提示用户开启蓝牙后重新搜索。

连接时请原样传回本次扫描得到的完整设备对象。iOS 使用 UUID 或 MAC 匹配扫描缓存，
微信小程序使用设备标识。

鸿蒙调用 `reconnect({ device })` 时先使用已保存的 `deviceId` 直连。直连失败或 5 秒内未连上时，
插件按真实 `mac` 扫描一次，找到后使用新的设备标识连接。请在 `onFunctionMenu` 中用
`menu.uuid` 更新本地的 `deviceId` 和 `uuid`。

## 就绪时序

`onConnectState({ state: 'connected' })` 只表示 BLE 链路已经建立。必须等待
`onFunctionMenu` 后，再调用电量、固件、健康、设置、同步或 OTA 等业务接口。

收到 `disconnected` 或 `failed` 时应将设备显示为未连接，保留本地绑定。重连后再次等待
`onFunctionMenu`。

```text
扫描结果 -> connect -> connected -> onFunctionMenu -> 业务指令
```

页面或应用生命周期结束时，应调用对应的 `off*` 方法释放持续监听器。
健康同步完成、失败或页面销毁后，还应调用 `removeHealthDataCallback` 释放原生同步
callback；`offSync*` 只取消各自的 UTS 事件接收。

## 解绑

四端统一调用 `unbind({ success, fail })`。收到成功回调后，再清除应用保存的设备信息并重新搜索。
iOS 会关闭自动重连。鸿蒙和微信小程序执行本地解绑并断开连接。

## 搜索、查询电量与固件信息

扫描时，`onScanResult` 返回的 `BleDevice.batteryStatus` 取自广播。
`0` 表示未充电，`1` 表示充电中，`2` 表示已充满，`-1` 表示未提供。
扫描不查询电量百分比。

连接就绪后，`getPower` 的 `success(power, charging)` 分别提供电量百分比和
是否正在充电。原有 JavaScript 回调可以继续只接收第一个参数。直接使用 UTS
函数类型的调用方应声明两个参数。成功时 `complete` 仍只接收电量数字。
充电标志依赖设备固件，未提供时为 `false`，无法由它区分未充电和已充满。

`BleDevice` 和 `getFirmwareVersion` 返回的 `FirmwareInfo` 都包含以下外观字段。
未提供时返回 `-1`，`0` 是有效值。

| 字段 | 取值 |
| --- | --- |
| `deviceForm` | 0/1 无屏/有屏戒指，2/3 无屏/有屏手链，4/5 无屏/有屏手环，6 手表 |
| `deviceBodyColor` | 0 未设置，1 黑，2 粉，3 红，4 银，5 金 |
| `deviceSize` | 0 未设置，1–255 为尺寸号 |

`FirmwareInfo.customerModel` 为客户型号。OTA 仍使用 `deviceClazz` 匹配固件。
以下设置可按 `onFunctionMenu` 返回的 `raw` 功能标志显示。

| 功能标志 | 读取 | 写入参数 |
| --- | --- | --- |
| `isSupportCustomerModel` | `getCustomerModel` | `setCustomerModel({ model })`，1–8 位英文字母或数字 |
| `isSupportDeviceBodyColor` | `getDeviceBodyColor` | `setDeviceBodyColor({ color })`，整数 0–5 |
| `isSupportDeviceSize` | `getDeviceSize` | `setDeviceSize({ size })`，整数 0–255 |

HarmonyOS 的 261212 版 SDK 未提供颜色和尺寸。两项字段返回 `-1`，
对应功能标志为 `false`，就绪后调用相关读写方法返回 `9201007`。

## 设备主动推送

四端均支持以下五类事件。设备是否推送取决于固件。可在初始化前注册监听。

| 事件 | 注册方法 | 回调参数 |
| --- | --- | --- |
| 电量和充电状态 | `onBatteryChanged` | `{ power, charging }`，电量为 0–100，充电状态为布尔值 |
| 计数识别开关 | `onCountControl` | `armed`，布尔值 |
| 录音状态 | `onRecordStatus` | `{ status, recording, startTime, duration, totalCapacity, remainingCapacity }`，开始时间为 Unix 秒，时长为秒，容量为字节 |
| 赞念实时计数 | `onRealtimeData` | `{ dataType: 10, dataValue, time }`，时间为 Unix 秒 |
| 触摸与跌落等按键事件 | `onTouchEvent` | `{ action, keyType, touchType }`，未映射的操作保留原始按键值 |

各事件可通过同名的 `off*` 方法独立取消。录音状态事件不包含音频数据。
功能表中的 `isSupportCountControl` 表示设备支持计数识别开关，
开关当前状态由 `onCountControl` 推送，累计计数由 `onRealtimeData` 推送。

电量推送和 `getPower` 的电量、充电标志含义相同。推送通过一个对象返回，
收到时可以直接刷新界面，无需再发起查询。即使百分比不变，也要更新充电标志。

```js
onBatteryChanged(({ power, charging }) => {
  console.log(`${power}%`, charging ? '充电中' : '未充电')
})
```

`charging` 为 `false` 时无法判断是否已充满。扫描时的 `batteryStatus` 单独保留。

## SDK 日志

Android、iOS、鸿蒙默认开启 SDK 文件日志，无需连接设备即可获取日志目录。
Android 和鸿蒙可用 `setLogEnable({ enabled: false })` 关闭记录，传入 `true` 恢复。
当前 iOS SDK 的此开关仅控制控制台打印，关闭后仍会写入日志文件。

```js
getSdkLogPath({ success: path => console.log(path), fail: console.error })
```

返回应用沙箱内的绝对路径。Android、鸿蒙为 `files/logger/devices`，iOS 为
`Documents/DeviceLog`。鸿蒙会先刷新日志缓冲区。尚未记录日志时，目录可能不存在。

微信小程序只支持 `onSdkLog(({ timestamp, type, message }) => {})` 和 `offSdkLog()`。
`timestamp` 为毫秒时间戳，`type` 为 `send`、`receive`、`connection` 或 `error`。
SDK 不在小程序内保存日志文件。

## 调用与错误

四端异步接口统一采用 callback options：

```ts
{
  success?: (result) => void
  fail?: (error: RwfitFail) => void
  complete?: (result: any) => void
}
```

`complete` 可省略。无返回值的操作成功时传入空对象 `{}`，有返回值时传入原结果，
失败时传入与 `fail` 相同的错误对象。请用 `success` 和 `fail` 判断操作结果。

公共错误包含 `errCode`、`errMsg` 和可选的原生错误码 `nativeCode`。带
`fail/complete` 的命令型 API 在当前平台或设备不支持时统一返回 `9201007`，不以
空操作或空结果冒充成功。事件注册没有错误回调；`onCallControl` 仅 Android、
HarmonyOS 有原生事件源，在 iOS、微信小程序上为空订阅且不会产生事件。

完整公共类型以 `utssdk/interface.uts` 为准。

## 261212 版升级说明

Android 和 iOS 使用自定义基座时，请重新制作基座。iOS 最低版本已升至 15.0。

Android 全天监测的 8 组 `getTimed*` 和 `setTimed*` 继续使用原有参数和回调。
底层统一调用 `getHealthMonitor` 和 `setHealthMonitor`。按设备协议，Android
读写时段固定为 `00:00–23:59`，设置时仅使用 `config.isOpen` 和
`config.duration`（分钟），自定义起止时间会被忽略。

Android 全天监测读写和实时检测启停收到 SDK 失败回调时，`fail` 和 `complete`
接收同一个错误对象，`nativeCode` 保留 SDK 原始错误码。

| SDK 原始错误码 | UTS `errCode` | 含义 |
| --- | --- | --- |
| 3 | 9201007 | 设备不支持 |
| 5、6 | 9201006 | 操作超时 |
| 7 | 9201005 | 设备未连接 |
| 其他 | 9201099 | 其他原生错误 |

HarmonyOS 的 `onFunctionMenu` 和 `getFunctionList` 按设备上报值返回
`isFindDevice`、`isVideoHid`、`isPowerOff` 和 `isFactoryReset`（原生 `isRecovery`）。
功能位缺失时返回 `false`。该版 SDK 没有单独提供 `isVideoHidBook` 和
`isVideoHidMusic`，这两项仍返回 `false`。

Android 单项实时检测已切换到 `controlOpen`。开始确认后，`startRealtimeMeasure`
才回调成功。停止当前检测时，请传入与启动时相同的 `metric`，等待
`stopRealtimeMeasure` 返回后再开始下一项。新版 SDK 已换算血糖值，调用方无需再除以 10。

四端的 `onRealtimeMeasureComplete` 现在回传 `{ isSuccess, errorCode }`。
正常结束时 `errorCode` 为 `0`，旧固件没有结束码时也按 `0` 处理。`9` 表示
设备报告本次检测因未佩戴而结束。原有 JS 回调可忽略参数，直接使用 UTS 函数类型
的调用方需要声明一个 `RealtimeMeasureResult` 参数。

```js
onRealtimeMeasureComplete(({ isSuccess, errorCode }) => {
  if (!isSuccess) console.log('检测未完成', errorCode)
})
```

iOS 的 `setNotificationSwitch` 不再支持 `isMessenger`、`isWechatWork`、
`isDingding`、`isCalendar`、`isViber`、`isTumblr`、`isSnapchat`、
`isPinterset` 和 `isTiktok`。请求中包含任一旧字段时，插件会返回
`9201007`，整次设置不会下发。请从参数中移除这些字段。

## 版本

- 插件版本：`0.0.3`
- Android SDK：`RW_SDK_V2_20261212`
- iOS SDK：`RW_SDK_V2_261212`
- HarmonyOS 和微信小程序 SDK：`RW_SDK_V2.0.0_20261212`
- HBuilderX：`5.15.0` 或更高版本

仓库说明：[README](../../README.md) · [License](../../LICENSE)
