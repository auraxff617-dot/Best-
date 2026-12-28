# Building the AZ CRAZY 3D Android APK

This project includes both:
1. **Installable Android PWA** (ready immediately via **INSTALL APP** button on Chrome/Edge Android — launches fullscreen in landscape with offline caching).
2. **Complete native Android project** (`/android` + `capacitor.config.ts`) configured for:
   - App name: `AZ CRAZY 3D`
   - Orientation: `sensorLandscape` (locked landscape)
   - Fullscreen sticky immersive mode with screen keep-awake
   - Hardware-accelerated WebGL WebView (`LAYER_TYPE_HARDWARE`)
   - Custom launcher icons in `mipmap-mdpi` through `mipmap-xxxhdpi`

> Note: Compiling a binary `.apk` requires Java JDK 17 and the Android SDK (`sdkmanager` / Gradle), which are not installed in this cloud environment. Run the steps below locally or in Android Studio to generate the `.apk`.

## Option 1 — Quick Build with Android Studio
1. Run `npm install && npm run build`
2. Copy the built `dist/` folder into `android/app/src/main/assets/public/`
   ```bash
   mkdir -p android/app/src/main/assets/public
   cp -r dist/* android/app/src/main/assets/public/
   ```
3. Open the `android/` folder in **Android Studio**.
4. Wait for Gradle sync, then choose **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
5. Your installable APK is created at:
   `android/app/build/outputs/apk/debug/app-debug.apk`

## Option 2 — Command Line (with JDK 17 + Android SDK installed)
```bash
npm run build
mkdir -p android/app/src/main/assets/public
cp -r dist/* android/app/src/main/assets/public/
cd android
gradle assembleDebug
```
