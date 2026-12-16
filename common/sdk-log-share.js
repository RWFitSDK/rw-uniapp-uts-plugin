// Demo only. Keep compression and the system share sheet out of rwfit-ble.
import { getSdkLogPath } from '@/uni_modules/rwfit-ble'
// #ifdef APP-HARMONY
import { shareLatestLog } from '@/uni_modules/rwfit-demo-share'
// #endif
// #ifdef APP-PLUS
import { local } from './locale.js'

const exportRoot = '_doc/rwfit_sdk_logs'
const lifetime = 24 * 60 * 60 * 1000

function resolveEntry(url) {
  return new Promise((resolve, reject) => plus.io.resolveLocalFileSystemURL(url, resolve, reject))
}

function createDirectory(parent, name) {
  return new Promise((resolve, reject) => parent.getDirectory(name, { create: true }, resolve, reject))
}

function list(directory) {
  return new Promise((resolve, reject) => directory.createReader().readEntries(resolve, reject))
}

function remove(directory) {
  return new Promise(resolve => directory.removeRecursively(resolve, resolve))
}

async function cleanExports(root) {
  const cutoff = Date.now() - lifetime
  for (const entry of await list(root)) {
    const match = /^export_(\d+)_([a-f0-9]+)$/.exec(entry.name)
    if (entry.isDirectory && match && Number(match[1]) < cutoff) await remove(entry)
  }
}

async function androidLogFiles(path) {
  let source
  try {
    source = await resolveEntry('file://' + path)
  } catch (error) {
    // HBuilderX 5.39 on Android reports a missing SDK directory as 14.
    const code = Number(error.code)
    if (code === 1 || code === 14) return []
    throw error
  }
  return (await list(source)).filter(file => file.isFile && /\.log$/i.test(file.name))
}

// DeviceLog is outside the 5+ _doc directory. Use Foundation for the SDK
// files only: the iOS 5+ FileEntry.getParent bridge can abort the process.
function iosLogFiles(manager, path) {
  const ios = plus.ios
  if (!ios.invoke(manager, 'fileExistsAtPath:', path)) return []
  const names = ios.invoke(manager, 'contentsOfDirectoryAtPath:error:', path, null)
  if (!names) throw new Error('Cannot read the iOS SDK log directory')
  const count = ios.invoke(names, 'count')
  const files = []
  for (let i = 0; i < count; i++) {
    const name = ios.invoke(names, 'objectAtIndex:', i)
    if (!/\.txt$/i.test(name)) continue
    const source = path + '/' + name
    const attrs = ios.invoke(manager, 'attributesOfItemAtPath:error:', source, null)
    if (attrs && ios.invoke(attrs, 'fileType') === 'NSFileTypeRegular') files.push(name)
  }
  return files
}

async function archiveLogs(path) {
  const root = await createDirectory(await resolveEntry('_doc/'), 'rwfit_sdk_logs')
  await cleanExports(root)
  const isIOS = plus.os.name === 'iOS'
  const manager = isIOS ? plus.ios.invoke('NSFileManager', 'defaultManager') : null
  const logs = isIOS ? iosLogFiles(manager, path) : await androidLogFiles(path)
  if (!logs.length) return null

  // Snapshot only SDK logs. Keep the archive alive for the receiving app.
  const id = 'export_' + Date.now() + '_' + Math.random().toString(16).slice(2)
  const folder = await createDirectory(root, id)
  const base = exportRoot + '/' + id
  const zip = base + '/rwfit_sdk_log.zip'
  try {
    const stage = await createDirectory(folder, 'logs')
    if (isIOS) {
      const target = plus.io.convertLocalFileSystemURL(base + '/logs')
      for (const name of logs) {
        const copied = plus.ios.invoke(manager, 'copyItemAtPath:toPath:error:', path + '/' + name, target + '/' + name, null)
        if (!copied) throw new Error('Cannot copy the iOS SDK log')
      }
    } else {
      for (const file of logs) {
        await new Promise((resolve, reject) => file.copyTo(stage, file.name, resolve, reject))
      }
    }
    await new Promise((resolve, reject) => plus.zip.compress(base + '/logs', zip, resolve, reject))
    await remove(stage)
    return plus.io.convertLocalFileSystemURL(zip)
  } catch (error) {
    await remove(folder)
    throw error
  }
}

function shareAndroid(path) {
  const android = plus.android
  const activity = android.runtimeMainActivity()
  const Intent = android.importClass('android.content.Intent')
  const file = android.newObject('java.io.File', path)
  const authority = android.invoke(activity, 'getPackageName') + '.dc.fileprovider'
  const uri = android.invoke('androidx.core.content.FileProvider', 'getUriForFile', activity, authority, file)
  if (!uri) throw new Error('Unable to share the ZIP with FileProvider')
  const intent = new Intent(Intent.ACTION_SEND)
  intent.setType('application/zip')
  intent.putExtra(Intent.EXTRA_STREAM, uri)
  intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
  const chooser = Intent.createChooser(intent, local('分享 SDK 日志', 'Share SDK logs'))
  android.invoke(activity, 'startActivity', chooser)
}

// #endif

export async function shareSdkLogs(showIOS) {
  const directory = await new Promise((success, fail) => getSdkLogPath({ success, fail }))
  // #ifdef APP-HARMONY
  return new Promise((resolve, reject) => {
    shareLatestLog(directory, status => {
      if (status === 'empty') resolve(false)
      else if (status === 'opened') resolve(true)
      else reject(new Error('HarmonyOS log sharing failed'))
    })
  })
  // #endif
  // #ifdef APP-PLUS
  const path = await archiveLogs(directory)
  if (!path) return false
  if (plus.os.name === 'iOS') showIOS(path)
  else shareAndroid(path)
  return true
  // #endif
}
