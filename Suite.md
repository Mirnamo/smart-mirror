# Dashboard modules

Use **More** on the dashboard for radar, timer, prayer times, shopping, chores, calendar, video, YouTube and local remote control. Select **Settings** to choose pages per profile. Weather uses MMM-Meteo. The map and prayer times use the existing New York coordinates. Prayer times use calculation method 2. Review them against your local mosque before relying on them.

## Camera

1. Open Face setup from the welcome screen. Choose a profile and start the camera. Allow camera access when prompted.
2. Save one face in good light. Repeat for each person. Old templates remain in browser storage and are ignored by the new matcher.
3. Use Face sign-in for one scan. Alternatively enable the motion camera to watch for movement. This keeps the camera active and signs out after about a minute without movement or touch. Sitting still can trigger logout. Pause the camera to stop monitoring.
4. Use Switch profile if the scan fails. This is personalization, not an access control system.

The Android adaptation of MMM-Face-Recognition-SMAI sends frames over the local emulator bridge to SmaiBridge.py on the laptop. The bridge computes descriptors in memory. Enrollment stores a descriptor in the mirror browser. A standalone tablet needs a different inference host or an on-device port. No camera activity is required for Photo test.

## Optional connections

The staged checkout lives under %LOCALAPPDATA%\SmartMirror\addons\suite. Use Mirror-Packages.cmd from PowerShell to list modules with MMPM. Changes to the Windows copies require separate deployment to Android. Run Mirror-Packages.cmd --help for other commands.

Create connections.json in the parent addons folder only when ready. Include only the entries you actually use. The example below shows the keys. Never commit this file, generated configurations or pairing data. Connections here are shared by the mirror. Profile page switches only affect visibility. Keep individual calendars in the profile settings for private views.

~~~json
{
  "MyGCalendar":{"calendars":[{"url":"PRIVATE_ICAL_URL","name":"Family","color":"#4285f4"}]},
  "NotionCalendar":{"token":"INTERNAL_INTEGRATION_SECRET","dataSourceId":"DATA_SOURCE_ID","nameProperty":"Name","dateProperty":"Date"},
  "PublicTransit":{"global_stop_ids":"STOP_ID","apiKey":"TRANSIT_KEY"},
  "MyCommute":{"apiKey":"DIRECTIONS_KEY","origin":"START","destinations":[{"destination":"END","label":"Work"}]},
  "HomeConnect2":{"clientId":"CLIENT_ID"}
}
~~~

Grant Notion access to the selected data source. Home Connect needs QR pairing after activation. Check API billing and limits before enabling travel services. With MusicPlay running, run Apply-Connections.ps1 and restart the emulator. Keep administration local. The remote interface is at http://localhost:8080/remote.html inside Android.

## Rebuilding

Use the pinned repositories below in addons/suite, with addons/configured.js from the earlier setup. Install production npm dependencies in each module with lifecycle scripts disabled. Run node /path/to/MirrorSuite.cjs from suite. Copy the resulting module folders including dependencies, excluding Git metadata, into MagicMirror/modules. Preserve existing runtime data. Use suite-config.js as config/config.js. Use Update-Mirror.ps1 to sync the dashboard. The camera bridge expects a Windows virtual environment at %LOCALAPPDATA%\SmartMirror\smai with dlib-bin, face-recognition-models, face-recognition, numpy, pillow, click and setuptools below 81. The MMPM environment is at %LOCALAPPDATA%\SmartMirror\manager with a directory junction from ~/MagicMirror/modules to the suite folder. Install Git for Windows for basename support.

- [MMM-Chores](https://github.com/PierreGode/MMM-Chores/tree/21979a72f19e6acfe259ab187fd943ebd7f96df0)
- [MMM-Face-Recognition-SMAI](https://github.com/EbenKouao/MMM-Face-Recognition-SMAI/tree/ea0a5ededcb1b4ebdfa41430767e0916bdaaa31f)
- [MMM-HomeConnect2](https://github.com/HeikoGr/MMM-HomeConnect2/tree/0f62c50c998c5c65d2b3f02b4d9ccaf25f1f79eb)
- [MMM-KitchenTimer](https://github.com/bwente/MMM-KitchenTimer/tree/2a70109a66f9a97615cd6e94a8d76cafedea5436)
- [MMM-Meteo](https://github.com/FabienBounoir/MMM-Meteo/tree/488dcc1427313b80b96c3af3078087e3a02e928a)
- [MMM-Modulebar](https://github.com/Snille/MMM-Modulebar/tree/659c45b4a718e46187d054b5d9fc84aef72d8479)
- [MMM-MotionDetector](https://github.com/rejas/MMM-MotionDetector/tree/06c973c3cb402a6cd5ea5f7a0e2bc480579c54f1)
- [MMM-MyCommute](https://github.com/qistoph/MMM-MyCommute/tree/ebe3dfa14b6341b21f57cbbe39b0428276db695a)
- [MMM-MyGCalendar](https://github.com/johnster000/MMM-MyGCalendar/tree/4d118c69304d67033bb342fc80161a49066e7262)
- [MMM-MyPrayerTimes](https://github.com/htilburgs/MMM-MyPrayerTimes/tree/b57eac65e8ae2cbe7e1a7e18e08ef537a107da3f)
- [MMM-NeedList](https://github.com/johnster000/MMM-NeedList/tree/3abad0337a1be44cc3a20440f66513fc036c27dd)
- [MMM-NotionCalendar](https://github.com/JHWelch/MMM-NotionCalendar/tree/ec0fc1ed67d6741f3bc0dc0d6dae1ee273317888)
- [MMM-PublicTransit](https://github.com/thariq-shanavas/MMM-PublicTransit/tree/c86b65a711a21d6a994d0ae3544c9424577c46c5)
- [MMM-RAIN-MAP](https://github.com/jalibu/MMM-RAIN-MAP/tree/ff84bcedeeb5029c6663b4353d15db26a83201c3)
- [MMM-Remote-Control](https://github.com/Jopyth/MMM-Remote-Control/tree/bed9a50f7a68f91c30ae618a414853dcf38d68c2)
- [MMM-RemoteYoutube](https://github.com/DreamyChloe/MMM-RemoteYoutube/tree/53e55af45715c6595a116dfef13c512e3d2c63bd)
- [MMM-VideoPlayer](https://github.com/asimhsidd/MMM-VideoPlayer/tree/d67235562d2cb27d88ccbbdb589f346defc293ff)

## Family Mirror companion

Start the mirror and connect both devices to the same private Tailscale network. On the mirror select your profile, tap the phone icon in the lower Home toolbar, choose the person to receive your notes and tap **Show QR code**. Scan the invitation in regular Safari within five minutes. Check the profile name and recipient before saving the page. Use Share → Add to Home Screen as a Safari shortcut. If offered, switch off Open as Web App to keep the same Safari storage. Pair each partner separately from their own mirror profile.

The one-use invitation is replaced with a persistent HttpOnly cookie and the browser removes the invitation from the address. Reopening the saved /app page renews the cookie. Clearing site data, switching browser storage, losing the host data file, pairing a replacement for the same sender and recipient, or revoking access requires another scan. Use Unpair this phone on the phone or Unpair phones on the companion page. Access to the physical mirror is trusted. Keep invitation codes private.

Shopping and Chores use the household lists on Android. Notes sends text and drawings to the chosen recipient through the existing queue. For Video, YouTube and Remote, open the paired profile on the mirror and close overlays. Page commands and media are scoped to that profile and enabled pages. Play and pause require a loaded video, and a first play gesture on the mirror may be required. Admin controls and profile switching are excluded. Active media sessions remain temporary. The saved browser pairing is independent of these sessions.

Keep the laptop awake, the mirror service running and Tailscale connected. After a computer reboot use Start-Mirror.cmd. The companion refreshes the connection every five seconds. Phone.cjs and Notes.cjs serve Companion.html, Phone.html and Notes.html on private TCP 18770. Do not publish the device database or enable public forwarding.

## Temporary phone controls

Start-Mirror.ps1 runs Start-Phone.ps1. It starts Phone.cjs with Node.js on the Windows host and uses three ADB tunnels. Phone.html is the mobile editor. Only the pairing service needs inbound TCP 18769. Restrict Windows Firewall to the intended adapter, local IPv4 address, Node executable and home subnet. If DHCP changes the laptop address, restart the phone service and update the rule. Use trusted Wi-Fi only. The service uses ordinary HTTP and the QR code is a temporary access key. Do not share screenshots containing a live code.

Open More and choose Need list or Chores. Scan the code with the phone camera. Add, edit, complete or remove an entry. Both use the existing household data. Keep that page open while editing. Changing pages, logging out, or requesting a new code ends the previous session. Codes expire in ten minutes.

Video player takes one file up to 150 MB per upload. Use H.264 MP4 for compatibility. The service holds the current upload in RAM for the session. Tap play on the mirror if autoplay is blocked.

For YouTube sound on Android, scan the YouTube code, use Share → Copy link in YouTube, pause the phone, paste into the phone page and tap Send. Tap Play in the embedded YouTube player on the mirror. If embedding is disabled, use the link to open YouTube on the emulator.

Optional screen sharing uses a picture-only receiver. Scan the code on the mirror. On an iPhone install [Http Screen Mirror](https://apps.apple.com/us/app/http-screen-mirror/id1581565640), start its broadcast, then enter the port from the app in the phone page. The service uses the connecting phone's local address. Open YouTube on the phone. This requires an embeddable HTTP broadcast at the phone address and port. It is not AirPlay. Audio stays on the phone and protected content may be blank. Other devices on the network may see the broadcast. Stop it on the iPhone when finished, even if the mirror page is closed.

## Phone notes

The latest note stays on the recipient's dashboard for two minutes of visible Home time. Changing pages, opening an overlay over the note or switching profiles pauses the preview. A new note gets a fresh two minutes. The preview disappears automatically, and the original stays in the Notes inbox until deleted. The mirror measures on-screen time and does not use a camera to track reading.

Run `node NotePreview.test.cjs` with playwright-core and Chrome available to test timing with a simulated clock.

Open the pencil button on the sender's profile. Select the recipient. Under Notes only, use Pair phone · Away with Tailscale connected on both devices, or Home Wi-Fi on a trusted local network. Scan within five minutes in regular Safari, then bookmark the page after the sender and recipient appear. The private link uses Tailscale Serve TCP 18770 to forward the Notes and companion service on laptop loopback. It does not use Funnel or public port forwarding. Keep the host awake with the phone service running. The dashboard checks for queued notes every five seconds when visible.

Each invitation can be claimed once. A paired browser can send drawings and text to the selected recipient for 90 days. A new pairing replaces the previous one for that sender, recipient and connection type. Pair the opposite direction separately. Unpair phones revokes all send access for the current sender. Pairing does not give the phone access to inbox history. Treat access to the physical mirror as trusted because profiles can be selected manually. Pending notes and hashed device tokens stay in the laptop's local SmartMirror data folder. Do not publish phone-notes.json or QR screenshots.

### Optional NYC departure board
For a 6 or 7 train journey with an M66 connection, replace the PublicTransit entry in private connections.json with a journey object under PublicTransit. Set journey.title and journey.directions. Each direction has a title and a legs array. Each leg is [line, directional GTFS stop ID or null for bus, boarding location, instructions]. Keep routes private. The board is shared across mirror profiles including Guest.

Run MirrorSuite.cjs and install the generated MMM-PublicTransit.js, node_helper.js and TransitFeed.cjs in the module directory before restarting. Install MMM-MTA-SubwayAlerts with its dependencies alongside it. Subway times refresh every 30 seconds while visible using the MTA feed without a Transit key. Each station counts down independently. For live buses, add a top-level BusTime object with a key field in the private connections.json only. Append the numeric MTA boarding stop ID as a fifth field on each bus leg. Use Apply-Connections.ps1 to copy the private file to the server home directory. Bus Time links remain available when predictions are missing.
