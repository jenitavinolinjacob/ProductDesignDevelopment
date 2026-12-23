import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const androidDirectory = path.join(root, 'android')
const isWindows = process.platform === 'win32'
const command = isWindows ? process.env.ComSpec || 'cmd.exe' : 'sh'
const args = isWindows
  ? ['/d', '/s', '/c', 'gradlew.bat assembleDebug']
  : ['./gradlew', 'assembleDebug']

const result = spawnSync(command, args, {
  cwd: androidDirectory,
  stdio: 'inherit',
  windowsHide: true,
})

if (result.error) {
  console.error(`Unable to start the Android Gradle build: ${result.error.message}`)
  process.exitCode = 1
} else if (result.signal) {
  console.error(`Android Gradle build stopped by ${result.signal}.`)
  process.exitCode = 1
} else {
  process.exitCode = result.status ?? 1
}
