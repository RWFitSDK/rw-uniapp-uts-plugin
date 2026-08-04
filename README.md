# RWFIT BLE UTS Plugin

Unified RWFIT smart-ring BLE SDK for uni-app, built as a UTS plugin for
Android, iOS, HarmonyOS NEXT, and WeChat Mini Program.

[中文说明](README.zh-CN.md) · [中文 API 契约](docs/api-contract_zh.md) · [License](LICENSE)

## Overview

`rwfit-ble` exposes one public API across four runtimes while keeping each
platform SDK inside its adapter. Application code receives normalized field
names, units, events, and errors instead of Android Beans, iOS Models,
HarmonyOS objects, or Mini Program SDK internals.

The public contract follows the RWFIT Flutter plugin:

```text
initialize -> scan -> connect -> function menu ready
           -> health / sync / workout / settings / sensors / OTA
```

The repository contains both the reusable plugin under `uni_modules/rwfit-ble`
and a bilingual Vue 3 demo application.

## Platform support

| Platform | Minimum environment | SDK integration |
| --- | --- | --- |
| Android | Android 8.0 / API 26 | Bundled native AAR |
| iOS | iOS 12.0 | Bundled `DHBleSDK.framework` |
| HarmonyOS NEXT | API 12 | Bundled `rw_ble_sdk.har` |
| WeChat Mini Program | HBuilderX 5.15 toolchain | Bundled WeChat BLE SDK |

The bundled iOS framework contains the `arm64` device architecture only. Use a
physical iPhone and a custom base; the iOS simulator cannot link this binary.

## Features

- BLE initialization, scanning, connection, reconnection, and device state
- Battery, firmware, user profile, time format, and capability discovery
- Timed and real-time health measurements
- Historical health-data synchronization
- Workout state, control, live statistics, and reports
- Alarms, display, wear direction, vibration, fall detection, and reminders
- PPG, ACC, Red, IR, and sleep raw-sensor data
- Touch, camera, music, call-control, health-alert, and calibration events
- Message/notification features supported by the underlying platform SDK
- Firmware import, validation, transfer progress, and OTA completion events
- Matching `on*` / `off*` APIs for every persistent listener

Device capabilities are dynamic. Use the normalized function menu to hide or
disable features that are not supported by the connected ring.

## Installation

Copy the plugin directory into an existing uni-app project:

```text
your-project/
└── uni_modules/
    └── rwfit-ble/
```

Alternatively, open this repository directly in HBuilderX to run the bundled
demo. Android and iOS native dependencies require a UTS custom base when
prompted by HBuilderX.

Before building an application, replace the demo platform identifiers with
identifiers owned by your accounts. Signing certificates, provisioning
profiles, keystores, private keys, and passwords are intentionally excluded
from this repository.

## Quick start

Register persistent listeners before scanning or connecting:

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
  console.log('RWFIT device', device)
  // Display the device in your UI, then pass the complete object to connect().
})

onConnectState(event => {
  console.log('connection state', event.state)
})

onFunctionMenu(menu => {
  // This is the cross-platform device-ready signal.
  console.log('capabilities', menu.raw)
  getPower({
    success: power => console.log(`battery: ${power}%`),
    fail: error => console.error(error.errCode, error.errMsg)
  })
})

initialize({
  success: () => startScan({}),
  fail: error => console.error(error.errCode, error.errMsg)
})

export function connectRing(device) {
  connect({
    device,
    fail: error => console.error(error.errCode, error.errMsg)
  })
}
```

Always pass the complete scanned `device` object back to `connect`. In
particular, iOS and WeChat Mini Program rely on their platform device IDs.

## Connection lifecycle

`onConnectState({ state: 'connected' })` means that the BLE link is established.
It does not mean that device commands are ready. Wait for `onFunctionMenu`
before requesting battery, firmware, health data, settings, synchronization,
or OTA operations.

```text
scan result -> connect -> connected -> function menu -> business commands
```

Release persistent listeners with their matching `off*` functions when the
owning page or application lifecycle ends.

After health synchronization completes, fails, or is abandoned, call
`removeHealthDataCallback` to release the native synchronization callback.
The individual `offSync*` functions only stop delivery to their matching UTS
listeners.

## API conventions

All asynchronous operations use callback options, which are portable across
the four UTS targets:

```ts
{
  success?: (result) => void
  fail?: (error: RwfitFail) => void
  complete?: (result: any | null) => void
}
```

- Value-returning operations pass the same normalized value to `success` and
  `complete`.
- Void operations call `success()` and `complete(null)`.
- Failures pass the same `RwfitFail` to `fail` and `complete`.
- Public errors contain `errCode`, `errMsg`, and an optional `nativeCode`.
- A feature unavailable on a platform or device returns `9201007`; unsupported
  operations never report a false success or an empty placeholder result.

The authoritative public types are defined in
[`interface.uts`](uni_modules/rwfit-ble/utssdk/interface.uts). The API contract
is currently maintained in [Chinese](docs/api-contract_zh.md); the English
contract will be published after the Chinese version is finalized.

## Demo application

The bundled demo follows the structure of the RWFIT WeChat SDK sample and
includes:

- Health dashboard and historical-data synchronization
- Device search, connection, and capability-aware settings
- Health history and real-time measurement
- Workout selection, live workout control, and historical reports
- Firmware file management and OTA upgrade
- Chinese and English UI switching

Open the repository root in HBuilderX 5.15 or later, select the target, grant
the required Bluetooth permissions, and run on a physical device where
applicable. `initialize` proactively triggers platform Bluetooth authorization,
and `startScan` checks it again as a fallback. If permission was previously
denied with no further prompts allowed, re-enable it in system settings. WeChat
system permission behavior must be verified on a physical phone rather than
only in Developer Tools.

## Project structure

```text
.
├── common/                         # demo state, localization, and catalogs
├── docs/
│   └── api-contract_zh.md          # current public API contract
├── pages/                          # bilingual demo pages
└── uni_modules/rwfit-ble/
    ├── package.json                # uni_modules metadata
    ├── readme.md                   # plugin marketplace readme
    └── utssdk/
        ├── interface.uts           # shared public types and constants
        ├── unierror.uts            # shared public error definitions
        ├── app-android/
        ├── app-ios/
        ├── app-harmony/
        └── mp-weixin/
```

## Validation status

| Platform | Current validation |
| --- | --- |
| Android | UTS plugin compilation, custom base, and physical-device BLE flow verified |
| iOS | UTS/Swift device compilation, custom base, and physical-device BLE flow verified |
| HarmonyOS NEXT | HBuilderX generation, DevEco Studio signing/build, and physical-device BLE flow verified |
| WeChat Mini Program | HBuilderX compilation and Developer Tools module loading verified; physical-device BLE verification pending |

## Security and data handling

- BLE scan results and ring health data remain in the integrating application.
- The plugin does not include advertising or analytics code.
- Signing materials and private packaging configuration must remain outside the
  public repository.
- Firmware upgrades should use only images supplied and approved for the exact
  device model.

## Versions

- Plugin: `0.2.0`
- Native SDK release family: `RW_SDK_V2.0.0_20260724`
- Required HBuilderX: `5.15.0` or later

## License

See [LICENSE](LICENSE).
