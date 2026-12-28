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
