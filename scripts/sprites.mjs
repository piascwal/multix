/* Récupère les images des multimon dans la banque de sprites (piascwal/sprite-bank) :
   la plus récente version du numéro majeur demandé dans sprites.json (« v2 » = le plus récent v2.x),
   puis copie les multimon demandés par ce jeu (games/multix.json de la banque) dans src/assets/multimons/,
   et les éléments du monde (dresseur, gardiens, œuf…) dans src/assets/monde/.
   En cas d'échec (hors ligne, banque sans multimon), le jeu dessine des multimon de remplacement :
   le script prévient sans faire échouer la construction.
     npm run sprites */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const DEST = join(ROOT, 'src/assets/multimons');
const MONDE = join(ROOT, 'src/assets/monde');
const { repo, game, version } = JSON.parse(readFileSync(join(ROOT, 'sprites.json'), 'utf8'));

/** Versions publiées de la banque (git ls-remote : sans jeton ni limite de l'API GitHub). */
function latestTag() {
  const refs = execFileSync('git', ['ls-remote', '--tags', `https://github.com/${repo}.git`], { encoding: 'utf8' });
  const pattern = new RegExp(`^${version.replace('.', '\\.')}(\\.\\d+)?$`);
  const tags = refs
    .split('\n')
    .map((line) => line.split('refs/tags/')[1])
    .filter((name) => name && pattern.test(name));
  const minor = (name) => Number(name.split('.')[1] ?? 0);
  const best = tags.sort((a, b) => minor(b) - minor(a))[0];
  if (!best) throw new Error(`aucune version ${version} dans ${repo}`);
  return best;
}

async function main() {
  const tag = latestTag();
  const work = mkdtempSync(join(tmpdir(), 'sprite-bank-'));
  try {
    const response = await fetch(`https://codeload.github.com/${repo}/tar.gz/refs/tags/${tag}`);
    if (!response.ok) throw new Error(`téléchargement de ${tag} impossible (HTTP ${response.status})`);
    const archive = join(work, 'bank.tar.gz');
    writeFileSync(archive, Buffer.from(await response.arrayBuffer()));
    execFileSync('tar', ['-xzf', archive, '-C', work, '--strip-components=1']);
    if (!existsSync(join(work, 'multimons'))) throw new Error(`la version ${tag} n'a pas encore de multimon`);
    execFileSync(
      'node',
      [join(work, 'scripts/copy-for-game.mjs'), game, join(work, 'out-c'), join(work, 'out-p'), join(work, 'out-n'), DEST, MONDE],
      { stdio: 'inherit' },
    );
    console.log(`multimon et monde copiés depuis ${repo} ${tag} dans src/assets/multimons/ et src/assets/monde/`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.warn(`⚠ images des multimon non récupérées : ${error.message}. Le jeu utilisera des multimon dessinés.`);
});
