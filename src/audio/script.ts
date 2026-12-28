/** Every line the app can ever say. Used to load the recordings, and by the test that checks each one exists. */
import { FRIENDS } from "../scenes/animals/friends";
import { COLOURS, COUNTABLES, TREASURES } from "../scenes/cove/rounds";
import { findPhrase, loadPhrase, numberPhrase, type Phrase, PHRASES, totalPhrase, whereIsPhrase } from "./phrases";

export function allPhrases(): Phrase[] {
  const out: Phrase[] = [...Object.values(PHRASES)];
  for (const colour of COLOURS) for (const thing of TREASURES) out.push(findPhrase(colour, thing));
  for (const f of FRIENDS) out.push({ text: f.name }, whereIsPhrase(f.name.toLowerCase()));
  for (const thing of COUNTABLES) {
    out.push(loadPhrase(thing));
    for (let n = 1; n <= 5; n++) out.push(numberPhrase(n - 1), totalPhrase(n, thing));
  }
  return out;
}
