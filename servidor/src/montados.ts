import { type Drove, lendHerd } from "./establo";
import { type Outcome, rule } from "./motor";

// Soldiers of the line who take horses of the herd for an errand. Whoever fights
// on horseback and how well is said in reglas/montados.blood, which the browser
// reads too. The horses are counted in `trip.mounts` until they are back.

/** Slots of the setup, up to the lancers of the attack who ride and what is left
 * of them. */
const RIDING = 44;

/** Lancers mount first, because they fight on horseback. */
export const riding = (troops: number[], mounts = 0) =>
  rule(323, troops[0], mounts);
/** The setup of a battle with the lancers who come on horseback. */
export const withRiders = (setup: number[], troops: number[], mounts = 0) =>
  riding(troops, mounts)
    ? [
        ...setup,
        ...new Array(RIDING - setup.length).fill(0),
        riding(troops, mounts),
      ]
    : setup;

const onFoot = ([lancers, riflemen]: number[]) => lancers + riflemen;
/** Whether nobody has to walk, so they go as fast as riders. */
export const everyoneRides = (troops: number[], mounts = 0) =>
  mounts > 0 && mounts >= onFoot(troops);

/** Takes the horses out of a town, or tells why not. */
export function saddle(
  town: Parameters<typeof lendHerd>[0],
  troops: number[],
  horses: number
) {
  const most = onFoot(troops);
  if (horses <= most) {
    return lendHerd(town, { horses });
  }
  return most
    ? `Son ${most} a pie: no hacen falta más caballos que eso.`
    : "Los de caballería ya van montados.";
}

/** What becomes of those horses in a battle: how many go on with the army and
 * how many ended up without anybody to ride them. Those of the riflemen wait
 * behind, and are only lost with whoever flees. */
export function dismount(
  { trip, troops }: { trip: Drove; troops: number[] },
  {
    left,
    riding: still = 0,
    won,
  }: Pick<Outcome, "left" | "won"> & Partial<Pick<Outcome, "riding">>
) {
  const { mounts = 0 } = trip;
  const alive = mounts - (riding(troops, mounts) - still);
  const kept = won ? alive : Math.min(alive, onFoot(left));
  return { kept, loose: mounts - kept };
}

/** What it takes to make lancers into riflemen or riders. */
export const lesson = (what: number, faction: number, barracks: number) => ({
  price: [0, 1, 2, 3, 4].map((r) => rule(321, what, r, faction)),
  seconds: rule(322, what, barracks),
});
