# CareAnywhere for Android

The Android app packages the existing React screens in its APK. The Assistant, account screens, and nearby healthcare page can open without internet. Chat replies, account operations, saved conversations, and live map data still require an internet connection.

## Build a test APK

Install the existing React dependencies with `npm ci` from `frontEnd/react`. Open this Android project in Android Studio with JDK 17 or 21. Install Android SDK Platform 36 and Build-Tools 36.0.0 through SDK Manager.

From this directory on Windows, run:

```powershell
.\gradlew.bat assembleDebug
```

The Android build runs the React production build and packages it automatically. The APK is written to `app/build/outputs/apk/debug/app-debug.apk`. The app uses the existing public Render API by default. Set the `VITE_SERVER_URL` environment variable before building to use a different backend origin.

Install the APK on an Android 8 or later device and open it in airplane mode to check the screens. Turn internet access back on to verify chat, account cookies, file picking, camera, microphone, location, and live maps on the device. Speech recognition depends on the device's Android WebView support.
