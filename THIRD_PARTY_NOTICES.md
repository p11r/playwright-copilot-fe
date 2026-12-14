# Third-party notices

## Stockfish.js 19.0.2

This project uses the single-threaded lite Stockfish.js 19.0.2 engine:

- Package: `stockfish@19.0.2`
- Source: https://github.com/nmrugg/stockfish.js
- License: GPL-3.0
- License text: `node_modules/stockfish/Copying.txt` and the copied build asset at `third-party/stockfish/Copying.txt`
- Browser assets: `stockfish-19-lite-single.js` and `stockfish-19-lite-single.wasm`

Stockfish.js is a WASM implementation of the Stockfish chess engine. The lite
single-threaded build is used because it does not require cross-origin
isolation headers.

## Cburnett chess pieces

This project uses the Cburnett SVG chess pieces distributed by Lichess:

- Source: https://github.com/lichess-org/lila/tree/master/public/piece/cburnett
- Upstream project license: AGPL-3.0
- Browser assets: `public/pieces/cburnett/*.svg`
