// Menulis src/logos.ts berisi logo SPI sebagai data URI (agar kelas.html tetap satu file).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const b = (n) => 'data:image/png;base64,' + fs.readFileSync(path.resolve(here, `../../brand/spi-logo-${n}.png`)).toString('base64');
fs.writeFileSync(path.resolve(here, '../src/logos.ts'), `// Dibuat oleh scripts/gen-logos.mjs. Jangan diedit manual.\nexport const LOGO_WHITE = '${b('white')}';\nexport const LOGO_NAVY = '${b('navy')}';\n`);
console.log('src/logos.ts ditulis');
