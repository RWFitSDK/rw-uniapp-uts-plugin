<template>
 <view class="page history-page">
  <view class="summary-card"><view class="summary-label">{{ text.latest }} {{ title }}</view><view class="summary-value">{{ latestValue }}</view><view class="summary-time">{{ latestTime }}</view></view>
  <template v-if="definition && definition.metric">
   <view class="section-title">{{ text.realtime }}</view><view class="card control-card"><view class="control-row"><view class="control-main"><view class="control-title">{{ title }} {{ text.measurement }}</view><view class="control-subtitle">{{ measuring?text.measuringTip:text.measureTip }}</view></view><view class="status-pill" :class="{active:measuring}">{{ measuring?text.measuring:text.notStarted }}</view></view><button class="measurement-button" :class="{stop:measuring}" :loading="busy" :disabled="!connected||busy" @click="toggleMeasure">{{ measuring?text.stop:text.start }}</button></view>
  </template>
  <view class="section-title">{{ text.history }}<text class="section-caption">{{ records.length }} {{ text.items }}</text></view>
  <view v-if="records.length" class="card history-list"><view v-for="(item,index) in records" :key="index" class="history-cell"><view class="timeline"><view class="timeline-dot"></view><view v-if="index<records.length-1" class="timeline-line"></view></view><view class="history-main"><view class="history-value">{{ item.value }}</view><view class="history-summary">{{ item.summary }}</view></view><view class="history-time">{{ item.time }}</view></view></view>
  <view v-else class="card empty-card"><view class="empty-orbit"><view class="empty-dot"></view></view><view class="empty-title">{{ text.empty }} {{ title }}</view><view class="empty-text">{{ text.emptyTip }}</view></view>
 </view>
</template>
<script>
import { HEALTH_TYPES } from '@/common/catalog.js'
import { getLocale, formatTime } from '@/common/locale.js'
import { subscribe, snapshot, measure } from '@/common/rwfit.js'
const copy={zh:{latest:'最近一次',realtime:'实时检测',measurement:'实时检测',measuringTip:'检测中，收到的数据会更新上方实时值',measureTip:'由设备开始单次实时测量',measuring:'检测中',notStarted:'未开始',start:'开始检测',stop:'结束检测',history:'历史记录',items:'条',empty:'暂无',emptyTip:'请回到首页下拉同步，设备中的历史数据会显示在这里。',synced:'设备同步数据',dailyTotal:'当日累计',hourlySteps:'小时计步明细',connect:'请先连接设备'},en:{latest:'Latest',realtime:'Real-time measurement',measurement:'measurement',measuringTip:'Incoming values update the live result above',measureTip:'Start a single measurement on the ring',measuring:'Measuring',notStarted:'Not started',start:'Start',stop:'Stop',history:'History',items:'items',empty:'No',emptyTip:'Pull down on Home to sync history from the device.',synced:'Synced from device',dailyTotal:'Daily total',hourlySteps:'Hourly steps',connect:'Connect the device first'}}
function timeOf(value){return Number(value&&(
 value.time||value.timestamp||value.timestampSec||value.endTime||value.startTime
))||0}
function valueOf(type,record){
 // Day totals (totalSteps, totalCount, duration, ...) live on the record
 // itself; the per-interval items[] entries use different field names
 // (e.g. "steps"/"count"), so these two types must read the record directly.
 if(type==='step')return record&&record.totalSteps!=null?record.totalSteps:null
 if(type==='muslimCount')return record&&record.totalCount!=null?record.totalCount:null
 if(type==='sleep')return record&&record.duration!=null?`${Math.round(Number(record.duration))} min`:null
 const items=record&&Array.isArray(record.items)?record.items:[];const item=items.length?items.slice().sort((a,b)=>timeOf(b)-timeOf(a))[0]:record||{}
 const keys={hr:'hr',bo:'bloodOxy',hrv:'hrv',pressure:'pressure',bloodSugar:'bloodSugar',temp:'temp'}
 if(type==='bp')return item.systolic!=null?`${item.systolic}/${item.diastolic||0}`:null
 const key=keys[type];return key&&item[key]!=null?item[key]:null
}
function itemTime(day,item,index){
 const direct=timeOf(item);if(direct)return direct
 const base=timeOf(day);const interval=Number(day&&day.activityDataInterval||60)*60;const slot=Number(item&&item.index!=null?item.index:index)
 return base<100000000000?base+slot*interval:base+slot*interval*1000
}
function displayRecords(list,type,definition,text){
 if(type!=='step')return list.map(record=>({value:`${valueOf(type,record)??'--'}${definition.unit?` ${definition.unit}`:''}`,summary:text.synced,time:formatTime(timeOf(record)||Date.now())}))
 const result=[]
 list.forEach(day=>{
  const dayTime=timeOf(day)
  result.push({value:`${day&&day.totalSteps!=null?day.totalSteps:0}${definition.unit?` ${definition.unit}`:''}`,summary:text.dailyTotal,time:formatTime(dayTime||Date.now())})
  const items=day&&Array.isArray(day.items)?day.items.slice():[]
  items.sort((a,b)=>itemTime(day,b,0)-itemTime(day,a,0)).forEach((item,index)=>{const time=itemTime(day,item,index);result.push({value:`${item&&item.steps!=null?item.steps:0}${definition.unit?` ${definition.unit}`:''}`,summary:text.hourlySteps,time:formatTime(time||Date.now())})})
 })
 return result
}
export default{
 data(){return{locale:getLocale(),type:'',definition:null,title:'',connected:false,measuring:false,busy:false,records:[],latestValue:'--',latestTime:'--'}},computed:{text(){return copy[this.locale]}},
 onLoad(options){this.type=options.type||'hr';this.definition=HEALTH_TYPES.find(item=>item.type===this.type)||HEALTH_TYPES[1];this.title=this.definition[this.locale];uni.setNavigationBarTitle({title:`${this.title} ${this.text.history}`});this.unsubscribe=subscribe(state=>this.applyState(state))},onShow(){this.applyState(snapshot())},onUnload(){if(this.unsubscribe)this.unsubscribe()},
 methods:{applyState(state){this.connected=state.connected;this.measuring=state.measuringType===this.type;const realtime=state.realtime[this.type];const list=Array.isArray(state.health[this.type])?state.health[this.type].slice().sort((a,b)=>timeOf(b)-timeOf(a)):[];this.records=displayRecords(list,this.type,this.definition,this.text);if(realtime){this.latestValue=this.type==='bp'?`${realtime.dataValue}/${realtime.diastolic||0} ${this.definition.unit}`:`${realtime.dataValue} ${this.definition.unit}`;this.latestTime=formatTime(realtime.receivedAt)}else if(list.length){this.latestValue=`${valueOf(this.type,list[0])??'--'}${this.definition.unit?` ${this.definition.unit}`:''}`;this.latestTime=formatTime(timeOf(list[0])||Date.now())}else{this.latestValue='--';this.latestTime=this.text.emptyTip}},async toggleMeasure(){if(!this.connected)return uni.showToast({title:this.text.connect,icon:'none'});this.busy=true;try{await measure(this.type,this.definition.metric,!this.measuring);uni.showToast({title:this.measuring?this.text.start:this.text.stop,icon:'success'})}catch(e){uni.showToast({title:e.errMsg||String(e),icon:'none'})}finally{this.busy=false}}}
}
</script>
<style scoped>
.history-page{padding-top:18rpx}.summary-card{padding:36rpx 32rpx;border-radius:28rpx;background:linear-gradient(140deg,#173f32,#0c8d64);color:#fff;box-shadow:0 14rpx 36rpx rgba(12,103,75,.19)}.summary-label{color:rgba(255,255,255,.72);font-size:23rpx}.summary-value{margin-top:18rpx;font-size:48rpx;line-height:64rpx;font-weight:700}.summary-time{margin-top:8rpx;color:rgba(255,255,255,.68);font-size:22rpx}.control-card{padding:26rpx}.control-row{display:flex;align-items:center;justify-content:space-between}.control-main{flex:1;margin-right:20rpx}.control-title{font-size:28rpx;font-weight:620}.control-subtitle{margin-top:8rpx;color:#8d9792;font-size:22rpx;line-height:32rpx}.status-pill{padding:8rpx 16rpx;border-radius:999rpx;background:#eef2f0;color:#87918c;font-size:21rpx}.status-pill.active{background:#dcf3e9;color:#087d59}.measurement-button{margin-top:24rpx;border-radius:999rpx;background:#0c9b6c;color:#fff;font-size:25rpx}.measurement-button.stop{background:#fff0f0;color:#c64b4b}.history-cell{display:flex;min-height:112rpx;padding:22rpx 24rpx 22rpx 12rpx;box-sizing:border-box}.timeline{position:relative;width:48rpx;flex:none}.timeline-dot{position:absolute;top:12rpx;left:18rpx;z-index:1;width:14rpx;height:14rpx;border:5rpx solid #d8eee5;border-radius:50%;background:#0c9b6c}.timeline-line{position:absolute;top:34rpx;bottom:-34rpx;left:29rpx;width:2rpx;background:#deebe5}.history-main{flex:1;min-width:0;margin-left:10rpx}.history-value{font-size:30rpx;font-weight:620}.history-summary{margin-top:7rpx;color:#929c97;font-size:22rpx}.history-time{width:190rpx;margin-left:18rpx;color:#7e8984;font-size:21rpx;line-height:32rpx;text-align:right}.empty-orbit{position:relative;width:80rpx;height:80rpx;margin:0 auto 24rpx;border:3rpx solid #d4e5dd;border-radius:50%}.empty-dot{position:absolute;top:5rpx;left:50%;width:14rpx;height:14rpx;border-radius:50%;background:#0c9b6c}
</style>
