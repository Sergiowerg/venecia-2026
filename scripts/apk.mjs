// Compila el APK de Android: web en modo "android" → cap sync → Gradle (assembleDebug).
// Usa el Java y el SDK que instala Android Studio si JAVA_HOME / ANDROID_HOME no están definidos.
import { execSync } from 'node:child_process'
import { existsSync } from 'node:fs'

const env = { ...process.env }
const studioJbr = ['C:/Program Files/Android/Android Studio/jbr', '/Applications/Android Studio.app/Contents/jbr/Contents/Home', '/opt/android-studio/jbr']
if (!env.JAVA_HOME || !existsSync(env.JAVA_HOME)) env.JAVA_HOME = studioJbr.find(existsSync) || env.JAVA_HOME
const sdks = [env.ANDROID_HOME, env.ANDROID_SDK_ROOT, env.LOCALAPPDATA && env.LOCALAPPDATA + '/Android/Sdk', env.HOME && env.HOME + '/Library/Android/sdk', env.HOME && env.HOME + '/Android/Sdk'].filter(Boolean)
env.ANDROID_HOME = sdks.find(existsSync) || env.ANDROID_HOME
const run = (cmd, cwd = '.') => execSync(cmd, { stdio: 'inherit', cwd, env })

run('npx vite build --mode android')
run('npx cap sync android')
const task = process.argv[2] === 'release' ? 'assembleRelease' : 'assembleDebug'
run((process.platform === 'win32' ? '.\\gradlew.bat ' : './gradlew ') + task + ' --no-daemon', 'android')
console.log('\nAPK en android/app/build/outputs/apk/')
