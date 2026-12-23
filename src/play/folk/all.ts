// Reads every person's file in this folder, so that whoever has a file is in town. Nobody has to be added to a list.
import { LIGHTS, type PorchLight } from './who';
const files = import.meta.glob<Record<string, any>>(['./*.ts', '!./{index,who,all,children,pets,overheard,lantern,porch,calls,evening}.ts'], {
  eager: true,
});
let read = false;
/** what everybody says when the porch lights come on: whatever was put into LIGHTS, and whatever a file exports under that name */
export function lights(): Record<string, PorchLight> {
  if (!read) for (const f of Object.values(files)) if (f?.LIGHTS && f.LIGHTS !== LIGHTS) for (const k in f.LIGHTS) LIGHTS[k] ??= f.LIGHTS[k];
  read = true;
  return LIGHTS;
}
