# Owner's smart mirror

## Start on this Windows laptop

1. Open the Smart mirror folder in File Explorer. If using the ZIP, extract it first.
2. Double-click Start-Mirror.cmd once. Leave the console alone while Android starts. It may take several minutes. The launcher uses MusicPlay with both cameras off.
3. Apple Music opens briefly on a cold start to restore the media session. Wait for Chrome inside Android to open http://localhost:8080/ . If needed, enter that address in Android Chrome. Windows Chrome uses a different localhost.
4. Tap Switch profile, select Owner and tap Open dashboard.
5. Tap Play. Tap the artwork for the large player. Scroll down for the QR code. If Play stays paused after a fresh boot, open Apple Music inside Android, start a song there once and return to Chrome via Recent Apps. The QR code opens music on the phone.
6. Close the emulator window to stop it. Do not wipe Android data or clear Chrome storage. That can remove sign-ins and local profiles.

## If startup fails

The existing SDK, emulator, MusicPlay virtual disk and test signing key live under %LOCALAPPDATA\SmartMirror. The source backup excludes your virtual device. It cannot recreate a deleted virtual device. Keep a private backup of that folder while the emulator is closed. It contains signed-in account data. Do not share it.

If Android opens but the page refuses to connect, open Termux in Android and enter these two lines, pressing Enter after each.

    cd ~/MagicMirror
    node --run server

Leave Termux running and return to Chrome. If the port is already in use, try reloading Chrome. For an offline player, check Android Settings > Notification access for Mirror Music. This permission allows reading notifications. The companion uses it to locate the Apple Music session.

## Read the code in this order

1. Start-Mirror.cmd runs Start-Mirror.ps1. The script starts or reconnects to MusicPlay, checks for the local Node server and opens Chrome. It uses ADB server 5041 and device 127.0.0.1:5587.
2. In Android Termux, the upstream MagicMirror installation is in ~/MagicMirror. Its config/config.js includes {module:"MirrorLab",position:"fullscreen_above"} in modules. The custom files run from modules/MirrorLab.
3. MirrorLab.js handles the welcome screen, profile selection, camera checks, face setup and dashboard. Search for createMirrorNotes for the drawing and messages code.
4. Studio.js handles profile settings, widgets and personal apps. Search for syncPlayer for the dashboard controls, open(name) for the expanded player and display() for the QR selector. The CSS is inside the JavaScript files.
5. qrcode.js is a third-party QR library. The third-party face.js and face model files are already in the Android module directory. They are not custom code or included in the ZIP.
6. MirrorMusic/AndroidManifest.xml registers the Android app and notification listener. Main.java contains setup and the test session. Bridge.java handles local requests on port 18765, reads track and artwork information and sends media keys to Apple Music. Volume changes affect Android media volume. All mirror profiles share the active Android music session.
7. MirrorMusic/MirrorMusic.apk is the local compiled test app. GitHub contains its source and build script.

## Apply edits on this laptop

1. Back up your source. Start the mirror. Open PowerShell in the folder containing this guide.
2. After editing JavaScript, run .\Update-Mirror.ps1 and refresh Android Chrome. This overwrites the three deployed JavaScript files.
3. Only after changing Java or the manifest, run .\Build-Music.ps1 to rebuild and reinstall the Android test app using the existing SDK, Java tools and local test key. These scripts target this laptop only.

## Playback test

With Apple Music already initialized, five separate Chrome reloads each began paused. After selecting Owner and tapping dashboard Play, Android reported playing at three and five seconds, then paused after tapping Pause. This checks session state, not speaker output, automatic playback, or five cold boots.


## Optional meeting sync

1. In Outlook for Android, sign in, open Settings, choose your account and enable Sync calendars under Calendar. Android Google calendars can also appear if calendar sync is on.
2. In Mirror Music, choose Allow read access to Android calendars and approve Calendar access. Notification access keeps the companion service running.
3. On the mirror, select your profile, open Apps > Calendar and refresh. Tap + beside each desired calendar. Tap a selected calendar again to remove it.
4. The dashboard displays the next timed meeting. The calendar lists up to 60 timed events per selected calendar over the next seven days. It checks the local Android calendar every five minutes. Outlook and Google control when Android receives changes.

The companion requests read access to all Android calendars. Its calendar endpoints are shared across profiles. Selecting a profile or hiding meeting titles only filters the display. Other people using this device can select a different profile or calendar. Leave sync off on an untrusted device.
