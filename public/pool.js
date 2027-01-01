import { expansion } from "./expansion.js";
import { shuffle } from "./routes.js";
// Room order matches stations. Last bag supplies repairs.
export const pools = [
  "order tune compass memory stars dock maze echo relay orbit aim code flips",
  "clean aim target sweep orbit burst signal anomaly reflex magnets comets laser",
  "pump valve pairs pulse balance locks lights echo fuse flips dial sequence",
  "valve pump pulse relay balance dial fuel sequence reflex dock sweep gears",
  "wires clean gears pairs fuse lights cargo maze magnets code fuel patch",
  "wires clean tune valve patch cargo gears lights fuse magnets sequence pairs",
].map((x) => x.split(" "));
export const catalog = [...new Set(pools.flat())];
for (const [id, [rooms]] of Object.entries(expansion)) {
  for (const k of rooms) pools[k].push(id);
  catalog.push(id);
}
export function deal(s, k) {
  s.bags ??= {};
  const previous = s.bags[k]?.[0];
  if (s.bags[k]?.length > 1) s.bags[k].shift();
  else {
    const bag = shuffle(pools[k]);
    if (bag[0] === previous) bag.push(bag.shift());
    s.bags[k] = bag;
  }
}
export function prepare(s) {
  if (!s.bags) {
    pools.forEach((_, i) => deal(s, i));
    s.catalogSize = catalog.length;
  } else if (s.catalogSize !== catalog.length) {
    // Inject new games into existing runs without changing an active puzzle.
    for (const [k, bag] of Object.entries(s.bags)) {
      const additions = Object.keys(expansion).filter(
        (id) => pools[k].includes(id) && !bag.includes(id),
      );
      s.bags[k] = [bag[0], ...shuffle([...bag.slice(1), ...additions])];
    }
    s.catalogSize = catalog.length;
  }
}
