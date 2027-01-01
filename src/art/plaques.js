// (3.1) What is written on the board over a gate. Most of it never changes; over 青石鎮's two big ones it is whoever has
// moved in by now (world/houses.js), a hundred years at a time.
import { linGate, shenGate } from '../world/houses.js';

const WHOSE = { lin: linGate, shen: shenGate };
const now = { lin: '林府', shen: '沈府' };

/** Look up whose they are today: true if a name has changed since it was last asked (and the board is to be painted again). */
export function readGates(s) {
  let changed = false;
  for (const [gate, who] of Object.entries(WHOSE)) {
    const name = `${who(s)}府`;
    changed ||= now[gate] !== name;
    now[gate] = name;
  }
  return changed;
}

/** The words on a house's board today (places.js STRUCTURES; gate: one of those two); none: ''. */
export const overGate = (st) => now[st.gate] || st.name || '';
