# Star Catcher (Html2Exe sample)

A tiny HTML5 canvas game used to exercise Html2Exe end to end: loose frontend files (`index.html`, `css/`, `js/`) plus
packed assets (`assets/`: PNG sprite sheet, WAV sounds, JSON level loaded from a Web Worker).

Play in a browser: serve this folder (`npx serve .` or `python -m http.server`) and open it.
Package it with [Html2Exe](https://html2exe.org): point the GUI at this folder, or run
`node bin/html2exe.mjs pack --config path/to/star-catcher/wrapper.json` from the unzipped Html2Exe folder.
See the [repository README](../README.md) for the full walkthrough.

Controls: arrow keys / A D or the mouse to move, P / Esc pause, M mute, Space / Enter / click to start.
Code and assets are MIT licensed (see LICENSE.txt).
