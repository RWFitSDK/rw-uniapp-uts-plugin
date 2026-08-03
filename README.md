# RWFIT BLE UTS Plugin

RWFIT smart-ring BLE plugin for uni-app, with one typed API for Android, iOS,
HarmonyOS NEXT, and WeChat Mini Program.

中文说明：[README.zh-CN.md](README.zh-CN.md)

## Current milestone

The repository is directly openable as a uni-app Vue 3 demo in HBuilderX. The
first milestone implements the same basic flow on all four targets:

`initialize -> scan -> connect -> function menu ready -> battery/firmware -> disconnect`

The public names, field names, units, event semantics, and error behavior use
the RWFIT Flutter plugin as the canonical contract. Platform SDK objects never
leak into application code.

## Project layout

```text
.
├── pages/                         # bilingual example application
└── uni_modules/rwfit-ble/
    ├── package.json
    └── utssdk/
        ├── interface.uts          # single public contract
        ├── unierror.uts
        ├── app-android/
        ├── app-ios/
        ├── app-harmony/
        └── mp-weixin/
```

## Run

1. Open this repository in HBuilderX 5.15 or later.
2. Replace the demo's public platform identifiers when building with your own
   accounts. Signing certificates, private keys, and passwords are not committed.
3. Run the desired target. Android/iOS include native SDK dependencies, so use
   the UTS development environment or a custom base as prompted by HBuilderX.
   Internal device builds may reuse the existing Android/iOS offline hosts and
   their signing configuration; certificates and passwords stay outside this
   repository.
4. Grant Bluetooth permission on the device, then use the demo to scan.

HarmonyOS requires API 12 or later. WeChat Mini Program requires Bluetooth and
location-related permissions configured for the Mini Program account as
applicable. The bundled iOS framework is `arm64`-only, so use a physical device
rather than the simulator.

The local host reuse policy and signing caveats are documented in the
[local packaging guide](docs/local-packaging_zh.md).

## Platform validation status

| Target | Current validation |
| --- | --- |
| Android | Custom base build and basic BLE flow verified on a physical device |
| iOS | Custom base build and basic BLE flow verified on a physical device |
| HarmonyOS NEXT | HBuilderX project generation, DevEco Studio signing/build, and basic BLE flow verified on a physical device |
| WeChat Mini Program | HBuilderX 5.15 compilation and Developer Tools module loading verified; physical-device BLE validation pending |

## API shape

UTS uses callback options because this is the portable asynchronous form across
Android, iOS, HarmonyOS, and Mini Program. Successful callbacks receive the
same value represented by the Flutter `Future`; failures receive a
`RwfitFail` (`errCode`, `errMsg`, and optional native code).

```js
import { initialize, getPower, onConnectState } from '@/uni_modules/rwfit-ble'

initialize({
  success() {
    getPower({ success: power => console.log(power) })
  },
  fail(error) {
    console.error(error.errCode, error.errMsg)
  }
})

onConnectState(event => console.log(event.state))
```

Do not issue business commands when the connection state first becomes
`connected`; wait for `onFunctionMenu`, which is the cross-platform ready
signal.

See the [API contract](docs/api-contract.md) for the first-milestone methods,
models, events, and errors. Health data, real-time measurements, sync, workouts,
alarms, raw sensors, and OTA will be added incrementally with the same contract.

## SDK versions bundled in this milestone

- Plugin: `0.1.0`
- Native SDK release family: `RW_SDK_V2.0.0_20260724`
