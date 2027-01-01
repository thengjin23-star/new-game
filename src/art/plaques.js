// (3.1) What is written on the board over a door, in both views. Most of it never changes (a house's `name`, where the houses
// of each land are laid out; a house without one has no board); over 青石鎮's two big gates it is whoever has moved in by
// now (world/houses.js), a hundred years at a time.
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
export const boardOf = (st) => now[st.gate] || st.name || '';

/** What a shop deals in, in one word on the cloth it hangs out. */
const DEALS = { 回春堂: '藥', 百草堂: '藥', 百藥鋪: '藥', 藥鋪: '藥', 丹坊: '丹', 百貨: '貨', 洞府行: '租', 當鋪: '當', 符鋪: '符', 布莊: '布', 書肆: '書' };
export const clothOf = (st) => DEALS[st.name] || '';
