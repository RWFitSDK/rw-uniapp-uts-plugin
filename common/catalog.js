export const HEALTH_TYPES = [
  { type: 'step', zh: '计步', en: 'Steps', icon: '步', unit: 'steps', support: ['isStep'] },
  { type: 'hr', zh: '心率', en: 'Heart rate', icon: '心', unit: 'bpm', metric: 'hr', support: ['isHr'] },
  { type: 'sleep', zh: '睡眠', en: 'Sleep', icon: '眠', unit: '', support: ['isSleep'] },
  { type: 'workout', zh: '多运动', en: 'Workouts', icon: '动', unit: '', support: ['isSupportWorkout'] },
  { type: 'bo', zh: '血氧', en: 'Blood oxygen', icon: '氧', unit: '%', metric: 'bloodOxy', support: ['isBloodOxy'] },
  { type: 'hrv', zh: 'HRV', en: 'HRV', icon: '变', unit: 'ms', metric: 'hrv', support: ['isHrv'] },
  { type: 'pressure', zh: '压力', en: 'Stress', icon: '压', unit: '', metric: 'pressure', support: ['isPressure'] },
  { type: 'bp', zh: '血压', en: 'Blood pressure', icon: '血', unit: 'mmHg', metric: 'bloodPressure', support: ['isBloodPress'] },
  { type: 'bloodSugar', zh: '血糖', en: 'Blood glucose', icon: '糖', unit: 'mmol/L', metric: 'bloodSugar', support: ['isBloodSugar'] },
  { type: 'temp', zh: '体温', en: 'Temperature', icon: '温', unit: '°C', support: ['isBodyTemp'] },
  { type: 'muslimCount', zh: '赞念计数', en: 'Prayer count', icon: '念', unit: '', support: ['isMuslimCountData'] }
]

export const SETTINGS = [
  { id: 'alarm', zh: '闹钟', en: 'Alarms', zhSub: '读取、设置或清空设备闹钟', enSub: 'Read, set, or clear device alarms', support: ['isAlarm'] },
  { id: 'raise', zh: '抬腕亮屏', en: 'Raise to wake', zhSub: '设置开关与生效时段', enSub: 'Schedule raise-to-wake', support: ['isRaiseBrightScreen'] },
  { id: 'screenSleep', zh: '屏幕睡眠', en: 'Screen sleep', zhSub: '设置屏幕睡眠时段', enSub: 'Schedule screen sleep', support: ['isBrightScreenSleepTime'] },
  { id: 'bright', zh: '亮屏时长', en: 'Screen-on time', zhSub: '设置屏幕保持点亮时间', enSub: 'Set display duration', support: ['isBrightScreenTime'] },
  { id: 'led', zh: 'LED 亮度', en: 'LED brightness', zhSub: '设置 LED 开关与亮度', enSub: 'Set LED state and level', support: ['isLedLight'] },
  { id: 'wear', zh: '佩戴位置', en: 'Wear hand', zhSub: '左手或右手佩戴', enSub: 'Wear on left or right hand', support: ['isWearDirection'] },
  { id: 'find', zh: '查找设备', en: 'Find device', zhSub: '让戒指发出查找提示', enSub: 'Make the ring identify itself', action: true, support: ['isFindDevice'] },
  { id: 'photo', zh: '遥控拍照', en: 'Camera remote', zhSub: '进入或退出遥控拍照', enSub: 'Enter or leave camera mode', support: ['isTakePhoto'] },
  { id: 'hrTimed', zh: '全天心率', en: 'Timed heart rate', zhSub: '设置监测开关与间隔', enSub: 'Set monitoring interval', support: ['isHr'] },
  { id: 'boTimed', zh: '全天血氧', en: 'Timed blood oxygen', zhSub: '设置监测开关与间隔', enSub: 'Set monitoring interval', support: ['isBloodOxy'] },
  { id: 'hrvTimed', zh: '全天 HRV', en: 'Timed HRV', zhSub: '设置监测开关与间隔', enSub: 'Set monitoring interval', support: ['isHrv'] },
  { id: 'stressTimed', zh: '全天压力', en: 'Timed stress', zhSub: '设置监测开关与间隔', enSub: 'Set monitoring interval', support: ['isPressure'] },
  { id: 'bpTimed', zh: '全天血压', en: 'Timed blood pressure', zhSub: '设置监测开关与间隔', enSub: 'Set monitoring interval', support: ['isBloodPress'] },
  { id: 'sugarTimed', zh: '全天血糖', en: 'Timed glucose', zhSub: '设置监测开关与间隔', enSub: 'Set monitoring interval', support: ['isBloodSugar'] },
  { id: 'tempTimed', zh: '全天体温', en: 'Timed temperature', zhSub: '设置监测开关与间隔', enSub: 'Set monitoring interval', support: ['isSupportTemperatureMonitoring', 'isBodyTemp'] },
  { id: 'ppgTimed', zh: 'PPG 定时监测', en: 'Timed PPG', zhSub: '设置监测开关与间隔', enSub: 'Set monitoring interval', support: ['isSupportPPGMonitoring'] },
  { id: 'hrAlert', zh: '心率报警', en: 'Heart-rate alert', zhSub: '设置心率上下限', enSub: 'Set heart-rate thresholds', support: ['isSupportHrReminder'] },
  { id: 'boAlert', zh: '血氧报警', en: 'Blood-oxygen alert', zhSub: '设置血氧下限', enSub: 'Set blood-oxygen threshold', support: ['isSupportBoReminder'] },
  { id: 'vibration', zh: '震动次数', en: 'Vibration', zhSub: '设置震动强度与次数', enSub: 'Set vibration level and count', support: ['isSupportMotoVibrationLevel'] },
  { id: 'vibrationDuration', zh: '闹钟震动时长', en: 'Alarm vibration', zhSub: '设置闹钟震动参数', enSub: 'Set alarm vibration duration', support: ['isSupportAlarmVibrationDuration'] },
  { id: 'vibrationInterval', zh: '震动间隔', en: 'Vibration interval', zhSub: '设置每次震动间隔', enSub: 'Set interval between vibrations', support: ['isSupportVibrationInterval'] },
  { id: 'fall', zh: '跌落提醒', en: 'Fall detection', zhSub: '开启或关闭跌落检测', enSub: 'Enable or disable fall detection', support: ['isSupportFallDetect'] },
  { id: 'count', zh: '计数提醒', en: 'Count reminder', zhSub: '设置计数提醒间隔', enSub: 'Set count reminder interval', support: ['isSupportCountReminder'] },
  { id: 'muslim', zh: '赞念开关', en: 'Prayer counter', zhSub: '开启或关闭赞念计数', enSub: 'Enable or disable prayer counting', support: ['isRememberSwitch'] },
  { id: 'sensor', zh: '原始传感器', en: 'Raw sensors', zhSub: '实时或历史 PPG/ACC 数据', enSub: 'Live or historical PPG/ACC data', support: ['isSupportSensorRawPPG', 'isSupportSensorRawACC', 'isSupportSensorRawPPGRed', 'isSupportSensorRawIR'] },
  { id: 'power', zh: '关机与恢复出厂', en: 'Power controls', zhSub: '执行设备电源操作', enSub: 'Power off or factory reset', support: ['isPowerOff', 'isFactoryReset'] }
]

function supported(item, menu) {
  return !!menu && item.support.some(key => menu[key] === true)
}

export function supportedHealthTypes(menu) { return HEALTH_TYPES.filter(item => supported(item, menu)) }
export function supportedSettings(menu) { return SETTINGS.filter(item => supported(item, menu)) }

const ZH_WORKOUTS = '跑步|跑步机|户外跑步|骑行|游泳|健走|登山|瑜伽|动感单车|篮球|足球|羽毛球|室内步行|自由锻炼|田径|体能训练|举重|拳击|跳绳|爬楼梯|滑雪|滑冰|轮滑|室内骑行|高尔夫|舞蹈|乒乓球|普拉提|网球|健身操'.split('|')
const EN_WORKOUTS = 'Running|Treadmill|Outdoor running|Cycling|Swimming|Walking|Hiking|Yoga|Spinning|Basketball|Football|Badminton|Indoor walking|Free training|Athletics|Fitness training|Weightlifting|Boxing|Jump rope|Stairs|Skiing|Skating|Roller skating|Indoor cycling|Golf|Dance|Table tennis|Pilates|Tennis|Aerobics'.split('|')

export const WORKOUT_TYPES = ZH_WORKOUTS.map((zh, index) => ({ code: index + 7, zh, en: EN_WORKOUTS[index], symbol: zh.slice(0, 1) }))

export function workoutName(code, locale = 'zh') {
  const item = WORKOUT_TYPES.find(value => value.code === Number(code))
  return item ? item[locale] : (locale === 'zh' ? `运动 ${code}` : `Workout ${code}`)
}

export function durationText(seconds) {
  const value = Math.max(0, Number(seconds) || 0)
  return [Math.floor(value / 3600), Math.floor(value % 3600 / 60), Math.floor(value % 60)]
    .map(item => String(item).padStart(2, '0')).join(':')
}
