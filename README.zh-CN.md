# RWFIT BLE UTS 插件

面向 uni-app 的 RWFIT 智能戒指 BLE 插件，用一套强类型 API 同时适配
Android、iOS、HarmonyOS NEXT 和微信小程序。

## 当前里程碑

仓库根目录就是可由 HBuilderX 打开的 uni-app Vue 3 示例工程。第一阶段已按
四端同一语义建立以下最小闭环：

`初始化 -> 扫描 -> 连接 -> 功能表就绪 -> 电量/固件 -> 断开`

公共方法名、字段名、单位、事件语义和错误行为均以 RWFIT Flutter 插件为
标准；各端 SDK 的 Bean、Model、枚举不会泄漏到业务代码。

## 目录

```text
.
├── pages/                         # 中英文示例应用
└── uni_modules/rwfit-ble/
    ├── package.json
    └── utssdk/
        ├── interface.uts          # 唯一公共契约
        ├── unierror.uts
        ├── app-android/
        ├── app-ios/
        ├── app-harmony/
        └── mp-weixin/
```

## 运行

1. 使用 HBuilderX 5.15 或更高版本打开本仓库。
2. 使用自己的平台账号打包时，请替换 Demo 中公开的应用标识；仓库不提交签名
   证书、私钥和密码。
3. 选择目标平台运行。Android/iOS 集成了原生 SDK，按 HBuilderX 提示使用
   UTS 开发环境或自定义基座。内部真机打包可继续复用现有 Android/iOS
   离线打包宿主的签名与工程配置，但证书和密码不进入本仓库。
4. 在真机授权蓝牙权限，然后从 Demo 开始扫描。

HarmonyOS 要求 API 12+。微信小程序还需要按小程序后台要求配置蓝牙及相关
权限。当前 iOS framework 仅包含 `arm64`，请使用真机，不能使用模拟器。
本地宿主复用方式和签名注意事项见[本地打包说明](docs/local-packaging_zh.md)。

## 平台验证状态

| 平台 | 当前验证 |
| --- | --- |
| Android | 自定义基座构建完成，并已在真机验证基础 BLE 流程 |
| iOS | 自定义基座构建完成，并已在真机验证基础 BLE 流程 |
| HarmonyOS NEXT | HBuilderX 工程生成、DevEco Studio 签名构建及真机基础 BLE 流程验证完成 |
| 微信小程序 | HBuilderX 5.15 编译及开发者工具模块加载验证完成；待真机验证 BLE 流程 |

## 调用格式

由于 iOS UTS 不支持把 Promise 作为通用异步实现，本插件采用四端均支持的
callback options。`success` 直接收到 Flutter `Future` 对应的值；失败收到
`RwfitFail`，包含 `errCode`、`errMsg`，底层错误码放在可选的 `nativeCode`。

```js
import { initialize, getPower, onFunctionMenu } from '@/uni_modules/rwfit-ble'

initialize({
  success() {
    getPower({ success: power => console.log(`电量 ${power}%`) })
  },
  fail(error) {
    console.error(error.errCode, error.errMsg)
  }
})

onFunctionMenu(menu => console.log('设备已可用', menu.raw))
```

连接状态变为 `connected` 只表示 BLE 已连接。业务指令必须等待
`onFunctionMenu`，它才是四端统一的设备就绪信号。

完整的第一阶段 API、数据结构、事件和错误码见
[API 契约](docs/api-contract_zh.md)。当前版本先打通四端基础闭环，健康数据、
实时测量、数据同步、运动、闹钟、传感器原始数据和 OTA 将继续按同一契约扩展。

## 当前内置版本

- 插件：`0.1.0`
- 原生 SDK 发布族：`RW_SDK_V2.0.0_20260724`
