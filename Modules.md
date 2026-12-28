# Mirror pages

After opening a profile, tap Home, Weather, Subway or Bus. Tap the home weather widget to open the forecast. Transit pages scroll independently. The seasonal artwork changes automatically based on the northern hemisphere calendar, US holidays and the configured location.

## Restoring the add-ons

The installation uses MagicMirror² 2.38.0 and the following upstream repositories. Clone each into the same working directory using the exact module name and check out the listed revision.

| Project | Tested commit |
| --- | --- |
| [MMM-pages](https://github.com/edward-shen/MMM-pages) | d848410b85508b48031a4834a828c079304a3c09 |
| [MMM-SeasonalBorders](https://github.com/elentophanes/MMM-SeasonalBorders) | dcfcf601b59f5cbedd500123773285f1a623454d |
| [MMM-OneCallWeather](https://github.com/Captsi/MMM-OneCallWeather) | 79bd4f5ef9a125b1f3614c2f1bafad16bc96bd49 |
| [MMM-MTA-SubwayAlerts](https://github.com/avianto/MMM-MTA-SubwayAlerts) | bb6f2ad324824c92d0a65df5ddf4864b59f6df0f |
| [MMM-MTA-BusAlerts](https://github.com/avianto/MMM-MTA-BusAlerts) | e6f080cbf4cffd3efcf4f14101879efa25893c8e |

1. Keep a private copy of the original config with the default weather module as original.js in the working directory. The installed mirror has this backup in Termux at ~/config.before-modules.js. Do not commit configuration files.
2. Run `npm ci --omit=dev --ignore-scripts` in each MTA directory.
3. From the working directory run `node /path/to/ConfigureModules.cjs`. Keep OpenMeteo.cjs beside that script. This adapts the weather module and creates configured.js for this mirror's original settings. Review the generated config before use. It serializes plain settings, so do not use it with configs containing dynamic functions.
4. Copy all five module directories into ~/MagicMirror/modules alongside MirrorLab. Install configured.js as ~/MagicMirror/config/config.js. Deploy the matching MirrorLab.js and Studio.js and restart the server.
5. The MTA modules request citywide alerts every five minutes and display up to 20 per page. For route filters set busRoutes and filterRoutes respectively in the bus and subway configs.

The OneCallWeather renderer uses [Open-Meteo](https://open-meteo.com/) data via a local metric adapter when no OpenWeather key is configured. The adapter supplies hourly readings and a daily forecast. Reapply the integration after replacing the upstream weather files. No subscription or API key is included.

Open Settings > Dashboard modules on Home. Choose the switches for this profile and tap Save. Navigation off hides the tabs and retains individual transit choices. Turning off weather hides both the forecast tab and the widget. Visibility settings do not stop the shared data services.

## Ambience, news, gestures and Jarvis

Settings > Dashboard modules has individual switches for the seasonal scene, borders, swipes, news and the Jarvis button. On Android, swipe horizontally to move between enabled pages. Swipe directly on the news widget to move between headlines. Vertical gestures still scroll. There is no hand tracking or infrared sensor in this installation.

Tap Jarvis on a signed-in dashboard and approve local listening. Say "Jarvis, weather", "Jarvis, subway", "Jarvis, bus", "Jarvis, home", "Jarvis, time", "Jarvis, news", "Jarvis, next headline" or "Jarvis, stop listening". You can also say Jarvis and then give the command within eight seconds. Tap Stop mic to end the session. Switching apps or leaving the profile stops listening. Settings > Check voice model tests model loading without requesting a microphone.

The Android port of MMM-WhisperGPT uses Vosk for English wake word and command recognition and browser speech synthesis for replies. It replaces the upstream native Porcupine, recorder and Mimic3 dependencies. Local commands require no paid account. Optional "Jarvis, ask" needs a separately configured OpenAI API account. After explicit confirmation it records the next eight seconds and sends that clip for transcription, then sends the text for a response. API charges may apply. No cloud conversation history is maintained by the mirror.

To enable this optional mode, create ~/.mirror-voice.json privately inside Termux outside the MagicMirror installation, with file permissions 600. Use JSON string fields apiKey and model (a Responses-compatible model available to your account), and optionally transcriber for a supported audio transcription model. Restart the mirror server. Never put secrets in config.js, source control, or a chat. All people with device access share this service. Remove the private file and restart to disable.

### Restore dependencies

Clone these additional upstream projects alongside the original five before running ConfigureModules.cjs.

- elentophanes/MMM-Ambience at 2cd9cb9d63b03a4d0d9aefd1cc6c17935962615c
- MMRIZE/MMM-anotherNewsFeed at 72939392846027e709976a966306bdb7d8cfffdd
- thobach/MMM-Gestures at fc2ded69ac3bb357478acee11feed91686088987
- Nikro/MMM-WhisperGPT at 0172d97a2e1a205853c8ec0ab746bdd48ade3660

Install the news module dependencies with npm ci --omit=dev --ignore-scripts and copy its directory into MagicMirror/modules. In a sibling directory jarvis-local, install vosk-browser@0.0.8 with npm. Extract [Vosk small English](https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip) there and run tar -czf voice.tar.gz vosk-model-small-en-us-0.15. From the add-ons directory run node /path/to/AndroidModules.cjs with Jarvis.js and JarvisHelper.cjs beside the script. Copy the three generated directories inside android-extras into MagicMirror/modules. Use the staged versions, which share SeasonalBorders drawing code and substitute touch and browser voice input for native sensor and audio drivers. The source backup omits the downloaded model, dependencies, device configuration and private credentials.
