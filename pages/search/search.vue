<template>
  <view class="page search-page">
    <view class="scan-header">
      <view class="radar" :class="{ active: scanning }"><view class="radar-ring ring-one"></view><view class="radar-ring ring-two"></view><view class="radar-center"></view></view>
      <view class="scan-title">{{ scanning ? text.searching : text.paused }}</view>
      <view class="scan-subtitle">{{ scanning ? `${text.tip} · ${remaining}${text.seconds}` : text.tip }}</view>
      <button class="scan-button" :class="{ secondary: scanning }" @click="scanning ? stopScan() : beginScan()">{{ scanning ? text.stop : text.restart }}</button>
    </view>
    <view class="section-title">{{ text.found }}<text class="section-caption">{{ devices.length }} {{ text.count }}</text></view>
    <view v-if="devices.length" class="card">
      <view v-for="entry in results" :key="keyOf(entry.device)" class="search-device" @click="selectDevice(entry.device)">
        <view class="search-ring" :style="{ borderColor: entry.details.swatch || '#7d968b' }"></view>
        <view class="search-main">
          <view class="search-name">{{ entry.device.name || text.unnamed }}</view>
          <view v-if="entry.details.appearance" class="search-appearance">{{ entry.details.appearance }}</view>
          <view class="search-address">MAC: {{ entry.device.mac || text.unavailable }}</view>
          <view class="search-id">ID: {{ entry.device.uuid || entry.device.deviceId || '-' }}</view>
        </view>
        <view class="signal"><view v-if="entry.details.charge" class="search-charge">{{ entry.details.charge }}</view><view class="signal-text">{{ signal(entry.device) }}</view><view class="signal-value">{{ entry.device.rssi }} dBm</view></view><view v-if="connecting === keyOf(entry.device)" class="connecting-dot"></view><text v-else class="chevron">›</text>
      </view>
    </view>
    <view v-else-if="bluetoothUnavailable" class="card empty-card"><view class="empty-title">{{ bluetoothTitle }}</view><view class="empty-text">{{ bluetoothTip }}</view></view>
    <view v-else class="card empty-card"><view class="empty-title">{{ text.empty }}</view><view class="empty-text">{{ text.emptyTip }}</view></view>
    <view v-if="error && !bluetoothUnavailable" class="error-box">{{ error }}</view>
  </view>
</template>

<script>
import { scanDetails } from '@/common/device-info.js'
import { getLocale, local } from '@/common/locale.js'
import { subscribe, scan, stop, connectDevice } from '@/common/rwfit.js'
const copy = {
  zh:{ searching:'正在搜索附近设备',paused:'搜索已暂停',tip:'请保持戒指电量充足并靠近手机',seconds:' 秒',stop:'停止搜索',restart:'重新搜索',found:'发现的设备',count:'台',unnamed:'未命名设备',unavailable:'未从广播获取',empty:'暂未发现设备',emptyTip:'确认戒指未被其他手机连接，下拉或点击重新搜索。',strong:'信号强',good:'信号良好',weak:'信号较弱',binding:'连接并初始化',success:'绑定成功',failed:'连接失败',permissionTitle:'需要权限',permissionTip:'扫描附近的蓝牙设备需要允许小程序及微信使用蓝牙和定位权限，请前往设置开启后重新扫描。',openSettings:'去设置',cancel:'取消'},
  en:{ searching:'Searching nearby devices',paused:'Search paused',tip:'Keep the ring charged and close to the phone',seconds:' s',stop:'Stop search',restart:'Search again',found:'Devices found',count:'devices',unnamed:'Unnamed device',unavailable:'Not in advertisement',empty:'No device found',emptyTip:'Make sure the ring is not connected to another phone, then search again.',strong:'Strong',good:'Good',weak:'Weak',binding:'Connecting',success:'Device bound',failed:'Connection failed',permissionTitle:'Permission required',permissionTip:'Scanning nearby BLE devices requires Bluetooth and location access for the Mini Program and WeChat. Enable them in Settings, then scan again.',openSettings:'Open settings',cancel:'Cancel'}
}
export default {
  data(){ return { locale:getLocale(), devices:[], scanning:false, remaining:0, connecting:'', error:'', bluetoothUnavailable:false } },
  computed:{
    text(){ return copy[this.locale] },
    bluetoothTitle(){ return local('蓝牙不可用', 'Bluetooth unavailable') },
    bluetoothTip(){ return local('请开启手机蓝牙，再点击「重新搜索」。', 'Turn on Bluetooth on your phone, then tap Search again.') },
    results(){ return this.devices.map(device => ({ device, details: scanDetails(device, this.locale) })) }
  },
  onLoad(){ this.unsubscribe=subscribe(state=>this.applyState(state)); this.beginScan() },
  onUnload(){ if(this.unsubscribe)this.unsubscribe(); this.clearCountdown(); stop().catch(()=>undefined) },
  onPullDownRefresh(){ this.beginScan().finally(()=>uni.stopPullDownRefresh()) },
  methods:{
    applyState(state){ this.devices=state.devices.slice(); this.scanning=state.scanning; this.error=state.error; if(!state.scanning)this.clearCountdown() },
    keyOf(device){ return device.uuid||device.deviceId||device.mac },
    signal(device){ const value=Number(device.rssi); return value>=-55?this.text.strong:value>=-72?this.text.good:this.text.weak },
    async beginScan(){
      this.bluetoothUnavailable=false
      this.startCountdown()
      try{ await scan() }catch(error){
        this.clearCountdown()
        if(Number(error&&error.errCode)===9201002){
          this.bluetoothUnavailable=true
          uni.showModal({title:this.bluetoothTitle,content:this.bluetoothTip,showCancel:false,confirmText:local('知道了','OK')})
          return
        }
        if(!await this.guidePermission(error))uni.showToast({title:error.errMsg||String(error),icon:'none'})
      }
    },
    async guidePermission(error){
      if(Number(error&&error.errCode)!==9201003)return false
      // #ifdef MP-WEIXIN
      const confirmed=await new Promise(resolve=>uni.showModal({title:this.text.permissionTitle,content:this.text.permissionTip,confirmText:this.text.openSettings,cancelText:this.text.cancel,success:result=>resolve(!!result.confirm),fail:()=>resolve(false)}))
      if(!confirmed)return true
      try{
        const setting=wx.getAppAuthorizeSetting()
        const hostDenied=setting.locationAuthorized==='denied'||setting.bluetoothAuthorized==='denied'
        if(hostDenied&&typeof wx.openAppAuthorizeSetting==='function')wx.openAppAuthorizeSetting({})
        else wx.openSetting({})
      }catch(_error){ wx.openSetting({}) }
      return true
      // #endif
      // #ifndef MP-WEIXIN
      return false
      // #endif
    },
    stopScan(){ this.clearCountdown(); stop().catch(()=>undefined) },
    startCountdown(){ this.clearCountdown(); this.remaining=10; this.countdown=setInterval(()=>{this.remaining=Math.max(0,this.remaining-1);if(!this.remaining)this.clearCountdown()},1000) },
    clearCountdown(){ if(this.countdown){clearInterval(this.countdown);this.countdown=null}if(!this.scanning)this.remaining=0 },
    async selectDevice(device){
      if(this.connecting)return; this.connecting=this.keyOf(device); uni.showLoading({title:this.text.binding,mask:true})
      try{ await connectDevice(device); uni.showToast({title:this.text.success,icon:'success'}); setTimeout(()=>uni.navigateBack(),450) }
      catch(error){ this.connecting=''; uni.showToast({title:error.errMsg||this.text.failed,icon:'none'}) }
      finally{ uni.hideLoading() }
    }
  }
}
</script>

<style scoped>
.search-appearance{margin-top:7rpx;color:#476356;font-size:23rpx;line-height:32rpx}
.search-charge{margin-bottom:10rpx;color:#087d59;font-size:22rpx;font-weight:600}
.search-page{padding-top:10rpx}.scan-header{padding:34rpx 24rpx 30rpx;text-align:center}.radar{position:relative;width:170rpx;height:170rpx;margin:0 auto}.radar-ring{position:absolute;border:2rpx solid rgba(12,155,108,.28);border-radius:50%}.ring-one{top:18rpx;left:18rpx;width:134rpx;height:134rpx}.ring-two{top:42rpx;left:42rpx;width:86rpx;height:86rpx}.radar-center{position:absolute;top:65rpx;left:65rpx;width:40rpx;height:40rpx;border-radius:50%;background:#0c9b6c;box-shadow:0 0 0 12rpx rgba(12,155,108,.1)}.radar.active .ring-one{animation:pulse 1.8s ease-out infinite}.radar.active .ring-two{animation:pulse 1.8s .45s ease-out infinite}@keyframes pulse{0%{transform:scale(.72);opacity:.9}100%{transform:scale(1.45);opacity:0}}.scan-title{font-size:32rpx;font-weight:650}.scan-subtitle{margin-top:9rpx;color:#8a948f;font-size:23rpx}.scan-button{width:230rpx;margin-top:24rpx;border-radius:999rpx;background:#0c9b6c;color:#fff;font-size:25rpx}.scan-button.secondary{background:#e4f2ec;color:#087d59}.search-device{display:flex;align-items:center;min-height:126rpx;padding:22rpx 24rpx;box-sizing:border-box}.search-device+.search-device{border-top:1rpx solid #edf0ee}.search-ring{width:66rpx;height:66rpx;flex:none;border:7rpx solid #7d968b;border-radius:50%;box-sizing:border-box}.search-main{flex:1;min-width:0;margin-left:20rpx}.search-name{overflow:hidden;font-size:28rpx;font-weight:600;text-overflow:ellipsis;white-space:nowrap}.search-address,.search-id{margin-top:7rpx;color:#929c97;font-size:21rpx;line-height:30rpx;word-break:break-all}.signal{margin-left:14rpx;text-align:right}.signal-text{color:#46705f;font-size:22rpx}.signal-value{margin-top:5rpx;color:#a0a8a4;font-size:19rpx}.connecting-dot{width:24rpx;height:24rpx;margin-left:18rpx;border:4rpx solid #cde9dd;border-top-color:#0c9b6c;border-radius:50%;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.error-box{margin-top:20rpx;padding:20rpx;border-radius:18rpx;background:#fff0f0;color:#c44c4c;font-size:23rpx}
</style>
