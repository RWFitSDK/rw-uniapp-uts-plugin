//
//  DHBleCommand.h
//  DHBleSDK
//
//  Created by DHS on 2022/6/23.
//

#import <Foundation/Foundation.h>
#import <DHBleSDK/DrinkReminderBean.h>
#import <DHBleSDK/DHBleCommandEnums.h>

#import <DHBleSDK/DHFirmwareVersionModel.h>
#import <DHBleSDK/DHBatteryInfoModel.h>
#import <DHBleSDK/DHDeviceInfoModel.h>

#import <DHBleSDK/DHBindSetModel.h>
#import <DHBleSDK/DHAckModel.h>
#import <DHBleSDK/DeviceFuncV2Model.h>

#import <DHBleSDK/DHHeartRateModeSetModel.h>
#import <DHBleSDK/DHBoModeSetModel.h>
#import <DHBleSDK/DHHrvModeSetModel.h>
#import <DHBleSDK/DHVideoHidSetModel.h>
#import <DHBleSDK/DHLedLightSetModel.h>
#import <DHBleSDK/DHStressModeSetModel.h>
#import <DHBleSDK/DHStressModeSetModel.h>
#import <DHBleSDK/DHBloodSugarModeSetModel.h>
#import <DHBleSDK/DHBpModeSetModel.h>
#import <DHBleSDK/DHFlashDurationModel.h>
#import <DHBleSDK/DHBrightTimeSetModel.h>
#import <DHBleSDK/DHAlarmSetModel.h>

#import <DHBleSDK/DHDailyStepModel.h>
#import <DHBleSDK/DHDailySleepModel.h>
#import <DHBleSDK/DHDailyHrModel.h>
#import <DHBleSDK/DHDailyHrvModel.h>
#import <DHBleSDK/DHDailyBoModel.h>
#import <DHBleSDK/DHDailyBpModel.h>
#import <DHBleSDK/DHDailyPressureModel.h>
#import <DHBleSDK/DHDailyBloodSugarModel.h>
#import <DHBleSDK/DHDailyTempModel.h>
#import <DHBleSDK/DHDailyMuslimCountModel.h>
#import <DHBleSDK/DHActigraphySyncModel.h>
#import <DHBleSDK/DHVibrationLevelModel.h>
#import <DHBleSDK/DHAncsSetModel.h>
#import <DHBleSDK/DHSportControlModel.h>
#import <DHBleSDK/DHUserInfoSetModel.h>
#import <DHBleSDK/DHHRAlertModel.h>
#import <DHBleSDK/DHDailySportModel.h>
#import <DHBleSDK/DHGestureSetModel.h>


NS_ASSUME_NONNULL_BEGIN

typedef NS_ENUM(NSInteger, DHRecordDownloadStatus) {
    DHRecordDownloadCompleted, DHRecordDownloadCancelled, DHRecordDownloadFailed
};
typedef NS_ENUM(NSInteger, DHRecordDownloadError) {
    DHRecordCountChanged = -8101, DHRecordInvalidLocalFile = -8102, DHRecordCRCMismatch = -8103
};
typedef void (^DHRecordProgress)(NSDictionary *fileInfo, UInt64 receivedBytes);
typedef void (^DHRecordFileReady)(NSDictionary *fileInfo, NSURL *localFile);
typedef void (^DHRecordFinished)(DHRecordDownloadStatus status, int code, NSDictionary * _Nullable failedFileInfo);

@interface DHBleCommand : NSObject

#pragma mark - SDK信息

+ (NSString *)getSDKVersion;

#pragma mark - 设备密码

/// 连接前设置SDK自动认证使用的4位数字密码；空字符串按0000处理。
+ (void)prepareAutoPassword:(nullable NSString *)password;
/// 修改设备密码并返回本次指令结果；正常解绑前应先修改为0000。
+ (void)modifyDevicePwd:(nullable NSString *)password completion:(void (^ _Nullable)(BOOL success))completion;
/// 业务端确认重置权限后，为下一次连接准备新的4位目标密码。
+ (void)preparePasswordReset:(nullable NSString *)targetPassword;

/// 设备身份认证(2.1.5): challengeHex为64个hex字符(32字节, 兼容空格/冒号/横线), block data为response hex字符串(64字符)
+ (void)deviceChallenge:(NSString *)challengeHex block:(void(^)(int code, id data))block;

/// 设置久坐提醒(2.2.18), 需功能表 isSupportSedentary
+ (void)setSedentaryRemind:(DrinkReminderBean *)reminderBean block:(void(^)(int code, id data))block;

/// 查询久坐提醒配置, data为DrinkReminderBean
+ (void)getSedentaryRemind:(void(^)(int code, id data))block;

/// 设置喝水提醒(2.2.19), 需功能表 isDrink
+ (void)setDrinkRemind:(DrinkReminderBean *)reminderBean block:(void(^)(int code, id data))block;

/// 查询喝水提醒配置, data为DrinkReminderBean
+ (void)getDrinkRemind:(void(^)(int code, id data))block;

#pragma mark - 基础功能指令

+ (void)ringGetMacAddress:(void(^)(int code, id data))block;

/// 获取固件版本信息
/// @param block 回调
+ (void)getFirmwareVersion:(void(^)(int code, id data))block;

/// 获取电量信息
/// @param block 回调
+ (void)getBattery:(void(^)(int code, id data))block;

/// 设置自定义设备时间，精确到秒，仅建议用于调试或演示。SDK每次连接初始化时都会同步手机当前时间，因此重新连接后自定义时间会被覆盖。
/// Sets a custom device time with second-level precision. This API is intended only for debugging or demonstrations. The SDK synchronizes the phone's current time during each connection initialization, so the custom time is overwritten after reconnecting.
/// @param targetTime Unix时间戳，单位秒；按手机当前时区转换为设备显示时间 / Unix timestamp in seconds, converted using the phone's current time zone
/// @param block 执行结果回调 / Execution result callback
+ (void)setDeviceTime:(NSTimeInterval)targetTime block:(void(^)(int code, id data))block;

/// 设置个人信息
/// @param model 模型
/// @param block 回调
+ (void)setUserInfo:(DHUserInfoSetModel *)model block:(void(^)(int code, id data))block;

/// 获取视频控制开关
/// @param block 回调
+ (void)getVideoHid:(void(^)(int code, id data))block;

/// 设置视频控制开关
/// @param model 模型
/// @param block 回调
+ (void)setVideoHid:(DHVideoHidSetModel *)model block:(void(^)(int code, id data))block;

/// 获取LED亮屏强度
/// @param block 回调
+ (void)getRingLEDLight:(void(^)(int code, id data))block;

/// 设置LED屏幕亮度
/// @param model 模型
/// @param block 回调
+ (void)setRingLEDLight:(DHLedLightSetModel *)model block:(void(^)(int code, id data))block;

/// 获取配戴左右手
/// @param block 回调
+ (void)getRingWearHand:(void(^)(int code, id data))block;

/// 设置视频控制开关
/// @param wearHand 0 左手 1右手
/// @param block 回调
+ (void)setRingWearHand:(UInt8)wearHand block:(void(^)(int code, id data))block;

///显示屏睡眠模式
+ (void)getDisplaySleepMode:(void(^)(int code, id data))block;
+ (void)setDisplaySleepMode:(DHBrightTimeSetModel *)model block:(void(^)(int code, id data))block;

+ (void)setRingMotorLevel:(NSInteger)motorLevel motorNum:(NSInteger)motorNum block:(void(^)(int code, id data))block;
+ (void)getRingMotorLevel:(void(^)(int code, id data))block;

+ (void)ringGetAncs:(void(^)(int code, id data))block;
+ (void)ringSetAncs:(DHAncsSetModel *)model block:(void(^)(int code, id data))block;

+ (void)setRingBtName:(NSString *)btName block:(void(^)(int code, id data))block;

/// 获取闹钟提醒
/// @param block 回调
+ (void)getAlarms:(void(^)(int code, id data))block;
/// 设置闹钟提醒
/// @param alarms 闹钟数组
/// @param block 回调
+ (void)setAlarms:(NSArray <DHAlarmSetModel *>*)alarms block:(void(^)(int code, id data))block;

+ (void)setMuslimCountSwitch:(UInt8)isOpen block:(void(^)(int code, id data))block;
+ (void)setHRAlert:(DHHRAlertModel *)overModel block:(void(^)(int code, id data))block;
+ (void)setSP02Alert:(DHHRAlertModel *)overModel block:(void(^)(int code, id data))block;
+ (void)getMuslimCountSwitch:(void(^)(int code, id data))block;
+ (void)getHRAlert:(void(^)(int code, id data))block;
+ (void)getSP02Alert:(void(^)(int code, id data))block;

+ (void)ringGetGesture:(void(^)(int code, id data))block;
+ (void)ringSetGesture:(DHGestureSetModel *)model block:(void(^)(int code, id data))block;

///0: 24小时制 1:12小时制
+ (void)ringSetTimeformat:(UInt8)timeformat block:(void(^)(int code, id data))block;

#pragma mark- 健康数据---全天监控

/// 获取心率监测
/// @param block 回调
+ (void)getHeartRateMode:(void(^)(int code, id data))block;

/// 设置心率监测
/// @param model 模型
/// @param block 回调
+ (void)setHeartRateMode:(DHHeartRateModeSetModel *)model block:(void(^)(int code, id data))block;

/// 获取血氧监测
/// @param block 回调
+ (void)getBoMode:(void(^)(int code, id data))block;

/// 设置血氧监测
/// @param model 模型
/// @param block 回调
+ (void)setBoMode:(DHBoModeSetModel *)model block:(void(^)(int code, id data))block;

/// 获取HRV监测
/// @param block 回调
+ (void)getHrvMode:(void(^)(int code, id data))block;

/// 设置HRV监测
/// @param model 模型
/// @param block 回调
+ (void)setHrvMode:(DHHrvModeSetModel *)model block:(void(^)(int code, id data))block;

/// 获取PPG定时监测
/// @param block 回调
+ (void)getPPGMode:(void(^)(int code, id data))block;

/// 设置PPG定时监测
/// @param model 模型
/// @param block 回调
+ (void)setPPGMode:(DHHrvModeSetModel *)model block:(void(^)(int code, id data))block;

+ (void)getStressMode:(void(^)(int code, id data))block;

+ (void)setStressMode:(DHStressModeSetModel *)model block:(void(^)(int code, id data))block;

+ (void)getBloodSugarMode:(void(^)(int code, id data))block;

+ (void)setBloodSugarMode:(DHBloodSugarModeSetModel *)model block:(void(^)(int code, id data))block;

/// 获取血压监测
/// @param block 回调
+ (void)getBpMode:(void(^)(int code, id data))block;

/// 设置血压监测
/// @param model 模型
/// @param block 回调
+ (void)setBpMode:(DHBpModeSetModel *)model block:(void(^)(int code, id data))block;

/// 获取定时体温监测
/// @param block 回调
+ (void)getTimedBodyTemperature:(void(^)(int code, id data))block;

/// 设置定时体温监测
/// @param model 模型(isOpen/startHour/startMinute/endHour/endMinute/interval)
/// @param block 回调
+ (void)setTimedBodyTemperature:(DHHeartRateModeSetModel *)model block:(void(^)(int code, id data))block;

/// 获取跌落提醒开关
/// @param block 回调, data为NSNumber(0关/1开)
+ (void)getFallDetect:(void(^)(int code, id data))block;

/// 设置跌落提醒开关
/// @param enable 0:关 1:开
/// @param block 回调
+ (void)setFallDetect:(UInt8)enable block:(void(^)(int code, id data))block;

/// 获取计数提醒间隔
/// @param block 回调, data为NSNumber(0关闭/30/60/90/120分钟)
+ (void)getCountReminderInterval:(void(^)(int code, id data))block;

/// 设置计数提醒间隔
/// @param interval 0:关闭 30/60/90/120:分钟
/// @param block 回调
+ (void)setCountReminderInterval:(UInt8)interval block:(void(^)(int code, id data))block;

/// 获取当前瞬时屏幕状态
/// @param block 回调，data为NSNumber（NO息屏/YES亮屏）；查询不会重置亮屏倒计时
+ (void)getScreenOn:(void(^)(int code, id data))block;

/// 即时控制屏幕亮灭，不修改设备已保存的亮屏时长
/// @param isOn YES：立即亮屏或重置亮屏倒计时；NO：立即息屏
/// @param block 执行结果回调
+ (void)setScreenOn:(BOOL)isOn block:(void(^)(int code, id data))block;

/// 获取设备当前公制/英制单位，data为NSNumber（0公制/1英制）
+ (void)getMeasureUnit:(void(^)(int code, id data))block;

/// 设置设备公制/英制单位
/// @param type 0：公制；1：英制
/// @param block 执行结果回调
+ (void)setMeasureUnit:(UInt8)type block:(void(^)(int code, id data))block;

#pragma mark- 录音功能

/// 控制录音开始/停止
/// @param start YES:开始录音 NO:停止录音
/// @param block 回调, code=0成功
+ (void)recordControl:(BOOL)start block:(void(^)(int code, id data))block;

/// 实时录音控制(协议3.1 v1.29), 需 isSupportRecording
/// @param start YES:开始实时录音 NO:停止
/// @param block 回调仅返回本次控制结果, data为NSNumber(操作后录音状态: 1录音中 0空闲); 音频不经此回调,
///              通过 BluetoothNotificationProtocolPush 的 DHDevicePushTypeRecordRealtimeData 接收(sequence+audioData)
+ (void)recordRealtimeControl:(BOOL)start block:(void(^)(int code, id data))block;

/// 查询录音状态
/// @param block 回调, data为NSDictionary, 包含status/isRecording/startTime/duration/totalCapacity/remainingCapacity/realtime, startTime为Unix时间戳, duration单位秒, realtime为是否实时录音(旧固件未提供时为NO)
/// 新固件的状态查询和推送另带 fileCount；旧固件无此字段。
+ (void)getRecordStatus:(void(^)(int code, id data))block;
/// 首文件查询：fileCount，非空时另含 firstFile(fileId/fileSize/duration/timestamp) 和 fileCrc16。
+ (void)getRecordFirstFileInfo:(void(^)(int code, id _Nullable data))block;
/// 顺序下载所有录音。directory 为本地目录 URL，不存在时创建；同一时间只允许一轮。
/// progress 在每个文件开始及进度变化时返回首文件查询的同格式信息、已收字节（含续传部分）。
/// 校验并保存 <文件ID>_<字节数>_<四位十六进制CRC16>.bin 后先回调 fileReady，再删除设备首文件。
/// 本地 .bin 保留；删除失败不算整轮成功。finished 在主线程仅调用一次；重复启动返回 Failed / SendState_DuplicateSend。
+ (void)downloadAllRecordFiles:(NSURL *)directory progress:(DHRecordProgress)progress
                    fileReady:(DHRecordFileReady)fileReady finished:(DHRecordFinished)finished;
/// 取消本轮并保留 .part 和已保存文件，finished 返回 Cancelled。已发出的设备删除指令不能撤回。
+ (void)cancelRecordDownload;

/// 计数识别开关(协议2.3.5), 切换不清零累计计数, 需 isSupportCountControl
/// @param armed YES:开启(Arm) NO:关闭(Disarm)
/// @param block 回调, code=0成功; 状态变化经 DHDevicePushTypeCountControl 推送(NSNumber BOOL)
+ (void)setCountControl:(BOOL)armed block:(void(^)(int code, id data))block;

/// 查询计数识别状态(协议2.3.5)
/// @param block 回调, data为NSNumber(BOOL), YES=Arm NO=Disarm; 与设置操作需等待上一次回调后再调用
+ (void)getCountControl:(void(^)(int code, id data))block;

/// 查询录音文件列表
/// @param block 同步完成回调, data为NSArray<NSDictionary>, 每项含fileId/fileSize/duration/timestamp
+ (void)getRecordFileList:(void(^)(int code, id data))block;

/// 查询录音文件列表
/// @param block 同步完成回调, data为NSArray<NSDictionary>, 每项含fileId/fileSize/duration/timestamp
/// @param dataBlock 分页数据回调, data为NSDictionary, 包含totalCount/startIndex/items
+ (void)getRecordFileList:(void(^)(int code, id data))block dataBlock:(void(^)(int code, id data))dataBlock;


/// 按文件ID传输录音文件
/// @param fileId 文件ID
/// @param block 传输完成回调, code=0时data为SDK内部转换完成的Ogg Opus NSData
/// @param progressBlock 传输进度回调, data为NSDictionary, 包含fileId/fileSize/received
+ (void)transferRecordFile:(UInt32)fileId block:(void(^)(int code, id data))block progressBlock:(void(^)(int code, CGFloat progress, id data))progressBlock;

/// 删除指定录音文件
/// @param fileId 文件ID（1～0xFFFFFFFF）；越界不发送。
/// @param block 回调, code=0成功
+ (void)deleteRecordFile:(UInt64)fileId block:(void(^)(int code, id data))block NS_SWIFT_NAME(deleteRecordFile(validating:block:));
/// 保留原 Swift deleteRecordFile(_:block:) 的 UInt32 入参。
+ (void)deleteRecordFileWithUInt32:(UInt32)fileId block:(void(^)(int code, id data))block NS_SWIFT_NAME(deleteRecordFile(_:block:));

/// 格式化录音区(删除全部录音)
/// @param block 回调, code=0成功
+ (void)formatRecordStorage:(void(^)(int code, id data))block;

#pragma mark- 传感器原始数据

/// 控制传感器原始数据输出
/// @param outputType 1: 开启Sensor输出 2: 关闭Sensor输出
/// @param sensorType 传感器位图：1=ACC，2=PPG绿光，4=PPG红光，8=IR；16=RRI，RRI需isSupportSensorRawRRI支持且只能单独采集
+ (void)ringControlSensorRaw:(UInt8)outputType type:(UInt8)sensorType
                       block:(void(^)(int code, id data))block;

/// 获取传感器历史原始数据
/// 支持isSupportSensorRawPPGTimestamp时，绿光/红光/IR每组包含timestamp（Unix秒）；旧格式PPG和ACC无此字段。
/// @param block 同步完成回调；code==0 表示成功。上次同步尚未完成时，重复请求仅通过此回调返回 SendState_DuplicateSend。
/// @param dataBlock 数据回调, data为NSArray<NSDictionary>，每个元素包含 sensorType, sequence, count + 对应数据数组(ppgData/accData/ppgRedData/irData)。RRI的sensorType=5，另含timestamp(Unix秒)、rriDataList(NSNumber无符号毫秒值，每组1～64项)
+ (void)ringGetHistorySensorRaw:(void(^)(int code, id data))block dataBlock:(void(^)(int code, int progress, id data))dataBlock;

/// 独立同步体动记录，需isSupportActigraphy为YES。
/// code=0时返回全部记录（无数据为空数组）；非0表示失败，records为nil。
+ (void)syncActigraphy:(void(^)(int code, NSArray<DHActigraphySyncModel *> * _Nullable records))block;

#pragma mark- 工厂测试与校正
/// 启动工厂测试
/// @param testMode 测试模式: 0x15=心率校正
/// @param block 回调
+ (void)startFactoryTest:(UInt8)testMode block:(void(^)(int code, id data))block;


#pragma mark- 健康数据---开启关闭单次检测
/// 启动健康数据开关(心率,血氧,HRV)
/// @param type （0.关闭 1.打开）
/// @param block 回调
+ (void)controlOpen:(NSInteger)type dataType:(NSInteger)dataType block:(void(^)(int code, id data))block;

/// 综合检测, 需 isSupportCompositeMeasurement; 不与单项检测同时使用。
/// Composite measurement; requires isSupportCompositeMeasurement. Do not run with an individual measurement.
/// @param type 1开始, 0停止 / 1 start, 0 stop. 停止时通过原检测的 finishedBlock 收尾。
/// @param startedBlock 设备确认开始 / Start confirmed by the device.
/// @param dataBlock 每个完整组合包只回调一次数组; 项目字段: dataType(健康检测类型)、timestamp(Unix秒)、value、extraValue(舒张压, 其它为0)。
/// One array per complete packet: dataType, timestamp (Unix seconds), value, extraValue (diastolic pressure).
/// @param finishedBlock 整轮结束或失败, code为SendStateCode, 未佩戴为SendState_NotWorn; 回调均在主线程, 结束后自动释放。
/// Session completion/failure on the main thread; callbacks are released automatically.
+ (void)controlCompositeMeasurement:(NSInteger)type
                      startedBlock:(void(^)(void))startedBlock
                         dataBlock:(void(^)(NSArray<NSDictionary *> *results))dataBlock
                     finishedBlock:(void(^)(int code))finishedBlock;

#pragma mark- 健康数据---同步
/// 自动同步数据
/// @param block 同步完成回调
/// @param datablock 健康数据回调
+ (void)startDataSyncing:(void(^)(int code, id data))block datablcok:(void(^)(int code, int progress, id data))datablock;

#pragma mark- 赞念定制
+ (void)getMuslimRingFlashDuration:(void(^)(int code, id data))block;
+ (void)getMuslimRingConnectAppBrightTime:(void(^)(int code, id data))block;
+ (void)getRingMuslimGoal:(void(^)(int code, id data))block;
/// 获取赞念震动6种模式,
+ (void)getMuslimCountModeWithNumber:(void(^)(int code, id data))block;
+ (void)getMuslimRingPrayerTimeWakeup:(void(^)(int code, id data))block;
/// 清理赞念数据
/// @param block 回调
+ (void)setJLMuslimCountClean:(void(^)(int code, id data))block;

/// 设置达标闪屏次数
/// @param goalFlashDuration 赞念目标达到闪屏次数
/// @param alarmFlashDuration 闹钟达到闪屏次数
/// @param block 回调
+ (void)setMuslimRingFlashDuration:(UInt8)goalFlashDuration alarmFlashDuration:(UInt8)alarmFlashDuration block:(void(^)(int code, id data))block;

/// 连接APP时的亮屏时长,单位分钟
/// @param brightTime 亮屏时长,单位分钟, 范围10-60
/// @param block 回调
+ (void)setMuslimRingConnectAppBrightTime:(UInt8)brightTime block:(void(^)(int code, id data))block;

/// 设置赞念目标
/// @param countGoal 赞念目标数量
/// @param mode 模式 0:自定义模式 1: 默认模式
/// @param block 回调
+ (void)setJLMuslimCountGoal:(int32_t)countGoal mode:(UInt8)mode block:(void(^)(int code, id data))block;
/// 设置赞念震动6种模式, number为自定义模式的值
/// @param mode 模式
/// @param number 自定义模式值
+ (void)setMuslimCountMode:(UInt8)mode number:(int32_t)number block:(void(^)(int code, id data))block;

/// 设置赞念值(仅供测试时使用)
/// @param countTestValue 赞念数量
/// @param block 回调
+ (void)setJLMuslimCountTest:(int32_t)countTestValue block:(void(^)(int code, id data))block;

/// 开启赞念
/// @param number 赞念数量
/// @param block 回调
+ (void)controlMuslimRingStart:(NSInteger)number block:(void(^)(int code, id data))block;
/// 开启赞念可设置初始值
/// @param number 赞念数量
/// @param initValue 初始值
/// @param block 回调
+ (void)controlMuslimRingStart:(NSInteger)number initValue:(NSInteger)initValue block:(void(^)(int code, id data))block;

/// 结束赞念
/// @param block 回调
+ (void)controlMuslimRingEnd:(void(^)(int code, id data))block;

///亮屏时长,暂只赞念定制使用
+ (void)getBrightTime:(void(^)(int code, id data))block;
+ (void)setBrightTime:(DHBrightTimeSetModel *)model block:(void(^)(int code, id data))block;

/// 获取Muslim计数清零方式
/// @param block 回调
+ (void)getMuslimCountResetMode:(void(^)(int code, id data))block;

/// 设置Muslim计数清零方式
/// @param mode 0:保持现状(默认) 1:允许戒指长按清零
/// @param block 回调
+ (void)setMuslimCountResetMode:(UInt8)mode block:(void(^)(int code, id data))block;

#pragma mark- 闹钟震动时长设置
/// 获取闹钟震动时长(次数)
/// @param block 回调, data为NSNumber(0-6)
+ (void)getAlarmVibrationDuration:(void(^)(int code, id data))block;

/// 设置闹钟震动时长(次数)
/// @param count 震动次数 0-6, 默认2次, 0为不震动
/// @param block 回调
+ (void)setAlarmVibrationDuration:(UInt8)count block:(void(^)(int code, id data))block;

#pragma mark- 震动间隔时长设置
/// 获取震动间隔时长(ms)
/// @param block 回调, data为NSNumber(100-1000)
+ (void)getVibrationInterval:(void(^)(int code, id data))block;

/// 设置震动间隔时长(ms)
/// @param intervalMs 间隔时长 100-1000ms, 默认500ms
/// @param block 回调
+ (void)setVibrationInterval:(UInt16)intervalMs block:(void(^)(int code, id data))block;

/// 自定义震动控制(协议2.3.3)。需功能表 isSupportVibrationControl。
/// mode: 震动次数 1-15; 0xFF 持续震动或节奏循环。strength: 强度 0-3, 传 0 立即停止(忽略循环参数)。
/// 节奏循环: mode=0xFF 时可传 groupCount(每组震动1-15次)+frequency(1-10次/秒)+pause(1-255, 单位100ms); 不用循环时三者传 0。
+ (void)controlVibration:(UInt8)mode
               strength:(UInt8)strength
            groupCount:(UInt8)groupCount
             frequency:(UInt8)frequency
                  pause:(UInt8)pause
                   block:(void(^)(int code, id data))block;

#pragma mark- 自定义数字显示

/// 自定义数字显示, 需功能表 isSupportCustomNumberDisplay。
/// Show a custom number. Requires isSupportCustomNumberDisplay.
/// @param number 0-9999, 最多4位; 小于0按0, 大于9999按9999。Values are clamped to 0..9999.
/// 设备显示3秒, 再次调用重新计时。The device displays the number for 3 seconds without saving it.
/// @param block 操作结果回调 / One-shot operation result callback.
+ (void)showCustomNumber:(NSInteger)number block:(void(^)(int code, id data))block;

/// 字符显示与时长设置, 需 isSupportCustomTextDisplay / Custom text display and duration.
/// @param text 最多5个英文字母或数字, 超出截取前5个 / Up to five English letters or digits; longer text is truncated.
/// @param durationSeconds 时长(秒), 自动限制为1..255 / Duration in seconds, clamped to 1..255.
/// @param block 设备接受指令后返回, 不等待显示结束 / Returns when accepted, without waiting for display completion.
+ (void)showCustomText:(NSString *)text durationSeconds:(NSInteger)durationSeconds block:(void(^)(int code, id data))block;

#pragma mark- PPG采样率与客户型号

/// 设置PPG采样率，单位Hz。需 isSupportPpgSampleRate。
/// Set PPG sample rate in Hz. Requires isSupportPpgSampleRate.
+ (void)setPpgSampleRate:(NSInteger)sampleRate block:(void(^)(int code, id data))block;
/// 获取PPG采样率，成功时data为NSNumber(Hz)。Get PPG sample rate; data is NSNumber (Hz) on success.
+ (void)getPpgSampleRate:(void(^)(int code, id data))block;
/// 设置客户型号，最多8个字符，仅支持英文字母和数字。需 isSupportCustomerModel。
/// Set customer model, up to 8 characters; English letters and digits only. Requires isSupportCustomerModel.
+ (void)setCustomerModel:(NSString *)model block:(void(^)(int code, id data))block;
/// 获取客户型号，成功时data为NSString。Get customer model; data is NSString on success.
+ (void)getCustomerModel:(void(^)(int code, id data))block;

/// 设置设备外观颜色：0未设置、1黑色、2粉色、3红色、4银色、5金色。需 isSupportDeviceBodyColor。
/// Set device body color: 0 not set, 1 black, 2 pink, 3 red, 4 silver, 5 gold.
+ (void)setDeviceBodyColor:(NSInteger)color block:(void(^)(int code, id data))block;
/// 获取设备外观颜色；成功时 data 为 NSNumber。Get device body color as NSNumber.
+ (void)getDeviceBodyColor:(void(^)(int code, id data))block;
/// 设置设备尺寸号，0表示未设置。需 isSupportDeviceSize。Set device size; 0 means not set.
+ (void)setDeviceSize:(NSInteger)size block:(void(^)(int code, id data))block;
/// 获取设备尺寸，成功时data为NSNumber尺寸号。Get device size as NSNumber.
+ (void)getDeviceSize:(void(^)(int code, id data))block;
/// 设置震动总开关。需 isSupportVibrationSwitch。Set the master vibration switch.
+ (void)setVibrationSwitch:(BOOL)enabled block:(void(^)(int code, id data))block;
/// 获取震动总开关；成功时 data 为 NSNumber(BOOL)。Get the vibration switch as NSNumber(BOOL).
+ (void)getVibrationSwitch:(void(^)(int code, id data))block;
/// 设置单次震动时长（100～1000 ms）。需 isSupportVibrationDuration。Set a single vibration's duration in milliseconds.
+ (void)setVibrationDuration:(NSInteger)durationMs block:(void(^)(int code, id _Nullable data))block;
/// 获取单次震动时长。成功时 data 为 NSNumber（毫秒）。Get the duration in milliseconds as an NSNumber.
+ (void)getVibrationDuration:(void(^)(int code, id _Nullable data))block;

#pragma mark- Muslim时间显示模式

/// 获取Muslim时间显示模式
/// @param block 回调
+ (void)getMuslimTimeDisplayMode:(void(^)(int code, id data))block;

/// 设置Muslim时间显示模式
/// @param mode 1:每次唤醒都先显示时间 2:时间永不显示 3:休眠10分钟后再次唤醒时显示时间(默认)
/// @param block 回调
+ (void)setMuslimTimeDisplayMode:(UInt8)mode block:(void(^)(int code, id data))block;


#pragma mark - 控制类设备
/// 拍照控制
/// @param type （0.关闭 1.打开 2.拍照）
/// @param block 回调
+ (void)controlCamera:(NSInteger)type block:(void(^)(int code, id data))block;

/// 开始寻找设备
/// @param block 回调
+ (void)controlFindDeviceBegin:(void(^)(int code, id data))block;

/// 设备控制
/// @param type （0.重启 1.关机 2.恢复出厂设置）
/// @param block 回调
+ (void)controlDevice:(NSInteger)type block:(void(^)(int code, id data))block;


#pragma mark - 多运动
+ (void)controlSportWithRing:(DHSportControlModel *)model block:(void(^)(int code, id data))block;
+ (void)getControlSportWithRing:(void(^)(int code, id data))block;

+ (void)setRingEnterWorkOut:(UInt8)isEnter block:(void(^)(int code, id data))block;

/// 同步戒指运动数据,全有设备端产生
/// @param block 回调
+ (void)startRingWorkout3Syncing:(void(^)(int code, id data))block dataBlock:(void(^)(int code, int progress, id data))dataBlock;


#pragma mark - OTA文件传输类

/// Ring  BIN升级(已废弃, 请改用 ringOtaWithFileData)
+ (void)startPXIUIFileSyncing:(NSData *)fileData bleKey:(BleKey)bleKey block:(void(^)(int code, CGFloat progress, id data))block DEPRECATED_MSG_ATTRIBUTE("Use ringOtaWithFileData instead.");

/// 设备 OTA 升级，按设备平台自动选择
+ (void)ringOtaWithFileData:(NSData *)fileData block:(void(^)(int code, CGFloat progress, id data))block;




@end

NS_ASSUME_NONNULL_END
