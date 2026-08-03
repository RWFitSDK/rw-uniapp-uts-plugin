# Android / iOS / HarmonyOS 本地打包与签名复用

本仓库只保存可公开的 uni-app Demo、UTS 源码、公开应用标识和四端 SDK 依赖，
不保存应用签名、证书密码、私钥或离线打包宿主。内部开发和真机打包继续使用现有
Android、iOS 离线宿主工程。

本机可通过以下环境变量指向宿主，具体绝对路径只配置在开发机，不写入仓库：

```bash
export RWFIT_UNI_ANDROID_HOST="/path/to/uniplugin_android"
export RWFIT_UNI_IOS_HOST="/path/to/uniplugin_ios"
```

## Android

- 复用 Android 宿主的 application、Gradle 配置、JKS 和 `signingConfig`。
- 当前开发机已把 JKS 复制到 `.local/signing/android/test.jks`；`.local/` 被
  Git 忽略，仅供 HBuilderX 本地打包时选择。
- 新 UTS 插件已经自带 RWFIT Android AAR；制作 UTS 自定义基座时不要再同时
  打入旧 `uniplugin_module` 及其 RWFIT AAR，否则可能产生重复类或同名 API。
- JKS、`storePassword`、`keyPassword`、`keyAlias` 只留在私有宿主或本机安全
  配置中，不能复制到本仓库。
- 发布包继续由宿主执行既有 `assembleRelease`/`bundleRelease` 流程；UTS
  仓库只提供插件代码和 Demo 资源。

## iOS

- 复用 iOS 宿主的 Xcode 工程、Development Team、P12、描述文件和 Archive/
  Export 流程。
- 新 UTS 插件已经自带 `DHBleSDK.framework` 和 Swift 桥；制作 UTS 自定义基座
  时不要再同时嵌入旧 `RWFitBlePlugin.framework`，避免重复注册模块或重复链接
  SDK。
- 描述文件的 App ID 必须与最终 App target 的 `PRODUCT_BUNDLE_IDENTIFIER`
  完全一致。若不一致，应为宿主 Bundle ID 生成新描述文件，或明确修改宿主
  Bundle ID 后再打包，不能直接混用。
- P12、描述文件、私钥、导出密码和 `ExportOptions.plist` 的私有值只保存在
  本机或内部宿主目录。

## HarmonyOS

- Demo 包名复用已验证鸿蒙 SDK Demo 的 `com.rw.sdk.harmonyos.demo`，并在
  `manifest.json` 的 `app-harmony.distribute.bundleName` 中持久化。
- DevEco Studio 自动签名生成的证书、profile、密钥库及 `material` 目录复制到
  `.local/signing/harmony/`，仅供当前开发机使用。
- HBuilderX 使用的真实 `harmony-configs/build-profile.json5` 包含签名路径和加密
  口令，因此同样由 Git 忽略，不能提交或发布。
- `unpackage/dist/dev/app-harmony` 是 HBuilderX 生成的临时 DevEco 工程，可以用于
  自动签名和真机验证，但不能把该目录当作签名配置的唯一保存位置。
- 若更换设备、华为开发者账号或包名，应在 DevEco Studio 重新生成调试签名，并
  同步更新本机私有配置。

## 当前本机核对结果

- Android JKS 和配置的 alias 可读取，可继续用于现有 Gradle 签名流程。
- 当前 UTS Demo 的 DCloud AppID、Android 包名、iOS Bundle ID、HarmonyOS 包名
  和本地签名文件均取自或对齐已验证的原生插件参考 Demo；签名文件只复制到
  `.local/`，不会进入 Git。
- Android/iOS 旧原生插件工程保留作为打包宿主和完整能力参考，不作为新 UTS
  插件的运行时依赖。
