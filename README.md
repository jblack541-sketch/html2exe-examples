# Html2Exe Examples: Star Catcher

**Star Catcher** is a tiny HTML5 canvas game and a ready-to-package example for [Html2Exe](https://html2exe.org). Use it to see how a plain web game folder becomes a standalone Windows `.exe`.

> [Html2Exe](https://html2exe.org) packs an HTML5, Three.js, Canvas, or WebGL game folder (`index.html` plus assets) into a standalone Windows `.exe`. The shell is a prebuilt **Tauri v2 + Microsoft Edge WebView2** runtime of about **6.8 MB**, so you do not install Electron, Rust, or Visual Studio.

## Links

- Website: https://html2exe.org
- Free download (v1.0.0, Windows 64-bit, 3.3 MB ZIP): https://html2exe.org/downloads/Html2Exe-v1.0.0-win64.zip
- Checksums: https://html2exe.org/downloads/SHA256SUMS.txt
- itch.io: https://html2exe.itch.io/html2exe
- Guides:
  - [Html2Exe vs Electron vs NW.js](https://html2exe.org/vs-electron/)
  - [How to turn a Three.js or WebGL game into a Windows .exe](https://html2exe.org/threejs-to-exe/)
  - [How to package an HTML5 game for Steam or itch.io as a Windows .exe](https://html2exe.org/html5-to-steam-exe/)

## Requirements

- Windows 10/11 64-bit
- Node.js 18 or newer
- Players need Microsoft Edge WebView2, which is included with Windows 11 and current Windows 10

## What's in this repo

```
star-catcher/
  index.html              Game page
  css/style.css           Styles
  js/game.js              Game logic (Canvas 2D)
  js/level-worker.js      Loads the level JSON in a Web Worker
  assets/img/             Sprite sheet and background tile (PNG)
  assets/sfx/             Sound effects (WAV)
  assets/levels/level1.json  Level / wave data
  wrapper.json            Html2Exe packaging config for this game
  README.md               Notes about the sample
LICENSE                   MIT license for the sample game
```

Star Catcher uses loose frontend files (`index.html`, `css/`, `js/`) plus packed assets (`assets/`: PNG sprites, WAV sounds, and a JSON level loaded from a Web Worker). That makes it a good end-to-end test of how the Html2Exe shell serves files.

**Play it in a browser:** serve the folder and open it.

```sh
cd star-catcher
npx serve .
# or: python -m http.server
```

**Controls:** arrow keys / A D or the mouse to move, Space / Enter / click to start, P / Esc to pause, M to mute.

## Package Star Catcher in 3 steps

Download and unzip [Html2Exe v1.0.0](https://html2exe.org/downloads/Html2Exe-v1.0.0-win64.zip), then clone or download this repo.

### With the desktop GUI (no terminal needed)

1. Double-click **`Launch Html2Exe.cmd`** in the unzipped Html2Exe folder to open the GUI.
2. Pick the `star-catcher` folder (the one containing `index.html`). Optionally drag in an icon (PNG, JPG, BMP, ICO, or lossless WebP) and set the window title, size, or fullscreen.
3. Choose an output format (Portable ZIP, Inno Setup installer, or NSIS installer) and click **Build My Game**.

### With the CLI

Run these from the unzipped Html2Exe folder (`node bin/html2exe.mjs`), pointing at this sample:

1. **Init**: create a `wrapper.json` for your game folder (Star Catcher already ships one, so you can skip this step for the sample).
   ```sh
   node bin/html2exe.mjs init
   ```
2. **Pack and verify**: bundle the game's `assets/` into a `.pak` and check the result.
   ```sh
   node bin/html2exe.mjs pack --config path/to/html2exe-examples/star-catcher/wrapper.json
   node bin/html2exe.mjs verify --config path/to/html2exe-examples/star-catcher/wrapper.json
   ```
3. **Build**: produce the Windows `.exe` as a Portable ZIP or installer.
   ```sh
   node bin/html2exe.mjs build --config path/to/html2exe-examples/star-catcher/wrapper.json --installer=auto
   ```

The output is a Windows `.exe` shell of about 6.8 MB plus a `.pak` bundle of the game files. Large games are split into `.pak` parts automatically.

### `wrapper.json` in this sample

`star-catcher/wrapper.json` sets the app name (`Star Catcher`), identifier, version, window size, `webDir: "."`, which folders go into the `.pak` (`pack.dirs: ["assets"]`), and files to leave out of the build (`strip`). It is the config shipped with the sample, with two path tweaks for standalone use: the `$schema` reference to the Html2Exe download's schema folder was removed, and `output` was set to `h2e-out`. Change `output` if you want the build written somewhere else.

## Free vs Pro

Free and Pro are the same download. The Free Local Packager is $0 and includes the desktop GUI, the CLI, the ~6.8 MB shell, unencrypted `.pak` bundling, custom icon and window, and your own HTTPS update feed. Pro ($29/year or $5/month via Polar) adds AES-256-GCM encrypted `.pak` bundling and a hosted Ed25519-signed update feed. See [pricing](https://html2exe.org/#pricing).

## Honest limits

- **Windows only.** Html2Exe targets Windows 10/11 64-bit. It does not produce macOS or Linux builds.
- **Code signing and updates are separate.** The updater checks update packages with an Ed25519 signature. Windows SmartScreen judges the `.exe` by its Authenticode signature. Html2Exe output is not Authenticode-signed, so SmartScreen may show a warning on first run; players can choose "More info" then "Run anyway". Authenticode signing is optional and uses the developer's own certificate. Pro does not include a code-signing certificate.
- **Encrypted `.pak` (Pro) is casual asset protection.** It keeps the install folder from being a plain directory of your assets and stops casual folder snooping. It is not unbreakable DRM.
- **No inline scripts.** The shell's content security policy blocks inline scripts, so inline script code should live in separate `.js` files. (Star Catcher already loads its script from `js/game.js`.)

## License

The Star Catcher sample game (code and assets) is released under the [MIT License](LICENSE). Html2Exe itself is proprietary software distributed from [html2exe.org](https://html2exe.org); no Html2Exe binaries or source code are included in this repository.
