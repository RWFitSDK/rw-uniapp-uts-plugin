## 0.0.2

- HarmonyOS now reports scan startup failures through `startScan.fail` and
  preserves the system error code in `nativeCode`. The Demo prompts users
  to enable Bluetooth before trying again.

- Fixed missing iOS disconnect and connection failure events. The Demo
  now clears its connected status when the ring powers off.

- HarmonyOS reconnect now tries the saved device ID first and scans for
  the same hardware MAC if the direct connection fails or times out.

- Fixed iOS scan names, UUIDs and MAC addresses containing `Optional(...)`,
  which prevented the selected device from matching the native scan cache.

- Fixed Android unbind leaving the BLE link open. Android and iOS now
  wait for disconnection before reporting success. HarmonyOS supports local
  unbind, and WeChat waits for the host to close the connection.

- Android monitoring settings now report unsupported operations, timeouts
  and disconnections using the same error codes as real-time measurements.
  The original SDK error remains available in `nativeCode`.
- Migrated all eight Android monitoring settings to `getHealthMonitor` and
  `setHealthMonitor`. Android uses the protocol's fixed 00:00–23:59 schedule.
- Fixed HarmonyOS capability flags for device finding, video HID, power off
  and factory reset in both function menu callbacks and queries.
- Fixed HarmonyOS single-measurement command codes and glucose units, and
  WeChat real-time blood pressure decoding. All platforms now forward
  `{ isSuccess, errorCode }` to `onRealtimeMeasureComplete` and expose
  `isSupportCountControl` in the function menu. Typed UTS callbacks for
  measurement completion now take a `RealtimeMeasureResult` argument.
- Added advertised charge status to scan results. Connected `getPower`
  calls now pass `charging` after the battery percentage in the success callback.
- Exposed device form, body color and size in scan and firmware results,
  plus customer model in firmware results. Added read/write methods and
  capability flags. The HarmonyOS SDK lacks color and size support.
- Updated the Android, iOS, HarmonyOS and WeChat Mini Program SDKs to
  the 2026-12-12 release. The iOS SDK now requires iOS 15.0 or later.
- Migrated touch events to the device push APIs and updated Android fall
  detection callbacks and workout speed decoding.
- Moved Android single-metric measurements to `controlOpen` and real-time
  prayer counts to `MUSLIM_COUNT` pushes. Stop requests now wait for the
  active session to finish.
- Added `onBatteryChanged`, `onCountControl`, `onRecordStatus` and matching
  unsubscribe methods on all four platforms. Live prayer counts use
  `onRealtimeData` with `dataType = 10`.
- Updated iOS notification switches. Passing a removed switch to
  `setNotificationSwitch` returns error `9201007`.

## 0.0.1

- Replaced the iOS framework with an XCFramework containing device and
  simulator slices, enabling iOS Simulator builds and execution.
- Added the unified Flutter-compatible public contract.
- Added Android, iOS, HarmonyOS NEXT, and WeChat Mini Program adapters
  implementing the Flutter-compatible health, workout, device-setting,
  sensor, synchronization, notification, and OTA bridge APIs.
- Added the bilingual (Chinese/English) uni-app Vue 3 demo, matching the
  WeChat SDK demo's page structure: health home, search, device settings,
  history, workouts, and OTA, with normalized persistent events and explicit
  unsupported-platform errors.
