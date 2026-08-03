# rwfit-ble

RWFIT 智能戒指 BLE UTS 插件，一套公共 API 适配 Android、iOS、HarmonyOS
NEXT 和微信小程序。当前 `0.1.0` 先提供基础连接闭环，公共字段、单位、事件及
错误语义以 RWFIT Flutter 插件为准。

```js
import { initialize, startScan, connect, onScanResult, onFunctionMenu } from '@/uni_modules/rwfit-ble'

onScanResult(device => console.log(device))
onFunctionMenu(menu => console.log('ready', menu.raw))

initialize({
  success() {
    startScan({ success() {} })
  },
  fail(error) {
    console.error(error.errCode, error.errMsg)
  }
})
```

基础方法包括 `initialize`、`startScan`、`stopScan`、`connect`、`reconnect`、
`disconnect`、`isConnected`、`getPower`、`getFirmwareVersion`、
`setUserInfo`、`setTimeFormat`、`getFunctionList` 和 `setRingBtName`。

连接事件中的 `connected` 仅表示 BLE 已连接；收到 `onFunctionMenu` 后设备才
可执行正常业务指令。应用销毁时应调用对应的 `off*` 方法释放持续监听器。

完整说明见仓库 [README](../../README.md)、[中文说明](../../README.zh-CN.md)
和 [API 契约](../../docs/api-contract_zh.md)（[English](../../docs/api-contract.md)）。
