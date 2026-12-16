<script>
import { ensureInitialized } from '@/common/rwfit.js'
// #ifdef MP-WEIXIN
import { onSdkLog } from '@/uni_modules/rwfit-ble'
// #endif

export default {
  onLaunch() {
    console.log('RWFIT BLE Demo launched')
    // #ifdef MP-WEIXIN
    onSdkLog(log => console.log('[RWFIT][SDK]', log.timestamp, log.type, log.message))
    // #endif
    ensureInitialized().catch(error => console.error('RWFIT initialize failed', error))
  }
}
</script>

<style>
page {
  min-height: 100%;
  background: #f4f7f5;
  color: #18221e;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
button::after { border: none; }
.page { min-height: 100vh; padding: 28rpx 28rpx 56rpx; box-sizing: border-box; }
.section-title { margin: 38rpx 4rpx 18rpx; font-size: 30rpx; line-height: 42rpx; font-weight: 650; }
.section-caption { margin-left: 12rpx; color: #8a948f; font-size: 23rpx; font-weight: 400; }
.card { overflow: hidden; border-radius: 24rpx; background: #fff; box-shadow: 0 8rpx 30rpx rgba(25,60,45,.055); }
.cell { display: flex; align-items: center; min-height: 104rpx; padding: 20rpx 26rpx; box-sizing: border-box; background: #fff; }
.cell + .cell { border-top: 1rpx solid #edf0ee; }
.cell-main { flex: 1; min-width: 0; }
.cell-title { color: #1c2823; font-size: 29rpx; line-height: 40rpx; }
.cell-subtitle { margin-top: 5rpx; color: #929c97; font-size: 23rpx; line-height: 32rpx; }
.cell-value { margin-left: 18rpx; color: #66716c; font-size: 25rpx; }
.chevron { margin-left: 14rpx; color: #bdc5c1; font-size: 34rpx; }
.empty-card { padding: 72rpx 32rpx; text-align: center; }
.empty-title { font-size: 30rpx; font-weight: 600; }
.empty-text { margin-top: 12rpx; color: #909a95; font-size: 24rpx; line-height: 36rpx; }
.primary-button { margin-top: 30rpx; border-radius: 999rpx; background: #0c9b6c; color: #fff; font-size: 27rpx; }
.device-card { display: flex; align-items: center; padding: 28rpx; border-radius: 26rpx; background: linear-gradient(140deg,#173f32,#0c8d64); color: #fff; }
.ring-icon { display: flex; align-items: center; justify-content: center; width: 72rpx; height: 72rpx; border: 8rpx solid rgba(255,255,255,.78); border-radius: 50%; box-sizing: border-box; }
.device-main { flex: 1; min-width: 0; margin-left: 24rpx; }
.device-name { font-size: 30rpx; font-weight: 650; }
.device-address { overflow: hidden; margin-top: 8rpx; color: rgba(255,255,255,.65); font-size: 21rpx; text-overflow: ellipsis; white-space: nowrap; }
.device-state { padding: 8rpx 16rpx; border-radius: 999rpx; background: rgba(255,255,255,.15); font-size: 21rpx; }
</style>
