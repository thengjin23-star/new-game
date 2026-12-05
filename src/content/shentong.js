// (2.1) 神通 (docs/2.1命中注定做法.md 四): what a 元嬰 can do that no move of the 快捷欄 can. One goes in the 神通格 —
// the tenth button in a fight (G), chosen on the 修煉 page; 瞬移 out in the world too (the 術 menu, or G), 踏浪 only
// out there, over the sea. The 快捷欄's four places and three sets are as they were.
//
// mp: 靈力 it costs (踏浪: a second, as a way of flying does); cd: seconds before it can be used again; fight: it can
// go in the 神通格; field: it can be cast as you go.

export const SHENTONG = {
  shunyi: {
    name: '瞬移', fight: true, field: true, mp: 20, cd: 8, range: 240,
    desc: '閃避的加長版：朝一個方向一晃就是兩百四十步，穿過擋在路上的人，路上什麼也打不到你。山石牆壁照樣擋得住。結成元嬰就會。',
  },
  faxiang: {
    name: '法相', fight: true, mp: 60, cd: 60, last: 10, dmg: 0.4, guard: 0.3,
    desc: '身後立起一尊金色的法相，十息之內：出手重四成、受傷少三成、打不退你。只在鬥法時顯得出來。《潮生訣》裡帶的。',
  },
  talang: {
    name: '踏浪', field: true, mp: 1.4, start: 6,
    desc: '踩著浪頭在海面上走，比游快得多，也不怕水冷。每一息都耗靈力，靈力用完就掉進海裡；踏到岸上自己就收了。跟鮫人阿漣學的。',
  },
};

/** The order they are listed in (the 修煉 page, the 術 menu). */
export const SHEN_ORDER = ['shunyi', 'faxiang', 'talang'];
