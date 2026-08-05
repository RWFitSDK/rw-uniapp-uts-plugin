# RWFIT BLE UTS Plugin

RWFIT smart-ring BLE plugin for uni-app, with one API for Android, iOS,
HarmonyOS NEXT, and WeChat Mini Program.

[License](LICENSE)

## Demo preview

<p align="center">
  <img src=".github/assets/IMG_0381.PNG" alt="RWFIT Health home screen showing health data tiles" width="300" />
  &nbsp;&nbsp;
  <img src=".github/assets/IMG_0382.PNG" alt="Device screen showing firmware info and device functions" width="300" />
</p>

<p align="center"><sub>Left: Home &mdash; health data overview. Right: Device &mdash; firmware info and device functions.</sub></p>

## Platforms

| Platform | Requirement | SDK |
| --- | --- | --- |
| Android | Android 8.0+ | Bundled AAR |
| iOS | iOS 12.0+, physical device | Bundled framework |
| HarmonyOS NEXT | API 12+ | Bundled HAR |
| WeChat Mini Program | HBuilderX 5.15+ | Bundled Mini Program SDK |

## Included

- BLE scan, connection, reconnection, and device state
- Health measurement and historical-data synchronization
- Workout control, live data, and reports
- Device settings, alarms, sensors, notifications, and OTA
- Bilingual Vue 3 demo application

## Quick start

Copy `uni_modules/rwfit-ble` into your uni-app project, or open this repository
directly in HBuilderX.

```js
import { initialize, startScan, onScanResult } from '@/uni_modules/rwfit-ble'

onScanResult(device => console.log(device))

initialize({
  success: () => startScan({}),
  fail: error => console.error(error.errCode, error.errMsg)
})
```

Wait for `onFunctionMenu` before calling device business APIs. The bundled iOS
framework is arm64-only and cannot be linked in the iOS Simulator. See the
[module integration guide](uni_modules/rwfit-ble/readme.md) for API usage and
platform-specific setup.

Android and iOS native dependencies may require a UTS custom base. Replace the
demo application identifiers with identifiers owned by your accounts before
packaging. Signing files and private configuration are not included.

## Version

- Plugin: `0.0.1`
- HBuilderX: `5.15.0` or later
