const STORAGE_KEY = 'rwfit-firmware-files-v1'
const MAX_FILE_COUNT = 10
const MAX_FILE_SIZE = 20 * 1024 * 1024

function save(files) { uni.setStorageSync(STORAGE_KEY, files) }

export function getFirmwareFiles() {
  const value = uni.getStorageSync(STORAGE_KEY)
  return (Array.isArray(value) ? value : []).sort((a, b) => Number(b.importedAt || 0) - Number(a.importedAt || 0))
}

function makeFile(path, name, size = 0) {
  const importedAt = Date.now()
  return { id: `${importedAt}-${Math.random().toString(16).slice(2)}`, fileName: name || path.split('/').pop() || 'firmware.bin', filePath: path, fileSize: Number(size) || 0, importedAt }
}

function ensureCapacity() {
  if (getFirmwareFiles().length >= MAX_FILE_COUNT) throw new Error(`最多保存 ${MAX_FILE_COUNT} 个固件文件`)
}

export function addFirmwarePath(path, name = '', size = 0) {
  if (!path) throw new Error('固件文件路径为空')
  ensureCapacity()
  const file = makeFile(path, name, size)
  save([file, ...getFirmwareFiles()])
  return file
}

export function importWeChatFirmware(source) {
  return new Promise((resolve, reject) => {
    try {
      if (!source || !source.path) throw new Error('没有可导入的固件文件')
      if (!source.size) throw new Error('固件文件为空')
      if (source.size > MAX_FILE_SIZE) throw new Error('固件文件不能超过 20MB')
      ensureCapacity()
      const manager = wx.getFileSystemManager()
      const directory = `${wx.env.USER_DATA_PATH}/rw-firmware`
      try { manager.accessSync(directory) } catch (_) { manager.mkdirSync(directory, true) }
      const destination = `${directory}/${Date.now()}_${Math.floor(Math.random() * 100000)}`
      manager.copyFile({
        srcPath: source.path,
        destPath: destination,
        success: () => {
          const file = makeFile(destination, source.name, source.size)
          save([file, ...getFirmwareFiles()])
          resolve(file)
        },
        fail: reject
      })
    } catch (error) { reject(error) }
  })
}

export function removeFirmwareFile(id) {
  const files = getFirmwareFiles()
  const target = files.find(item => item.id === id)
  // #ifdef MP-WEIXIN
  if (target && target.filePath) {
    try { wx.getFileSystemManager().unlinkSync(target.filePath) } catch (_) {}
  }
  // #endif
  const remaining = files.filter(item => item.id !== id)
  save(remaining)
  return remaining
}

export function firmwareNameMatchesModel(fileName, deviceModel) {
  const normalize = value => String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  const name = normalize(fileName)
  const model = normalize(deviceModel)
  return !!name && !!model && name.includes(model)
}

export function formatFileSize(size) {
  const value = Number(size) || 0
  if (!value) return '--'
  if (value >= 1024 * 1024) return `${(value / 1024 / 1024).toFixed(2)} MB`
  return `${Math.max(1, Math.ceil(value / 1024))} KB`
}

export function formatImportedAt(timestamp) {
  const date = new Date(Number(timestamp) || 0)
  const pad = value => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}
