<template>
  <view class="page">
    <view class="page-heading"><view class="page-title">{{ text.title }}</view><view class="page-subtitle">{{ text.subtitle }}</view></view>
    <view v-if="device" class="device-card"><view class="ring-icon"></view><view class="device-main"><view class="device-name">{{ device.name || 'RWFIT Ring' }}</view><view class="device-address">{{ address }}</view></view><view class="device-state">{{ connectionText }}</view></view>
    <view v-else class="unbound-device" @click="openSearch"><view class="unbound-icon">+</view><view class="unbound-main"><view class="unbound-title">{{ text.unbound }}</view><view class="unbound-text">{{ text.bindTip }}</view></view><text class="chevron">›</text></view>

    <template v-if="device">
      <view class="connection-actions"><button v-if="busy || !connected" class="connect-button" :loading="busy" :disabled="busy || unbinding" @click="reconnect">{{ text.reconnect }}</button><button v-else class="outline-button" :disabled="unbinding" @click="disconnect">{{ text.disconnect }}</button><button class="danger-button" :loading="unbinding" :disabled="busy || unbinding" @click="removeDevice">{{ text.unbind }}</button></view>
      <view class="section-title">{{ text.information }}</view>
      <view class="card">
        <view class="cell" @click="refresh"><view class="cell-main"><view class="cell-title">{{ text.power }}</view><view class="cell-subtitle">{{ text.refresh }}</view></view><text class="cell-value">{{ powerText }}</text><text class="chevron">›</text></view>
        <view class="cell"><view class="cell-main"><view class="cell-title">{{ text.model }}</view></view><text class="cell-value">{{ modelText }}</text></view>
        <view class="cell"><view class="cell-main"><view class="cell-title">{{ text.firmware }}</view></view><text class="cell-value">{{ firmwareText }}</text></view>
        <view v-for="row in details" :key="row.key" class="cell" @click="deviceSetting(row)">
          <view class="cell-main"><view class="cell-title">{{ row.title }}</view></view>
          <view v-if="row.swatch" class="swatch" :style="{ backgroundColor: row.swatch }"></view>
          <text class="cell-value">{{ row.value || '--' }}</text>
          <text v-if="row.editable && ready" class="chevron">›</text>
        </view>
        <view class="cell" @click="openOta"><view class="cell-main"><view class="cell-title">{{ text.ota }}</view><view class="cell-subtitle">{{ text.otaTip }}</view></view><text class="cell-value support-value">{{ connected?text.available:text.needConnect }}</text><text class="chevron">›</text></view>
      </view>
      <view class="section-title">{{ text.features }}<text class="section-caption">{{ text.featureTip }}</text></view>
      <view v-if="settings.length" class="card">
        <view v-for="item in settings" :key="item.id" class="cell" @click="runSetting(item)"><view class="setting-symbol">{{ item.symbol }}</view><view class="cell-main"><view class="cell-title">{{ item.title }}</view><view class="cell-subtitle">{{ item.subtitle }}</view></view><text class="cell-value support-value">{{ values[item.id] || (item.action?text.execute:text.configure) }}</text><text class="chevron">›</text></view>
      </view>
      <view v-else class="card empty-card"><view class="empty-title">{{ text.noFeatures }}</view><view class="empty-text">{{ text.noFeaturesTip }}</view></view>
    </template>
    <view v-else class="card empty-card device-empty"><view class="empty-title">{{ text.noRing }}</view><view class="empty-text">{{ text.noRingTip }}</view><button class="primary-button" @click="openSearch">{{ text.search }}</button></view>
  </view>
</template>

<script>
import { supportedSettings } from '@/common/catalog.js'
import { firmwareRows, powerText, colorOptions } from '@/common/device-info.js'
import { getLocale, local } from '@/common/locale.js'
import { api, invoke, subscribe, snapshot, reconnectDevice, disconnectDevice, unbindDevice, refreshDeviceInfo, updateDeviceSetting } from '@/common/rwfit.js'
const copy={
 zh:{title:'我的设备',subtitle:'管理连接、设备信息与支持功能',unbound:'未绑定设备',bindTip:'点击搜索并连接智能戒指',reconnect:'重新连接',disconnect:'断开连接',unbind:'解除绑定',information:'设备信息',power:'设备电量',refresh:'点击刷新',model:'设备型号',firmware:'固件版本',ota:'固件升级',otaTip:'选择厂家固件文件进行升级',available:'可操作',needConnect:'需连接',features:'设备功能',featureTip:'按设备能力动态展示',execute:'立即执行',configure:'点击设置',noFeatures:'暂无可用设置',noFeaturesTip:'设备功能表未声明可配置功能。',noRing:'还没有绑定戒指',noRingTip:'绑定后这里会展示设备支持的完整设置接口。',search:'搜索设备',connecting:'连接中',connected:'已连接',ready:'已就绪',offline:'未连接',choose:'请选择',success:'设置成功',failed:'操作失败',cancel:'取消'},
 en:{title:'My device',subtitle:'Manage connection, device details and features',unbound:'No device bound',bindTip:'Tap to search and connect a smart ring',reconnect:'Reconnect',disconnect:'Disconnect',unbind:'Unbind',information:'Device information',power:'Battery',refresh:'Tap to refresh',model:'Device model',firmware:'Firmware version',ota:'Firmware upgrade',otaTip:'Select a vendor firmware file to upgrade',available:'Available',needConnect:'Connect first',features:'Device features',featureTip:'Filtered by device capabilities',execute:'Run',configure:'Configure',noFeatures:'No settings available',noFeaturesTip:'The device capability list does not expose configurable features.',noRing:'No ring bound',noRingTip:'Bind a ring to explore all device setting APIs.',search:'Search devices',connecting:'Connecting',connected:'Connected',ready:'Ready',offline:'Disconnected',choose:'Choose',success:'Updated',failed:'Operation failed',cancel:'Cancel'}
}
function choose(items){return new Promise(resolve=>uni.showActionSheet({itemList:items,success:r=>resolve(r.tapIndex),fail:()=>resolve(-1)}))}
function confirm(title,content){return new Promise(resolve=>uni.showModal({title,content,success:r=>resolve(!!r.confirm),fail:()=>resolve(false)}))}
function editable(title,placeholder){return new Promise(resolve=>uni.showModal({title,editable:true,placeholderText:placeholder,success:r=>resolve(r.confirm?String(r.content||'').trim():''),fail:()=>resolve('')}))}
export default{
 data(){return{locale:getLocale(),device:null,connected:false,ready:false,busy:false,unbinding:false,values:{}}},
 computed:{text(){return copy[this.locale]},address(){const d=this.device||{};return d.mac||d.uuid||d.deviceId||'-'},connectionText(){return this.busy?this.text.connecting:this.ready?this.text.ready:this.connected?this.text.connected:this.text.offline},powerText(){return powerText(this.device,this.locale)},
 details(){return firmwareRows(this.device,this.locale)},
 modelText(){const f=this.device&&this.device.firmware;return f?(f.deviceClazz||'--'):'--'},firmwareText(){const f=this.device&&this.device.firmware;return f?(f.deviceNo||'--'):'--'},settings(){const menu=this.device&&this.device.supportMenu;return supportedSettings(menu).map(item=>({...item,title:item[this.locale],subtitle:item[this.locale==='zh'?'zhSub':'enSub'],symbol:item[this.locale].slice(0,1)}))}},
 onLoad(){this.unsubscribe=subscribe(state=>this.applyState(state))},onShow(){this.locale=getLocale();this.applyState(snapshot())},onUnload(){if(this.unsubscribe)this.unsubscribe()},
 methods:{
  applyState(state){this.device=state.boundDevice;this.connected=state.connected;this.ready=state.ready},openSearch(){uni.navigateTo({url:'/pages/search/search'})},openOta(){uni.navigateTo({url:'/pages/firmware-upgrade/firmware-upgrade'})},
  async reconnect(){this.busy=true;try{await reconnectDevice();
   if(snapshot().ready)uni.showToast({title:this.text.connected,icon:'success'})
  }catch(e){this.toast(e)}finally{this.busy=false}},disconnect(){disconnectDevice().catch(e=>this.toast(e))},
  async removeDevice(){
    if(this.busy || this.unbinding)return
    if(!await confirm(this.text.unbind,this.locale==='zh'?'将断开设备并清除 Demo 中保存的设备信息、健康数据和运动记录。':'The device will disconnect and its saved details, health data and workout reports will be cleared from the Demo.'))return
    this.unbinding=true
    try{await unbindDevice();this.values={}}catch(e){this.toast(e)}finally{this.unbinding=false}
  },
  async refresh(){if(!this.connected)return this.toast(new Error(this.text.needConnect));uni.showLoading({title:this.text.refresh});try{await refreshDeviceInfo();uni.showToast({title:this.text.success,icon:'success'})}catch(e){this.toast(e)}finally{uni.hideLoading()}},
  async select(labels,values,run,id){const index=await choose(labels);if(index<0)return;await run(values[index]);this.values={...this.values,[id]:labels[index]};uni.showToast({title:this.text.success,icon:'success'})},
  async timed(id,setter){const labels=this.locale==='zh'?['关闭','每 30 分钟','每 60 分钟']:['Off','Every 30 min','Every 60 min'];await this.select(labels,[0,30,60],value=>invoke(setter,{config:{isOpen:value>0,duration:value||60,startHour:0,startMin:0,endHour:23,endMin:59}}),id)},
  async deviceSetting(row) {
    if (!row.editable || !this.ready || this.busy) return
    const action = await choose(local(['读取当前值', '修改'], ['Read current value', 'Edit']))
    if (action < 0) return
    let value
    if (action === 1) {
      if (row.key === 'deviceBodyColor') {
        value = await choose(colorOptions(this.locale))
        if (value < 0) return
      } else if (row.key === 'deviceSize') {
        const hint = local('输入 0–255 的整数，0 表示未设置', 'Enter 0–255, use 0 to unset')
        const input = await editable(row.title, hint)
        if (!input) return
        if (!/^[0-9]{1,3}$/.test(input) || Number(input) > 255) return this.toast(new Error(hint))
        value = Number(input)
      } else {
        const hint = local('输入 1–8 个英文字母或数字', 'Enter 1–8 letters (A–Z) or digits')
        value = await editable(row.title, hint)
        if (!value) return
        if (!/^[a-zA-Z0-9]{1,8}$/.test(value)) return this.toast(new Error(hint))
      }
    }
    if (!this.ready) return this.toast(new Error(this.text.needConnect))
    uni.showLoading({ title: row.title, mask: true })
    try { await updateDeviceSetting(row.key, value) }
    catch (error) { this.toast(error) }
    finally { uni.hideLoading() }
  },
  async runSetting(item){
   if(!this.connected)return this.toast(new Error(this.text.needConnect));
   try{
    const timed={hrTimed:api.setTimedHeartRate,boTimed:api.setTimedBloodOxygen,hrvTimed:api.setTimedHRV,stressTimed:api.setTimedStress,bpTimed:api.setTimedBloodPressure,sugarTimed:api.setTimedBloodSugar,tempTimed:api.setTimedBodyTemperature,ppgTimed:api.setTimedPPG};if(timed[item.id])return await this.timed(item.id,timed[item.id]);
    const yesNo=this.locale==='zh'?['关闭','开启']:['Off','On'];
    if(item.id==='find'){await invoke(api.findDevice);uni.showToast({title:this.text.success,icon:'success'});return}
    if(item.id==='alarm'){
     const action=await choose(this.locale==='zh'?['读取闹钟','新增闹钟','删除全部闹钟']:['Read alarms','Add alarm','Delete all alarms']);if(action<0)return
     if(action===0){const list=await invoke(api.getAlarm);this.values={...this.values,alarm:`${list.length}`};uni.showModal({title:`${item.title} (${list.length})`,content:JSON.stringify(list,null,2),showCancel:false});return}
     if(action===2){if(await confirm(item.title,this.locale==='zh'?'确定删除设备中的全部闹钟吗？':'Delete all alarms from the device?')){await invoke(api.deleteAllAlarm);this.values={...this.values,alarm:'0'}}return}
     const value=await editable(item.title,this.locale==='zh'?'输入时间，例如 07:30':'Enter time, for example 07:30');if(!value)return
     const match=/^(\d{1,2}):(\d{2})$/.exec(value);if(!match)throw new Error(this.locale==='zh'?'时间格式应为 HH:mm':'Use HH:mm format')
     const startHour=Number(match[1]),startMin=Number(match[2]);if(startHour>23||startMin>59)throw new Error(this.locale==='zh'?'请输入有效时间':'Enter a valid time')
     const alarms=await invoke(api.getAlarm);if(alarms.length>=6)throw new Error(this.locale==='zh'?'设备最多支持 6 个闹钟':'The device supports up to 6 alarms')
     const used=new Set(alarms.map(alarm=>Number(alarm.alarmId)));let alarmId=0;while(used.has(alarmId))alarmId++
     alarms.push({alarmId,startHour,startMin,isOpen:true,repeats:[1,1,1,1,1,1,1]});await invoke(api.setAlarm,{alarms});this.values={...this.values,alarm:`${alarms.length}`};return
    }
    if(item.id==='raise'||item.id==='screenSleep'){const command=item.id==='raise'?api.setRaiseBrightScreen:api.setBrightScreenSleepTime;return await this.select(yesNo,[false,true],value=>invoke(command,{config:{isOpen:value,startHour:22,startMin:0,endHour:8,endMin:0}}),item.id)}
    if(item.id==='bright')return await this.select(['5 s','10 s','15 s','20 s','30 s'],[5,10,15,20,30],timeSecond=>invoke(api.setBrightScreenTime,{timeSecond}),item.id)
    if(item.id==='led')return await this.select(yesNo.concat(['Level 2','Level 3']),[0,1,2,3],value=>invoke(api.setRingLedLevel,{config:{isOpen:value>0,lcdLevel:value}}),item.id)
    if(item.id==='wear')return await this.select(this.locale==='zh'?['左手','右手']:['Left','Right'],[false,true],value=>invoke(api.setRingWearHand,{isRight:value}),item.id)
    if(item.id==='photo')return await this.select(this.locale==='zh'?['退出拍照','进入拍照']:['Leave camera','Enter camera'],[0,1],value=>invoke(api.controlPhoto,{state:value}),item.id)
    if(item.id==='hrAlert')return await this.select(['Off','120 bpm','140 bpm','160 bpm'],[0,120,140,160],value=>invoke(api.setHeartRateAlert,{config:{isOpen:value>0,highThreshold:value||140,lowThreshold:255}}),item.id)
    if(item.id==='boAlert')return await this.select(['Off','90%','92%','94%'],[0,90,92,94],value=>invoke(api.setBloodOxygenAlert,{config:{isOpen:value>0,lowThreshold:value||94}}),item.id)
    if(item.id==='vibration')return await this.select(['Off','1 × low','2 × medium','3 × high'],[0,1,2,3],value=>invoke(api.setVibrationCount,{config:{count:value,level:value}}),item.id)
    if(item.id==='vibrationDuration')return await this.select(['0','1','2','3','4','5','6'],[0,1,2,3,4,5,6],duration=>invoke(api.setAlarmVibrationDuration,{duration}),item.id)
    if(item.id==='vibrationInterval')return await this.select(['100 ms','200 ms','300 ms','500 ms','1000 ms'],[100,200,300,500,1000],intervalMs=>invoke(api.setVibrationInterval,{intervalMs}),item.id)
    if(item.id==='fall'||item.id==='muslim'){const command=item.id==='fall'?api.setFallDetect:api.setMuslimCountEnabled;return await this.select(yesNo,[false,true],enabled=>invoke(command,{enabled}),item.id)}
    if(item.id==='count')return await this.select(['Off','30 min','60 min','90 min','120 min'],[0,30,60,90,120],intervalMinutes=>invoke(api.setCountReminderInterval,{intervalMinutes}),item.id)
    if(item.id==='sensor'){const action=await choose(this.locale==='zh'?['读取历史原始数据','开始实时 PPG+ACC','停止实时数据']:['Read raw history','Start live PPG+ACC','Stop live data']);if(action===0){const result=await invoke(api.getSensorRawHistory);uni.showModal({title:item.title,content:`${result.length} packets`,showCancel:false})}else if(action>0){await invoke(api.controlSensorRaw,{enabled:action===1,sensorType:3})}return}
    if (item.id === 'power') {
      const menu = this.device.supportMenu
      const actions = []
      if (menu.isPowerOff) actions.push({ title: local('设备关机', 'Power off'), command: api.powerOff })
      if (menu.isFactoryReset) actions.push({ title: local('恢复出厂设置', 'Factory reset'), command: api.factoryReset })
      if (!actions.length) return
      const action = actions[await choose(actions.map(entry => entry.title))]
      if (!action || !await confirm(action.title, local('该操作会断开设备，确认继续？', 'This will disconnect the device. Continue?'))) return
      await invoke(action.command)
      return
    }
   }catch(e){this.toast(e)}
  },
  toast(error){uni.showToast({title:error.errMsg||error.message||this.text.failed,icon:'none',duration:2600})}
 }
}
</script>

<style scoped>
.swatch{width:24rpx;height:24rpx;border-radius:50%;border:1rpx solid rgba(0,0,0,.1)}
.page-heading{padding:10rpx 4rpx 30rpx}.page-title{font-size:40rpx;font-weight:700}.page-subtitle{margin-top:8rpx;color:#87928d;font-size:24rpx}.unbound-device{display:flex;align-items:center;min-height:142rpx;padding:28rpx;box-sizing:border-box;border:2rpx dashed #bdc9c3;border-radius:26rpx;background:rgba(255,255,255,.72)}.unbound-icon{display:flex;align-items:center;justify-content:center;width:72rpx;height:72rpx;border-radius:50%;background:#e2f3ec;color:#0c9b6c;font-size:42rpx}.unbound-main{flex:1;margin-left:24rpx}.unbound-title{font-size:30rpx;font-weight:620}.unbound-text{margin-top:7rpx;color:#8e9893;font-size:23rpx}.connection-actions{display:flex;gap:16rpx;margin-top:22rpx}.connection-actions button{flex:1;margin:0;border-radius:999rpx;font-size:25rpx}.connect-button{background:#0c9b6c;color:#fff}.outline-button{background:#e4f2ec;color:#087e59}.danger-button{background:#fff0f0;color:#c64b4b}.setting-symbol{display:flex;align-items:center;justify-content:center;width:58rpx;height:58rpx;flex:none;margin-right:20rpx;border-radius:17rpx;background:#edf6f2;color:#168662;font-size:23rpx;font-weight:650}.support-value{color:#0c9568;max-width:180rpx;text-align:right}.device-empty{margin-top:34rpx}
</style>
