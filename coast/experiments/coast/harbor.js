const key = "coast.ending";
export const endings = Object.freeze({ beacon: 0, reply: 1, dock: 2, chart: 3 });
export let ending = null;
let persist;

export function installHarbor({ world, read, save }) {
  const stored = read(key);
  ending = Object.values(endings).find((index) => String(index) === stored) ?? null;
  if (ending === null) delete world.dataset.ending;
  else world.dataset.ending = String(ending);

  persist = (index) => {
    world.dataset.ending = String(index);
    save(key, String(index));
  };
}

export function chooseEnding(index) {
  ending = index;
  persist(index);
}
