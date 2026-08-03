import Foundation
import CoreBluetooth
import DHBleSDK

/// Internal mixed-source bridge. Public application types remain in interface.uts.
@objc public final class RwfitIosNativeBridge: NSObject, DHBleConnectDelegate {
    @objc public static let shared = RwfitIosNativeBridge()

    private var discovered: [String: DHPeripheralModel] = [:]
    private var functionMenu: DeviceFuncV2Model?
    private var scanning = false
    private var scanWorkItem: DispatchWorkItem?

    private var scanResultListener: ((String, String, NSNumber, String) -> Void)?
    private var scanFinishListener: (() -> Void)?
    private var connectStateListener: ((String, String, String, String, String) -> Void)?
    private var functionMenuListener: ((String, String, String, String) -> Void)?

    private override init() {
        super.init()
    }

    @objc public func initializeSDK() {
        DHBleCentralManager.setLogStatus(true)
        DHBleCentralManager.initWithServiceUuids([])
        DHBleCentralManager.shareInstance().connectDelegate = self
        discovered.removeAll()
    }

    @objc public func sdkVersion() -> String {
        DHBleCommand.getSDKVersion()
    }

    @objc public func setScanResultListener(_ listener: @escaping (String, String, NSNumber, String) -> Void) {
        scanResultListener = listener
    }

    @objc public func clearScanResultListener() { scanResultListener = nil }

    @objc public func setScanFinishListener(_ listener: @escaping () -> Void) {
        scanFinishListener = listener
    }

    @objc public func clearScanFinishListener() { scanFinishListener = nil }

    @objc public func setConnectStateListener(_ listener: @escaping (String, String, String, String, String) -> Void) {
        connectStateListener = listener
    }

    @objc public func clearConnectStateListener() { connectStateListener = nil }

    @objc public func setFunctionMenuListener(_ listener: @escaping (String, String, String, String) -> Void) {
        functionMenuListener = listener
    }

    @objc public func clearFunctionMenuListener() { functionMenuListener = nil }

    @objc public func startScan() {
        DHBleCentralManager.shareInstance().connectDelegate = self
        discovered.removeAll()
        scanning = true
        DHBleCentralManager.startScan()
        scanWorkItem?.cancel()
        let item = DispatchWorkItem { [weak self] in self?.finishScanIfNeeded() }
        scanWorkItem = item
        DispatchQueue.main.asyncAfter(deadline: .now() + 10, execute: item)
    }

    @objc public func stopScan() { finishScanIfNeeded() }

    @objc public func connect(name: String, mac: String, rssi: NSNumber, uuid: String,
                              completion: @escaping (NSNumber, String) -> Void) {
        finishScanIfNeeded()
        guard let model = cached(mac: mac, uuid: uuid) else {
            completion(-1, "device not in scan cache; call startScan() first, or use reconnect()")
            return
        }
        DHBleCentralManager.shareInstance().connectDelegate = self
        emitState("connecting", model: model, reason: "")
        DHBleCentralManager.connectDevice(with: model)
        completion(0, "success")
    }

    @objc public func reconnect() {
        DHBleCentralManager.shareInstance().connectDelegate = self
        DHBleCentralManager.checkAndAutoReconnectDevice()
    }

    @objc public func disconnect() { DHBleCentralManager.disconnectDevice() }
    @objc public func isConnected() -> Bool { DHBleCentralManager.isConnected() }
    @objc public func setBinded(_ value: Bool) { DHBleCentralManager.setBindedStatus(value) }

    @objc public func getPower(_ completion: @escaping (NSNumber, NSNumber, String) -> Void) {
        DHBleCommand.getBattery { code, data in
            guard code == 0, let model = data as? DHBatteryInfoModel else {
                completion(NSNumber(value: code == 0 ? -1 : Int(code)), 0, "getPower failed")
                return
            }
            completion(0, NSNumber(value: Int(model.battery)), "success")
        }
    }

    @objc public func getFirmware(_ completion: @escaping (NSNumber, String, String, String, String) -> Void) {
        DHBleCommand.getFirmwareVersion { code, data in
            guard code == 0, let model = data as? DHFirmwareVersionModel else {
                completion(NSNumber(value: code == 0 ? -1 : Int(code)), "", "", "", "getFirmwareVersion failed")
                return
            }
            completion(0, model.deviceModel, model.firmwareVersion, model.uiVersion, "success")
        }
    }

    @objc public func getFunctionMenuJSON() -> String {
        guard let functionMenu else { return "{}" }
        return jsonString(menuDictionary(functionMenu))
    }

    @objc public func setUserInfo(gender: NSNumber, age: NSNumber, height: NSNumber, weight: NSNumber,
                                  completion: @escaping (NSNumber, String) -> Void) {
        let model = DHUserInfoSetModel()
        model.gender = gender.intValue
        model.age = age.intValue
        model.height = Int(height.doubleValue.rounded())
        model.weight = Int((weight.doubleValue * 10).rounded())
        DHBleCommand.setUserInfo(model) { code, _ in
            completion(NSNumber(value: Int(code)), code == 0 ? "success" : "setUserInfo failed")
        }
    }

    @objc public func setTimeFormat(_ format: NSNumber, completion: @escaping (NSNumber, String) -> Void) {
        DHBleCommand.ringSetTimeformat(UInt8(format.intValue)) { code, _ in
            completion(NSNumber(value: Int(code)), code == 0 ? "success" : "setTimeFormat failed")
        }
    }

    @objc public func setRingName(_ name: String, completion: @escaping (NSNumber, String) -> Void) {
        DHBleCommand.setRingBtName(name) { code, _ in
            completion(NSNumber(value: Int(code)), code == 0 ? "success" : "setRingBtName failed")
        }
    }

    public func centralManagerDidDiscoverPeripheral(_ peripherals: [DHPeripheralModel]) {
        guard scanning else { return }
        for item in peripherals {
            cache(item)
            scanResultListener?(item.name, item.macAddr, NSNumber(value: -abs(Int(item.rssi))), item.uuid)
        }
    }

    public func centralManagerDidConnect(_ peripheral: CBPeripheral) {
        scanning = false
        scanWorkItem?.cancel()
        emitState("connected", peripheral: peripheral, reason: "")
    }

    public func centralManagerDidFunctionMenu(_ model: DeviceFuncV2Model, peripheral: DHPeripheralModel) {
        functionMenu = model
        functionMenuListener?(peripheral.name, peripheral.macAddr, peripheral.uuid,
                              jsonString(menuDictionary(model)))
    }

    public func centralManagerDidDisconnect(_ peripheral: CBPeripheral) {
        emitState("disconnected", peripheral: peripheral, reason: "")
    }

    public func centralManagerDidFailed(_ peripheral: CBPeripheral) {
        emitState("failed", peripheral: peripheral, reason: "unknown")
    }

    private func finishScanIfNeeded() {
        guard scanning else { return }
        scanning = false
        scanWorkItem?.cancel()
        scanWorkItem = nil
        DHBleCentralManager.stopScan()
        scanFinishListener?()
    }

    private func cache(_ model: DHPeripheralModel) {
        if !model.uuid.isEmpty { discovered["uuid:\(model.uuid)"] = model }
        if !model.macAddr.isEmpty { discovered["mac:\(model.macAddr.uppercased())"] = model }
    }

    private func cached(mac: String, uuid: String) -> DHPeripheralModel? {
        if !uuid.isEmpty, let value = discovered["uuid:\(uuid)"] { return value }
        if !mac.isEmpty, let value = discovered["mac:\(mac.uppercased())"] { return value }
        return nil
    }

    private func cached(_ peripheral: CBPeripheral) -> DHPeripheralModel? {
        discovered["uuid:\(peripheral.identifier.uuidString)"]
    }

    private func emitState(_ state: String, model: DHPeripheralModel, reason: String) {
        connectStateListener?(state, model.name, model.macAddr, model.uuid, reason)
    }

    private func emitState(_ state: String, peripheral: CBPeripheral, reason: String) {
        let model = cached(peripheral)
        connectStateListener?(state, peripheral.name ?? model?.name ?? "",
                              model?.macAddr ?? "", model?.uuid ?? peripheral.identifier.uuidString,
                              reason)
    }

    private func jsonString(_ value: [String: Any]) -> String {
        guard JSONSerialization.isValidJSONObject(value),
              let data = try? JSONSerialization.data(withJSONObject: value),
              let text = String(data: data, encoding: .utf8) else { return "{}" }
        return text
    }

    private func menuDictionary(_ model: DeviceFuncV2Model) -> [String: Any] {
        let interval = model.activityDataInterval > 0 ? model.activityDataInterval : 60
        let alert = model.isSupportHrSp02Alert != 0
        return [
            "isPushMsgEnableSwitch": model.isPushMsgEnableSwitch,
            "pushMsgSwitchValue": model.pushMsgSwitchValue,
            "pushMsgSwitchValue2": model.pushMsgSwitchValue2,
            "activityDataInterval": interval,
            "isAlarm": model.isAlarm,
            "isBrightScreenSleepTime": model.isBackLightSleepMode,
            "isBrightScreenTime": model.isBackLight,
            "isSupportWorkout": model.isSupportWorkout3,
            "isRememberSwitch": model.isSupportMuslimCountSwitch,
            "isSupportHrReminder": alert,
            "isSupportBoReminder": alert,
            "isSupportMotoVibrationLevel": model.isSupportMotoVibrationLevel,
            "isSupportAlarmVibrationDuration": model.isSupportAlarmVibrationDuration,
            "isSupportVibrationInterval": model.isSupportVibrationInterval,
            "isStep": model.isDataTypeActivity,
            "isSleep": model.isDataTypeSleep,
            "isHr": model.isDataTypeHeart,
            "isBloodOxy": model.isDataTypeSPO2,
            "isBloodPress": model.isDataTypeBloodPressure,
            "isBloodSugar": model.isDataTypeBloodSugar,
            "isHrv": model.isDataTypeHRV,
            "isPressure": model.isDataTypeStress,
            "isMuslimCountData": model.isDataTypeMuslimCount,
            "isBodyTemp": model.isDataTypeTemperature,
            "isSupportMuslimTimeDisplayMode": model.isSupportMuslimTimeDisplayMode,
            "isSupportSensorRawPPG": model.isSupportSensorRawPPG,
            "isSupportPPGMonitoring": model.isSupportPPGMonitoring,
            "isSupportTemperatureMonitoring": model.isSupportTemperatureMonitoring,
            "isSupportCountReminder": model.isSupportCountReminder,
            "isSupportSensorRawACC": model.isSupportSensorRawACC,
            "isSupportSensorRawPPGRed": model.isSupportSensorRawPPGRed,
            "isSupportSensorRawIR": model.isSupportSensorRawIR,
            "isSupportSensorRawSleep": model.isSupportSensorRawSleep,
            "isSupportFallDetect": model.isSupportFallDetect,
            "isSupportRecording": model.isSupportRecording,
            "isFindDevice": model.isFindDevice,
            "isTakePhoto": model.isTakePhoto,
            "isLedLight": model.isLEDLight,
            "isWearDirection": model.isWearDir,
            "isVideoHid": model.isVideoHid,
            "isVideoHidBook": model.isVideoHidBook,
            "isVideoHidMusic": model.isVideoHidMusic,
            "isRaiseBrightScreen": model.isSupportRaisescreen,
            "isPowerOff": model.isPowerOff,
            "isFactoryReset": model.isResetFactory,
            "isPushMessage": model.isPushMsg
        ]
    }
}
