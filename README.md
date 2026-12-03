# FreeSpin

FreeSpin is an offline-friendly activity wheel for picking something fun to do in your free time. It is built with React, Vite and Capacitor; activities and sound preferences stay on your device.

## Run locally

Requires Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Run a production web build with:

```sh
npm run build
npm run preview
```

## Android

Install Android Studio and its Android SDK, and use JDK 21. Add the native Android project once, then build and sync the app:

```sh
npm ci
npx cap add android
npm run build
npx cap sync android
```

Open the project in Android Studio with `npm run android:open`, or build a debug APK from the project root:

```powershell
.\android\gradlew.bat -p android assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. The GitHub Actions workflow builds and uploads the same debug APK on pushes to `main` and on manual runs. Debug builds do not need signing credentials.

The wheel, generated sound effects and activity management work without a network connection. No account or backend is used.
