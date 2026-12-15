const forms = {
  zh: ['无屏戒指', '有屏戒指', '无屏手链', '有屏手链', '无屏手环', '有屏手环', '手表'],
  en: ['Screenless ring', 'Ring with display', 'Screenless bracelet', 'Bracelet with display', 'Screenless band', 'Band with display', 'Watch']
}
const colors = {
  zh: ['未设置', '黑色', '粉色', '红色', '银色', '金色'],
  en: ['Unset', 'Black', 'Pink', 'Red', 'Silver', 'Gold']
}
const colorHex = ['', '#34383c', '#dc91ae', '#c74b49', '#aab6c1', '#c69a47']
const chargeStates = {
  zh: ['未充电', '充电中', '已充满'],
  en: ['Not charging', 'Charging', 'Fully charged']
}

export function colorOptions(locale) {
  return colors[locale].map((label, code) => `${label} (${code})`)
}

function sizeText(size, locale) {
  if (!Number.isInteger(size) || size < 0) return ''
  if (size === 0) return locale === 'zh' ? '尺寸未设置' : 'Size unset'
  return locale === 'zh' ? `${size} 号` : `Size ${size}`
}

export function scanDetails(device, locale) {
  const { deviceForm, deviceBodyColor, deviceSize, batteryStatus } = device
  return {
    charge: chargeStates[locale][batteryStatus] || '',
    swatch: colorHex[deviceBodyColor] || '',
    appearance: [
      forms[locale][deviceForm],
      deviceBodyColor === 0 ? (locale === 'zh' ? '颜色未设置' : 'Color unset') : colors[locale][deviceBodyColor],
      sizeText(deviceSize, locale)
    ].filter(Boolean).join(' · ')
  }
}

// Only a connected power query or battery event supplies the percentage and charging flag.
export function powerText(device, locale) {
  if (!device || device.power == null) return '--'
  const state = typeof device.charging === 'boolean' ? chargeStates[locale][device.charging ? 1 : 0] : ''
  return [`${device.power}%`, state].filter(Boolean).join(' · ')
}

export function firmwareRows(device, locale) {
  if (!device) return []
  const firmware = device.firmware || {}
  const menu = device.supportMenu || {}
  const zh = locale === 'zh'
  const color = firmware.deviceBodyColor
  return [
    { key: 'customerModel', title: zh ? '客户型号' : 'Customer model', value: firmware.customerModel, editable: menu.isSupportCustomerModel },
    { key: 'deviceForm', title: zh ? '产品形态' : 'Product form', value: forms[locale][firmware.deviceForm] },
    { key: 'deviceBodyColor', title: zh ? '外观颜色' : 'Body color', value: colorOptions(locale)[color], swatch: colorHex[color], editable: menu.isSupportDeviceBodyColor },
    { key: 'deviceSize', title: zh ? '设备尺寸' : 'Device size', value: sizeText(firmware.deviceSize, locale), editable: menu.isSupportDeviceSize }
  ].filter(row => row.value || row.editable)
}
