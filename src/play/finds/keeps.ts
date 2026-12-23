// The belongings of the thirty-six as things to find. Who and what: thirtysix.ts. How they look: belongings.ts. Where they lie and who gets them back:
// placed.ts. They are defined in the order of the years, because the shelf in the loft keeps one place free for each.
import { define, type Find } from './finds';
import { LOOK } from './belongings';
import { thirtySix, type Lost } from './thirtysix';
/** whose it was, the way June would write it on a tag: she does not know the one from 1963, until somebody says it */
const whose = (l: Lost) => l.name || 'no name';
export const asFind = (l: Lost): Find => ({
  id: l.id,
  kind: 'keep',
  ep: l.ep,
  name: l.thing,
  text: l.says,
  hint: l.hint,
  where: l.where,
  who: whose(l),
  year: l.year,
  age: l.age,
  job: l.was,
  ...(l.tie && { tie: [l.who, l.tie] as [string, string] }),
  ...LOOK[l.id],
});
define(...thirtySix.map(asFind));
