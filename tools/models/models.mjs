import { HEROES } from './people.mjs';
import { MONSTERS } from './monsters.mjs';
import { BUILDINGS } from './buildings.mjs';
import { SCENERY, ITEMS } from './props.mjs';

const each = (set, bake) => Object.fromEntries(Object.entries(set).map(([k, make]) => [k, { make, bake }]));
const { boss, ...crowd } = MONSTERS;
/** aoDist = how far soft shadows reach; ground = the floor also darkens the bottom;
 *  noMetal = no separate shiny mesh, which halves the draw calls of monsters that come in crowds. */
export const MODELS = {
  ...each(HEROES, { aoDist: 0.35, aoPower: 0.8 }),
  ...each(crowd, { aoDist: 0.35, aoPower: 0.8, noMetal: true }),
  ...each({ boss }, { aoDist: 0.35, aoPower: 0.8 }),
  ...each(BUILDINGS, { aoDist: 0.6, aoPower: 0.85, ground: true }),
  ...each(SCENERY, { aoDist: 0.7, aoPower: 0.8, ground: true }),
  ...each(ITEMS, { aoDist: 0.15, aoPower: 0.5 }),
};
