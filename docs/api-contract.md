# RWFIT BLE UTS Milestone 1 API Contract

This document describes the public contract implemented by `rwfit-ble`
`0.1.0`. The Flutter plugin is the canonical return-format reference. Native
Beans, Models, and enums remain private to each platform adapter.

## Asynchronous calls

All four targets use callback options:

```ts
{
  success?: (result) => void
  fail?: (error: RwfitFail) => void
  complete?: (result: any | null) => void
}
```

For a void operation, success invokes `success()` and `complete(null)`. For an
operation with a value, both callbacks receive the same result. On failure,
`fail` and `complete` receive the same `RwfitFail`.

## Methods

| Method | Success value | Description |
| --- | --- | --- |
| `initialize` | none | Initialize the platform SDK (equivalent to Flutter `init()`) |
| `getSdkVersion` | `string` | Native SDK version |
| `getPluginVersion` | `string` | Combined plugin and SDK version |
| `startScan` | none | Start scanning; results arrive through `onScanResult` |
| `stopScan` | none | Stop scanning |
| `connect` | none | Connect the supplied `device` |
| `reconnect` | none | Reconnect a supplied or platform-saved device |
| `disconnect` | none | Disconnect explicitly |
| `iosSetBindedStatus` | none | Set the iOS binding state; no-op elsewhere |
| `isConnected` | `boolean` | Current BLE link state |
| `getPower` | `number` | Battery percentage |
| `getFirmwareVersion` | `FirmwareInfo` | Firmware information |
| `setUserInfo` | none | Set gender, age, height, and weight |
| `setTimeFormat` | none | Set the hour format |
| `getFunctionList` | `FunctionListResult` | Read the normalized support menu |
| `setRingBtName` | none | Set the ring name; unsupported targets return `9201007` |

## Persistent events

| Subscribe | Unsubscribe | Payload |
| --- | --- | --- |
| `onScanResult` | `offScanResult` | `BleDevice` |
| `onScanFinish` | `offScanFinish` | none |
| `onConnectState` | `offConnectState` | `ConnectStateEvent` |
| `onFunctionMenu` | `offFunctionMenu` | `FunctionMenu` |

The `on*` functions use HBuilderX persistent-callback semantics. Always call
the matching `off*` function when the page or application is destroyed.

## Models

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

`UserInfo.height` is in centimeters, `UserInfo.weight` is in kilograms, and
`gender` uses `0=female` and `1=male`.

## Errors

| `errCode` | Meaning |
| --- | --- |
| `9201001` | SDK is not initialized |
| `9201002` | Bluetooth is unavailable |
| `9201003` | Permission denied |
| `9201004` | Invalid argument |
| `9201005` | Device is not connected or ready |
| `9201006` | Operation timed out |
| `9201007` | Unsupported by the target or device |
| `9201099` | Native SDK error |

Every error has `errCode` and `errMsg`. A numeric SDK error is retained in the
optional `nativeCode` (`null` when unavailable) instead of replacing the public
error code.

## Ready sequence

`onConnectState({ state: 'connected' })` means that the BLE link is established.
Only issue normal device commands after `onFunctionMenu` has fired.
