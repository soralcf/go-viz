import { module11Basics } from './modules/m11Basics';
import { module12InitEscape } from './modules/m12InitEscape';
import { module13String } from './modules/m13String';
import { module14Slice } from './modules/m14Slice';
import { module15Map } from './modules/m15Map';
import type { ModuleDef } from './types';

export const MODULES: ModuleDef[] = [
  module11Basics,
  module12InitEscape,
  module13String,
  module14Slice,
  module15Map,
];

export function findModule(id: string | null | undefined): ModuleDef {
  return MODULES.find((m) => m.id === id) ?? MODULES[0];
}
