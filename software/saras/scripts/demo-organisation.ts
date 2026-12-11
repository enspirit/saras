// node scripts/demo-organisation.ts <url> [demo] — sets the organisation of a demo up on a saras
// server that is already running, through its API. It is how the demo seeds of software/storage are
// made (`emb run storage:demo.rebuild`); to *have* a demo, load its seed: `emb run demo`.
import { serverGiven } from './demo/api.ts';
import { demoAsked } from './demo/demos.ts';
import { setUpDemo } from './demo/setup.ts';

const url = serverGiven('demo-organisation.ts');
await setUpDemo(url, demoAsked().organisation);
console.log(`The demo organisation is set up on ${url}.`);
