# Smart mirror

A touchscreen family dashboard for MagicMirror² with a local Android media companion. Includes profile selection, face matching, handwritten notes, themes, widgets and a full-screen music player. The companion controls an existing Apple Music session. It does not stream music itself.

## Project layout

- MirrorLab.js handles welcome, profile selection, camera checks and drawing.
- Studio.js renders profile settings, personal apps and the music player.
- MirrorMusic contains the Android Java sources and manifest.
- qrcode.js is Kazuhiko Arase's MIT-licensed QR Code Generator. Its license header is preserved.
- The PowerShell scripts target an existing Windows emulator setup. See [the operator guide](Mirror-Guide.md).

## Dependencies and setup

This repository backs up the custom source. It does not provision an emulator or include account data. Use a separate installation of MagicMirror² with Node in Termux. Under ~/MagicMirror/modules/MirrorLab place MirrorLab.js, Studio.js, qrcode.js and the face-api.js browser bundle named face.js. Supply the tiny face detector, tiny 68-point landmarks and face recognition model manifests and shards in that directory. The photo test requires separate local test images.

Add the following entry to the modules array in config/config.js and keep the server on localhost port 8080.

    { module: "MirrorLab", position: "fullscreen_above", config: { name: "Owner" } }

Start the server from ~/MagicMirror using node --run server and open http://localhost:8080/ on that Android device. Grant notification access to the companion only if you trust it. Sign into Apple Music separately.

The Windows scripts expect %LOCALAPPDATA%\SmartMirror with an existing MusicPlay AVD, SDK tools, a debuggable Termux installation and ADB on port 5041. Build-Music.ps1 additionally requires a JDK, android-13/android.jar, android-14 build tools, r8.jar and a private music-test.jks with MIRROR_KEYSTORE_PASSWORD supplied in the environment. Use a separate development key for a new installation.

## Privacy

The public defaults are examples. Keep personal configuration, biometric data, browser storage, app accounts, device images and signing keys private. Manual profile selection means the dashboard is unsuitable for protecting confidential data. Camera emulation is disabled in the launcher.

[Pages, seasonal borders, weather and transit setup](Modules.md)
