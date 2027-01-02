// Makes one ZIP per extension in dist/, ready to drop onto the extensions page:
//   node scripts/package.mjs
// The files are the ones in this repository. Only the manifest gets an extra "key".
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';

// Public keys that give each extension a fixed ID. Without one, every new ZIP would
// count as a different extension, and Time log would start with an empty history.
// Never change them. They stay out of the folders' own manifests, because adding
// them there would change the ID for everyone who loaded a folder.
const KEYS = {
  'time-log': 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA3bF28c8lUaUuD9dLnLFXX9apk4BXKMSKx3FAkU8wuVwr7Ttw7PF5TBU4NSS02n0QLPcJDwP0yYKc0PTmOOWNpCkKgc14foAEoFAg3w6na7bGJhzg4JNAFZLEAe03A/1f2KIRCHMduKirt9fMc7BtTzLHZVNNHuW989Dv7vafjFrzQGNUMqs1iy+wJoA9gIdhRYO09rYhWSr7F65o4zchUcrYjjTl5Vs1w8rby7srTqTKi+bncPKryEpgk73i29k5Bq4cN3fxCGcb+zA8NKrrEea4IyJmTMYmDDSTFfnO6A4srth3IR2a9F0Of4xZTxcvYcWWrz3VndtiFoUkuXxwPQIDAQAB',
  'youtube-clean': 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAsHPDiK6anuGPX/SR2A7LKL+hvdiOqx6PpMYd8cYVQVMBVz2xAPRpGPCcw0kyPn1kLHXTdjOg0Dxx7UAz09SacrbkmPYc6nd9Cxon+ngCxFRnRFnlb2pIdbLnBicFVZZtWxQhpxJy4vCBobzUQ/lrkFUsh7LM53qc8J1dUpCENydZ3D4eI7OvxZ51XZbL/UzLgOx6p8QpvCzYVWivNOGhZLdKYBtxQ8lXVVAjTh3Df2L5Gz1tP97Ud5pRVEaEhR9r1VOEH6SyCkVPUTgE+YNFc4/whvFM891VE32suTJieNbc0O0+mwk5ooG8IkVww7Lc/d9gJSapnJoIwdnrDa3iZwIDAQAB',
  'volume-pip': 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAlD+21yfSGjlCs4W+Vu5WtTmwskjTkmU9loOee4f50cBj1T7mHDzqTaCARjU31JPJr8xF0YjsAPr0pJcV/Eq0u1RSULDQ7zsq8rQVJJLZab/rt0EUI9nnNBLa5Zot6F4e4gDx5YXxoryBOQ1v0ax7AtImW4zrK9m6OK1baQURADnF6yN9sP0vTS5K9NN8ur7WHbwl1oq0kJdZ7o1ODuPUcSYc5b3hmsBr0Zpue+R6CjpyoMCd0kcplusGyfK68ZmH4CknImjyRZHUJoIB/us1idORBNmULdTxLgCvvCCbGw4wXkLKhMntqxQwokJwvUYc9Fs4O24hELA7n0Hz+gua9QIDAQAB',
  'tab-tidy': 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA20aRGzOpK/nxzCn3rqNT0sh1OQnRRTyXtYStdbV+qmonKTDt+LCpJoFqmkRlprVKHQxgiHiyd1tYhxfAIQylVScmdN9NmR+NrLBPfsdUc2rwmpEaCTkCS9MWTxCzGviW0Yb9vGexKya35/7jXaIX+g+e8ObaxlcE/kSPX+rBFxded5XHT82VBPBUAyxwf9GUbxLaD9ZIEdOUYgfmoQsTKCIT6PhAzdU3caNlJ2r1Fu0uJsggDdo6NzwojQKM0GWg1ghc/2l/G5WPWg/2mKib0zU9LtrgPmX6wJ/vr4EcXH517RKZbzWkimqsKxu92PgDfwucw2+OP4fnp/gkqozuXwIDAQAB',
};

const root = join(import.meta.dirname, '..');

function zip(files) {
  const parts = [];
  const directory = [];
  let offset = 0;
  for (const [name, data] of files) {
    const packed = deflateRawSync(data, { level: 9 });
    const info = Buffer.alloc(26); // The fields both kinds of header share.
    info.writeUInt16LE(20, 0);
    info.writeUInt16LE(0x0800, 2); // Names are UTF-8.
    info.writeUInt16LE(8, 4);
    info.writeUInt16LE(0x21, 8); // A fixed date, so the same files give the same ZIP.
    info.writeUInt32LE(crc32(data), 10);
    info.writeUInt32LE(packed.length, 14);
    info.writeUInt32LE(data.length, 18);
    info.writeUInt16LE(Buffer.byteLength(name), 22);
    const local = Buffer.concat([Buffer.from('PK\x03\x04'), info, Buffer.from(name), packed]);
    const place = Buffer.alloc(14);
    place.writeUInt32LE(offset, 10);
    directory.push(Buffer.concat([Buffer.from('PK\x01\x02\x14\x00'), info, place, Buffer.from(name)]));
    parts.push(local);
    offset += local.length;
  }
  const list = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.write('PK\x05\x06');
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(list.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, list, end]);
}

mkdirSync(join(root, 'dist'), { recursive: true });
for (const [name, key] of Object.entries(KEYS)) {
  const folder = join(root, name);
  const files = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(folder.length + 1).replaceAll('\\', '/'))
    .sort()
    .map((file) => [file, readFileSync(join(folder, file))]);
  const manifest = files.find(([file]) => file === 'manifest.json');
  const { version, ...rest } = JSON.parse(manifest[1]);
  manifest[1] = Buffer.from(JSON.stringify({ ...rest, version, key }, null, 2));
  writeFileSync(join(root, 'dist', `${name}.zip`), zip(files));
  console.log(`${name}.zip`, version, `${files.length} files`);
}
