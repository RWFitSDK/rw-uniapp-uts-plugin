# RWFIT BLE UTS 第一阶段 API 契约

本文记录 `rwfit-ble` `0.1.0` 已实现的公共契约。Flutter 插件是公共返回格式的
基准；Android、iOS、HarmonyOS 和微信小程序的原生 Bean、Model 及枚举只在
平台适配层内使用。

## 异步调用

四端统一使用 callback options：

```ts
{
  success?: (result) => void
  fail?: (error: RwfitFail) => void
  complete?: (result: any | null) => void
}
```

无返回值的方法成功时调用 `success()`，并以 `null` 调用 `complete`。有返回值
的方法把相同结果分别交给 `success` 和 `complete`。失败时 `fail` 和
`complete` 收到同一个 `RwfitFail`。

## 方法

| 方法 | 成功值 | 说明 |
| --- | --- | --- |
| `initialize` | 无 | 初始化平台 SDK（对应 Flutter `init()`） |
| `getSdkVersion` | `string` | 底层 SDK 版本 |
| `getPluginVersion` | `string` | 插件与 SDK 组合版本 |
| `startScan` | 无 | 开始扫描，结果由 `onScanResult` 持续返回 |
| `stopScan` | 无 | 停止扫描 |
| `connect` | 无 | 连接 `device` |
| `reconnect` | 无 | 使用传入或平台已保存的设备重连 |
| `disconnect` | 无 | 主动断开 |
| `iosSetBindedStatus` | 无 | iOS 绑定状态；其他平台为兼容空操作 |
| `isConnected` | `boolean` | 当前 BLE 连接状态 |
| `getPower` | `number` | 电量百分比 |
| `getFirmwareVersion` | `FirmwareInfo` | 固件信息 |
| `setUserInfo` | 无 | 设置性别、年龄、身高和体重 |
| `setTimeFormat` | 无 | 设置小时制 |
| `getFunctionList` | `FunctionListResult` | 读取标准化功能表 |
| `setRingBtName` | 无 | 设置戒指蓝牙名称；不支持的平台返回 `9201007` |

## 持续事件

| 注册 | 取消 | 数据 |
| --- | --- | --- |
| `onScanResult` | `offScanResult` | `BleDevice` |
| `onScanFinish` | `offScanFinish` | 无 |
| `onConnectState` | `offConnectState` | `ConnectStateEvent` |
| `onFunctionMenu` | `offFunctionMenu` | `FunctionMenu` |

`on*` 方法使用 HBuilderX 的持续回调规则。页面或应用销毁时必须调用相应
`off*`，避免回调及页面对象被长期持有。

## 数据结构

```ts
type BleDevice = {
  name: string
  mac: string
  rssi: number
  uuid?: string
  deviceId?: string
}

type ConnectStateEvent = {
  state: 'connecting' | 'connected' | 'disconnected' | 'failed'
  name?: string
  mac?: string
  uuid?: string
  reason?: string
}

type FirmwareInfo = {
  deviceClazz: string
  deviceNo: string
  uiVersion: string
}

type FunctionListResult = {
  code: number
  msg: string
  supportMenu: UTSJSONObject
}

type FunctionMenu = {
  name: string
  mac: string
  uuid?: string
  raw: UTSJSONObject
}
```

`UserInfo.height` 使用厘米，`UserInfo.weight` 使用千克，`gender` 为 `0=女、1=男`。

## 错误

| `errCode` | 含义 |
| --- | --- |
| `9201001` | SDK 未初始化 |
| `9201002` | 蓝牙不可用 |
| `9201003` | 权限被拒绝 |
| `9201004` | 参数无效 |
| `9201005` | 设备未连接或未就绪 |
| `9201006` | 超时 |
| `9201007` | 当前平台或设备不支持 |
| `9201099` | 原生 SDK 错误 |

错误对象固定包含 `errCode`、`errMsg`；底层 SDK 数字错误码放在可选的
`nativeCode`（无底层错误码时为 `null`），不替换公共错误码。

## 就绪时序

`onConnectState({ state: 'connected' })` 只代表 BLE 链路建立。只有收到
`onFunctionMenu` 后，应用才应调用电量、固件、设置、同步等业务指令。
