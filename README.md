# RWFIT BLE UTS 插件

RWFIT 智能设备 BLE 插件，为 uni-app 提供统一 API，支持 Android、iOS、
HarmonyOS NEXT 和微信小程序。

[中文集成指南](docs/integration_guide_zh.md)

## 示例预览

<p align="center">
  <img src=".github/assets/IMG_0381.PNG" alt="RWFIT Health 首页健康数据卡片" width="300" />
  &nbsp;&nbsp;
  <img src=".github/assets/IMG_0382.PNG" alt="设备页面的固件信息和设备功能" width="300" />
</p>

<p align="center"><sub>左：健康首页 &mdash; 健康数据概览。右：设备页面 &mdash; 固件信息和设备功能。</sub></p>

## 支持平台

| 平台 | 系统要求 | SDK |
| --- | --- | --- |
| Android | Android 8.0 及以上 | 内置 AAR |
| iOS | iOS 15.0 及以上；支持模拟器构建和运行，蓝牙功能需真机 | 内置 XCFramework |
| HarmonyOS NEXT | API 12 及以上 | 内置 HAR |
| 微信小程序 | HBuilderX 5.15 及以上 | 内置小程序 SDK |

## 功能

- BLE 扫描、连接、自动重连和设备状态管理
- 健康测量和历史数据同步
- 运动控制、实时数据和运动报告
- 设备设置、闹钟、传感器、消息通知和 OTA 升级
- 中英文双语 Vue 3 示例应用

## 快速开始

将 `uni_modules/rwfit-ble` 复制到你的 uni-app 项目中，或直接使用 HBuilderX
打开本仓库。

```js
import { initialize, startScan, onScanResult } from '@/uni_modules/rwfit-ble'

const fail = error => console.error(error.errCode, error.errMsg, error.nativeCode)
onScanResult(device => console.log(device))

initialize({
  success: () => startScan({ fail }),
  fail
})
```

调用设备业务 API 前，请先等待 `onFunctionMenu` 回调。内置 iOS XCFramework
同时包含真机和模拟器切片；模拟器可用于构建和界面调试，但不能扫描或连接真实蓝牙设备。

Android 和 iOS 真机调试请使用 UTS 自定义基座，升级到 `0.0.3` 后请重新制作基座。打包前，请将示例应用标识
替换为你自己的账号所拥有的标识。本仓库不包含签名文件和私有配置。

## Demo 日志

在首页点击「分享日志」。Android 和 iOS 分享 ZIP，鸿蒙直接分享最后修改的一个
`.log` 文件。微信小程序在控制台输出 SDK 日志。分享前请确认接收方可信。

`uni_modules/rwfit-demo-share` 仅供鸿蒙 Demo 使用。业务项目单独集成
`rwfit-ble` 即可。

## 相关项目

如果需要使用 uni-app 原生 SDK 插件，请参考 [RW_UNI_plugin](https://github.com/RWFitSDK/RW_UNI_plugin) 项目。

## 版本

- 插件：`0.0.3`
- HBuilderX：`5.15.0` 及以上

[开源许可证](LICENSE)
