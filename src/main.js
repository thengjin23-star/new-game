import { startApp } from './ui/app.js';
import * as E from './world/explore.js';
import * as Ev from './core/events.js';
import * as CB from './world/combat.js';
import { blinkOf } from './world/candle.js';

const params = new URLSearchParams(location.search);
// ?speed=60 makes 閉關 run 60× faster, for playtesting only.
const speed = Math.max(1, Math.min(600, Number(params.get('speed')) || 1));

// ?view=2d|3d picks how the world is drawn (otherwise: 3D where the device can)
const view = ['2d', '3d'].includes(params.get('view')) ? params.get('view') : null;

const app = startApp(document.getElementById('app'), { speed, view });
// ?debug: expose the running game for playtesting tools
if (params.has('debug')) window.__debug = { app, E, Ev, CB, blinkOf };

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !window.__EMBEDDED__) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
  // (3.0.6) the painted portraits, five megabytes, are gathered for playing without a network once the game has long been open;
  // not where the network is paid for by what is taken: there each is kept as it is seen
  const net = navigator.connection;
  if (!net?.saveData && net?.type !== 'cellular') {
    setTimeout(() => navigator.serviceWorker.ready.then((r) => r.active?.postMessage('pictures')).catch(() => {}), 45000);
  }
}
