<template>
  <view class="page firmware-page">
    <view class="page-heading"><view class="page-title">{{ text.title }}</view><view class="page-subtitle">{{ text.subtitle }}</view></view>
    <view class="warning-card"><view class="warning-title">{{ text.warning }}</view><view class="warning-text">{{ text.warningText }}</view></view>

    <view class="section-title">{{ text.device }}<text class="section-caption">{{ text.refresh }}</text></view>
    <view class="card device-info-card" @click="refresh">
      <view class="info-row"><text>{{ text.connection }}</text><text :class="connected?'connected':'disconnected'">{{ connected?text.connected:text.disconnected }}</text></view>
      <view class="info-row"><text>{{ text.model }}</text><text>{{ model }}</text></view>
      <view class="info-row"><text>{{ text.version }}</text><text>{{ version }}</text></view>
      <view class="info-row"><text>{{ text.power }}</text><text>{{ battery }}</text></view>
      <view v-for="row in details" :key="row.key" class="info-row"><text>{{ row.title }}</text><text>{{ row.value || '--' }}</text></view>
    </view>

    <view class="file-heading"><view class="section-title">{{ text.file }}<text class="section-caption">{{ text.maxFiles }}</text></view><button class="import-button" :disabled="upgrading" @click="importFirmware">{{ text.import }}</button></view>
    <view v-if="files.length" class="card file-list">
      <view v-for="file in files" :key="file.id" class="file-cell" :class="{selected:selectedId===file.id}" @click="selectFile(file)" @longpress="manageFile(file)">
        <view class="file-symbol">FW</view><view class="file-main"><view class="file-name">{{ file.fileName }}</view><view class="file-meta">{{ file.sizeText }}</view><view class="file-date">{{ file.dateText }} · {{ text.longPress }}</view></view><view class="file-check">{{ selectedId===file.id?'✓':'' }}</view>
      </view>
    </view>
    <view v-else class="card empty-card compact"><view class="empty-title">{{ text.noFile }}</view><view class="empty-text">{{ text.fileTip }}</view></view>

    <view class="section-title">{{ text.validation }}</view>
    <view class="card validation-card"><view class="validation-row"><view class="validation-main"><view class="validation-title">{{ text.compareModel }}</view><view class="validation-subtitle">{{ text.compareTip }} {{ model }}</view></view><switch :checked="compareModelEnabled" :disabled="upgrading" color="#0c9568" @change="changeCompareModel" /></view></view>

    <view class="progress-card"><view class="progress-header"><text>{{ status }}</text><text>{{ progress }}%</text></view><view class="progress-track"><view class="progress-fill" :style="{width:progress+'%'}"></view></view></view>
    <button class="upgrade-button" :loading="upgrading" :disabled="upgrading||!connected||!selectedId" @click="upgrade">{{ upgrading?text.upgrading:text.start }}</button>
  </view>
</template>

<script>
import { firmwareRows, powerText } from '@/common/device-info.js'
import { getLocale } from '@/common/locale.js'
import { api, invoke, subscribe, snapshot, refreshDeviceInfo } from '@/common/rwfit.js'
import { getFirmwareFiles, addFirmwarePath, importWeChatFirmware, removeFirmwareFile, firmwareNameMatchesModel, formatFileSize, formatImportedAt } from '@/common/firmware-files.js'

const copy={
 zh:{power:'设备电量',title:'固件升级',subtitle:'导入厂家提供的固件文件',warning:'升级前请确认',warningText:'仅使用设备厂家提供并确认适用于当前设备的固件。错误固件可能导致设备无法使用。',device:'当前设备',refresh:'点击刷新固件信息',connection:'连接状态',connected:'已连接',disconnected:'未连接',model:'设备型号',version:'固件版本',file:'升级文件',maxFiles:'最多保存 10 个',import:'导入文件',noFile:'还没有升级文件',fileTip:'微信小程序可从聊天导入；App 端可输入本机固件完整路径。',longPress:'长按管理',validation:'文件校验',compareModel:'对比设备型号',compareTip:'检查文件名是否包含当前型号',waiting:'请选择厂家提供的升级文件',selected:'已选择',start:'开始固件升级',upgrading:'正在升级',confirm:'确认固件升级',confirmText:'升级期间请保持应用前台、设备靠近且不要关闭蓝牙。',pathTitle:'固件文件路径',pathTip:'请输入本机固件完整路径',delete:'删除文件',deleted:'已删除',imported:'导入成功',modelMissing:'未获取到设备型号，请先刷新固件信息',modelMismatch:'固件型号不匹配',modelMismatchTip:'文件名中未找到当前设备型号。如已确认固件正确，可关闭“对比设备型号”后重试。',failed:'固件升级失败',sent:'固件数据发送完成'},
 en:{power:'Battery',title:'Firmware upgrade',subtitle:'Import firmware supplied by the manufacturer',warning:'Before upgrading',warningText:'Only use firmware confirmed for this device. An incorrect image may make the device unusable.',device:'Current device',refresh:'Tap to refresh firmware info',connection:'Connection',connected:'Connected',disconnected:'Disconnected',model:'Device model',version:'Firmware version',file:'Firmware files',maxFiles:'Up to 10 files',import:'Import file',noFile:'No firmware file imported',fileTip:'Import from chat on WeChat, or enter a full local path in the App.',longPress:'Hold to manage',validation:'File validation',compareModel:'Compare device model',compareTip:'Check whether the filename contains',waiting:'Select vendor firmware',selected:'Selected',start:'Start upgrade',upgrading:'Upgrading',confirm:'Confirm firmware upgrade',confirmText:'Keep the app in foreground, the ring nearby, and Bluetooth enabled.',pathTitle:'Firmware file path',pathTip:'Enter the full local firmware path',delete:'Delete file',deleted:'Deleted',imported:'Imported',modelMissing:'Device model is unavailable. Refresh firmware info first.',modelMismatch:'Firmware model mismatch',modelMismatchTip:'The filename does not contain the device model. Disable model comparison only after confirming the firmware.',failed:'Firmware upgrade failed',sent:'Firmware data sent'}
}

export default{
 data(){return{locale:getLocale(),device:null,connected:false,files:[],selectedId:'',compareModelEnabled:true,upgrading:false,progress:0,status:''}},
 computed:{
  details(){return firmwareRows(this.device,this.locale)},
  battery(){return powerText(this.device,this.locale)},
  text(){return copy[this.locale]},model(){const f=this.device&&this.device.firmware;return f?(f.deviceClazz||'--'):'--'},version(){const f=this.device&&this.device.firmware;return f?(f.deviceNo||'--'):'--'},selected(){return this.files.find(item=>item.id===this.selectedId)||null}},
 onLoad(){this.status=this.text.waiting;this.unsubscribe=subscribe(s=>this.apply(s));this.refreshFiles()},
 onShow(){this.apply(snapshot());this.refreshFiles();this.refresh()},
 onUnload(){if(this.unsubscribe)this.unsubscribe();uni.setKeepScreenOn({keepScreenOn:false})},
 methods:{
  apply(s){this.device=s.boundDevice;this.connected=s.connected;this.progress=s.otaProgress||this.progress;if(s.otaResult){this.upgrading=false;this.status=s.otaResult.success?this.text.sent:JSON.stringify(s.otaResult);uni.setKeepScreenOn({keepScreenOn:false})}},
  refreshFiles(selectedId){this.files=getFirmwareFiles().map(file=>({...file,sizeText:formatFileSize(file.fileSize),dateText:formatImportedAt(file.importedAt)}));const id=selectedId===undefined?this.selectedId:selectedId;this.selectedId=this.files.some(file=>file.id===id)?id:'';if(this.selected&&!this.upgrading)this.status=`${this.text.selected} ${this.selected.fileName}`},
  async refresh(){if(!this.connected||this.upgrading)return;try{await refreshDeviceInfo()}catch(e){uni.showToast({title:e.errMsg||String(e),icon:'none'})}},
  importFirmware(){
   if(this.upgrading)return
   // #ifdef MP-WEIXIN
   wx.chooseMessageFile({count:1,type:'file',success:async result=>{const source=result.tempFiles&&result.tempFiles[0];if(!source)return;uni.showLoading({title:this.text.import});try{const file=await importWeChatFirmware(source);this.refreshFiles(file.id);uni.showToast({title:this.text.imported,icon:'success'})}catch(e){uni.showToast({title:e.message||String(e),icon:'none'})}finally{uni.hideLoading()}}})
   // #endif
   // #ifndef MP-WEIXIN
   uni.showModal({title:this.text.pathTitle,editable:true,placeholderText:this.text.pathTip,success:result=>{if(!result.confirm||!result.content)return;try{const file=addFirmwarePath(String(result.content).trim());this.refreshFiles(file.id);uni.showToast({title:this.text.imported,icon:'success'})}catch(e){uni.showToast({title:e.message||String(e),icon:'none'})}}})
   // #endif
  },
  selectFile(file){if(this.upgrading)return;this.selectedId=file.id;this.progress=0;this.status=`${this.text.selected} ${file.fileName}`},
  manageFile(file){if(this.upgrading)return;uni.showActionSheet({itemList:[this.text.delete],success:()=>{removeFirmwareFile(file.id);this.refreshFiles(this.selectedId===file.id?'':this.selectedId);uni.showToast({title:this.text.deleted,icon:'success'})}})},
  changeCompareModel(event){this.compareModelEnabled=!!event.detail.value},
  async upgrade(){
   const file=this.selected;if(!file)return
   if(this.compareModelEnabled){if(this.model==='--')return uni.showToast({title:this.text.modelMissing,icon:'none'});if(!firmwareNameMatchesModel(file.fileName,this.model))return uni.showModal({title:this.text.modelMismatch,content:`${this.text.model}: ${this.model}\n${this.text.file}: ${file.fileName}\n\n${this.text.modelMismatchTip}`,showCancel:false})}
   const ok=await new Promise(resolve=>uni.showModal({title:this.text.confirm,content:`${this.text.file}: ${file.fileName}\n${this.text.model}: ${this.model}\n${this.text.version}: ${this.version}\n\n${this.text.confirmText}`,confirmColor:'#d86a32',success:r=>resolve(!!r.confirm),fail:()=>resolve(false)}));if(!ok)return
   this.upgrading=true;this.progress=0;this.status=this.text.upgrading;uni.setKeepScreenOn({keepScreenOn:true})
   try{await invoke(api.ringOta,{path:file.filePath})}catch(e){this.upgrading=false;this.status=e.errMsg||String(e);uni.showModal({title:this.text.failed,content:this.status,showCancel:false})}finally{if(!this.upgrading)uni.setKeepScreenOn({keepScreenOn:false})}
  }
 }
}
</script>

<style scoped>
.firmware-page{padding-bottom:60rpx}.page-heading{padding:10rpx 4rpx 28rpx}.page-title{font-size:40rpx;font-weight:700}.page-subtitle{margin-top:8rpx;color:#87928d;font-size:24rpx}.warning-card{padding:24rpx 26rpx;border:2rpx solid #f0d5b9;border-radius:22rpx;background:#fff8ee}.warning-title{color:#ae632b;font-size:27rpx;font-weight:650}.warning-text{margin-top:9rpx;color:#9b7659;font-size:23rpx;line-height:1.55}.device-info-card,.validation-card{padding:0 26rpx}.info-row{display:flex;align-items:center;justify-content:space-between;min-height:82rpx;border-bottom:1rpx solid #edf1ef;color:#727d78;font-size:25rpx}.info-row:last-child{border-bottom:0}.info-row text:last-child{max-width:430rpx;color:#27322d;text-align:right;word-break:break-all}.info-row .connected{color:#0c9568}.info-row .disconnected{color:#c55c52}.file-heading{display:flex;align-items:flex-end;justify-content:space-between}.import-button{min-width:180rpx;margin:0 0 16rpx;padding:0 24rpx;border-radius:999rpx;background:#e1f2eb;color:#0a865e;font-size:24rpx;line-height:66rpx}.file-list{overflow:hidden}.file-cell{display:flex;align-items:center;min-height:122rpx;padding:22rpx 24rpx;box-sizing:border-box;border-bottom:1rpx solid #edf1ef}.file-cell:last-child{border-bottom:0}.file-cell.selected{background:#f0faf6}.file-symbol{display:flex;align-items:center;justify-content:center;width:62rpx;height:62rpx;flex:none;border-radius:18rpx;background:#e3f2ec;color:#13845f;font-size:27rpx;font-weight:700}.file-main{min-width:0;flex:1;margin-left:20rpx}.file-name{font-size:27rpx;font-weight:620;line-height:1.45;word-break:break-all}.file-meta,.file-date{margin-top:6rpx;color:#82908a;font-size:21rpx}.file-check{width:40rpx;color:#0c9568;font-size:31rpx;text-align:right}.validation-row{display:flex;align-items:center;justify-content:space-between;min-height:106rpx}.validation-main{min-width:0;flex:1;padding-right:24rpx}.validation-title{font-size:27rpx;font-weight:600}.validation-subtitle{margin-top:6rpx;color:#8c9792;font-size:21rpx;line-height:1.45;word-break:break-all}.progress-card{margin-top:30rpx;padding:24rpx 26rpx;border-radius:22rpx;background:#fff}.progress-header{display:flex;justify-content:space-between;color:#69766f;font-size:23rpx}.progress-header text:first-child{max-width:560rpx}.progress-track{height:12rpx;margin-top:18rpx;overflow:hidden;border-radius:999rpx;background:#e8efec}.progress-fill{height:100%;border-radius:999rpx;background:linear-gradient(90deg,#18ad79,#0b8b62);transition:width 160ms ease}.upgrade-button{margin-top:28rpx;border-radius:999rpx;background:#0c9568;color:#fff;font-size:27rpx}.upgrade-button[disabled]{background:#b8c9c1;color:rgba(255,255,255,.9)}
</style>
