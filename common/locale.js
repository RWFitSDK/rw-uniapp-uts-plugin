let locale = uni.getStorageSync('rwfit-demo-locale') || 'zh'

export function getLocale() { return locale }

export function toggleLocale() {
  locale = locale === 'zh' ? 'en' : 'zh'
  uni.setStorageSync('rwfit-demo-locale', locale)
  const labels = locale === 'zh' ? ['首页', '设备'] : ['Home', 'Device']
  labels.forEach((text, index) => uni.setTabBarItem({ index, text }))
  return locale
}

export function local(zh, en) { return locale === 'zh' ? zh : en }

export function formatTime(value) {
  if (!value) return local('暂无记录', 'No records')
  const milliseconds = Number(value) < 100000000000 ? Number(value) * 1000 : Number(value)
  return new Date(milliseconds).toLocaleString(locale === 'zh' ? 'zh-CN' : 'en-US')
}
