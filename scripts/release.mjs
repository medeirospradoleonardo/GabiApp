// Publica uma versão nativa nova (APK) para os celulares se atualizarem sozinhos.
// Uso: npm run release -- 2.3.0 "O que mudou nesta versão"
//
// 1. Atualiza version/versionCode no app.json
// 2. Gera o APK na nuvem da Expo (eas build) e espera terminar
// 3. Cria o release v<versão> no GitHub com o APK anexado
// Ao abrir, o app vê o release novo e oferece "Atualizar agora".
import { execSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, createWriteStream } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { finished } from 'node:stream/promises';

const [version, ...notesParts] = process.argv.slice(2);
const notes = notesParts.join(' ').trim() || 'Melhorias no app 💗';

if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) {
  console.error('Uso: npm run release -- 2.3.0 "O que mudou"');
  process.exit(1);
}

const newer = (a, b) => {
  const x = a.split('.').map(Number);
  const y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
};

const appJson = JSON.parse(readFileSync('app.json', 'utf8'));
const current = appJson.expo.version;
if (!newer(version, current)) {
  console.error(`A versão nova (${version}) precisa ser maior que a atual (${current}).`);
  process.exit(1);
}

appJson.expo.version = version;
appJson.expo.android.versionCode = (appJson.expo.android.versionCode ?? 1) + 1;
writeFileSync('app.json', JSON.stringify(appJson, null, 2) + '\n');
console.log(`app.json: ${current} → ${version} (versionCode ${appJson.expo.android.versionCode})`);

console.log('Gerando o APK na Expo (pode levar de 15 min a 1 h com a fila)...');
const build = spawnSync('eas build -p android --profile production --non-interactive --wait --json', {
  shell: true,
  encoding: 'utf8',
  env: { ...process.env, EAS_NO_VCS: '1' },
  stdio: ['inherit', 'pipe', 'inherit'],
  maxBuffer: 64 * 1024 * 1024,
});
if (build.status !== 0) {
  console.error('O build falhou. O app.json ficou com a versão nova; rode de novo ou volte a versão à mão.');
  process.exit(1);
}
const info = JSON.parse(build.stdout.slice(build.stdout.indexOf('[')));
const apkUrl = info[0]?.artifacts?.buildUrl;
if (!apkUrl) {
  console.error('Build terminou sem APK:', build.stdout);
  process.exit(1);
}

const dir = mkdtempSync(join(tmpdir(), 'amor-release-'));
const apk = join(dir, `Amor-${version}.apk`);
console.log('Baixando o APK...');
const res = await fetch(apkUrl);
await finished(Readable.fromWeb(res.body).pipe(createWriteStream(apk)));

const notesFile = join(dir, 'notes.md');
writeFileSync(notesFile, notes);
console.log('Criando o release no GitHub...');
execSync(`gh release create v${version} "${apk}" --title "Amor ${version}" --notes-file "${notesFile}" --latest`, { stdio: 'inherit' });

console.log(`\nPronto! Ao abrir o app, os celulares vão oferecer a versão ${version}.`);
console.log('Não esqueça de fazer commit do app.json.');
