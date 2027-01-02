import opening from './events/opening.js';
import town from './events/town.js';
import hill from './events/hill.js';
import temple from './events/temple.js';
import forest from './events/forest.js';
import market from './events/market.js';
import valley from './events/valley.js';
import sect from './events/sect.js';
import ruins from './events/ruins.js';
import shrine from './events/shrine.js';
import ferry from './events/ferry.js';
import zhongzhou from './events/zhongzhou.js';
import tianyan from './events/tianyan.js';
import bloodnight from './events/bloodnight.js';
import finale from './events/finale.js';
import wuhai from './events/wuhai.js';
import guixu from './events/guixu.js';
import guixuPlaces from './events/guixu_places.js';
import ferryman from './events/ferryman.js';
import jiazi from './events/jiazi.js';
import xu from './events/xu.js';
import years3 from './events/years3.js';
import finger from './events/finger.js';
import seanight from './events/seanight.js';
import page from './events/page.js';
import pass from './events/pass.js';
import nanling from './events/nanling.js';
import ximo from './events/ximo.js';
import beiyuan from './events/beiyuan.js';
import tianqing from './events/tianqing.js';
import houmen from './events/houmen.js';
import luoxing from './events/luoxing.js';
import lives from './events/lives.js';
import heirs from './events/heirs.js';
import onward from './events/onward.js';
import copied from './events/copied.js';
import foxjie from './events/foxjie.js';
import leijie from './events/leijie.js';
import yanjiu from './events/yanjiu.js';
import huashen from './events/huashen.js';
import dayan from './events/dayan.js';
import fan from './events/fan.js';
import dao from './events/dao.js';
import fields from './events/fields.js';
import travel from './events/travel.js';
import air from './events/air.js';
import realms from './events/realms.js';
import world from './events/world.js';
import chapter from './events/chapter.js';
import lore from './events/lore.js';
import inquire, { GENERIC_INQUIRE } from './events/inquire.js';
import generic, { GENERIC_EXPLORE } from './events/generic.js';

export const EVENT_LIST = [
  ...opening, ...town, ...hill, ...temple, ...forest, ...market, ...valley,
  ...sect, ...ruins, ...shrine, ...ferry, ...pass, ...nanling, ...ximo, ...beiyuan, ...zhongzhou, ...tianyan, ...bloodnight, ...finale, ...wuhai, ...guixu, ...guixuPlaces, ...ferryman, ...jiazi, ...xu, ...years3, ...finger, ...seanight, ...page, ...tianqing, ...houmen, ...luoxing, ...lives, ...heirs, ...onward, ...copied, ...foxjie, ...dayan, ...fan, ...dao, ...leijie, ...yanjiu, ...huashen, ...fields, ...travel, ...air, ...realms, ...world, ...chapter, ...lore, ...inquire, ...generic,
  GENERIC_INQUIRE, GENERIC_EXPLORE,
];

export const EVENTS = Object.fromEntries(EVENT_LIST.map((e) => [e.id, e]));
