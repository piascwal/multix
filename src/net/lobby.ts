import {
  Annuaire,
  Liaison,
  Veille,
  nettoiePseudo,
  salonEnLigne,
  salonsDuReseau,
  type Annonce,
  type AppLan,
  type Salon,
  type Signal,
} from '@piascwal/lan-kit';
import { validateAd, type NetDuelAd } from '../game/netDuel';

/**
 * Mise en relation de deux appareils pour le duel, via lan-kit : sur le même
 * Wi-Fi (découverte automatique) ou par Internet (code de salon). Rien à
 * tester unitairement ici : c'est du WebRTC et du MQTT, la logique de jeu
 * vit dans `game/netDuel.ts`.
 */

/** Change `version` à chaque modification incompatible des messages de `game/netDuel.ts`. */
export const NET_DUEL_APP: AppLan = { id: 'multix-duel', version: 1 };

/** Sur Internet la latence varie davantage : on tolère un silence plus long. */
const SILENCE_ONLINE_MS = 12_000;
/** L'hôte a disparu sans répondre à notre offre. */
const JOIN_TIMEOUT_MS = 15_000;

export type NetAd = Annonce<NetDuelAd>;

/** Une liaison ouverte avec l'autre appareil, surveillée par ping/pong. */
export class NetLink {
  onClose: () => void = () => {};
  private readonly veille: Veille;
  private handler: ((m: unknown) => void) | null = null;
  /** Messages arrivés avant que l'écran de jeu n'écoute (le premier `start` de l'hôte, par exemple). */
  private pending: unknown[] = [];

  constructor(
    private readonly liaison: Liaison,
    readonly peerName: string,
    online: boolean,
    early: unknown[],
  ) {
    this.veille = new Veille(liaison, () => liaison.ferme(), online ? SILENCE_ONLINE_MS : undefined);
    liaison.onCtrl = (m) => {
      if (!m || typeof m !== 'object' || typeof (m as { t?: unknown }).t !== 'string') return;
      if (this.veille.recu(m as { t: string; k?: number })) return;
      if (this.handler) this.handler(m);
      else if (this.pending.length < 100) this.pending.push(m);
    };
    liaison.onFerme = () => {
      this.veille.arrete();
      this.onClose();
    };
    early.forEach((m) => liaison.onCtrl(m));
  }

  /** Branche le destinataire des messages de jeu et lui remet ceux déjà arrivés. */
  listen(handler: (m: unknown) => void): void {
    this.handler = handler;
    const waiting = this.pending;
    this.pending = [];
    waiting.forEach(handler);
  }

  send(m: object): void {
    this.liaison.envoieCtrl(m);
  }

  get latencyMs(): number | null {
    return this.veille.latenceMs;
  }

  close(): void {
    this.liaison.ferme();
  }
}

interface Network {
  salons: Salon[];
  ipsPubliques: string[];
  online: boolean;
}

async function network(code: string | null): Promise<Network> {
  if (code) return { salons: [await salonEnLigne(NET_DUEL_APP, code)], ipsPubliques: [], online: true };
  const { salons, ipsPubliques } = await salonsDuReseau(NET_DUEL_APP);
  return { salons, ipsPubliques, online: false };
}

/**
 * Une liaison neuve dont les messages sont mis de côté jusqu'à la création du
 * `NetLink` : l'autre appareil peut parler dès que les canaux s'ouvrent, avant
 * que `ouverte()` ne nous ait rendu la main.
 */
function newLiaison(n: Network): { liaison: Liaison; early: unknown[] } {
  const liaison = new Liaison(true, n.ipsPubliques, { enLigne: n.online });
  const early: unknown[] = [];
  liaison.onCtrl = (m) => {
    if (early.length < 100) early.push(m);
  };
  return { liaison, early };
}

/**
 * L'hôte annonce sa partie et attend un adversaire. Le premier qui se
 * connecte est retenu, les suivants reçoivent un refus « complet ».
 */
export async function hostDuel(
  code: string | null,
  ad: NetDuelAd,
  onLink: (link: NetLink) => void,
): Promise<{ close: () => void }> {
  const net = await network(code);
  const annuaire = new Annuaire<NetDuelAd>({ app: NET_DUEL_APP, salons: net.salons, valideContenu: validateAd, testament: true });
  await annuaire.ouvre();
  let busy = false;

  annuaire.onSignal = (from: string, salon: number, s: Signal) => {
    if (s.type !== 'offre') return;
    if (busy) {
      void annuaire.signale(from, salon, { type: 'refus', raison: 'complet' });
      return;
    }
    busy = true;
    const { liaison, early } = newLiaison(net);
    void (async () => {
      try {
        const sdp = await liaison.accepteOffre(s.sdp);
        await annuaire.signale(from, salon, { type: 'reponse', sdp });
        await liaison.ouverte();
      } catch {
        liaison.ferme();
        busy = false;
        return;
      }
      annuaire.ferme();
      onLink(new NetLink(liaison, s.nom, net.online, early));
    })();
  };
  annuaire.annonce(ad);
  return { close: () => annuaire.ferme() };
}

/** Le pseudo tel qu'il circule sur le réseau : majuscules sans accent, 14 caractères (voir lan-kit). */
export const netName = (saisie: string): string => nettoiePseudo(saisie);

/** L'invité écoute les parties annoncées et peut en rejoindre une. */
export class DuelFinder {
  private readonly ads = new Map<string, NetAd>();
  private onAnswer: ((s: Signal) => void) | null = null;

  private constructor(
    private readonly annuaire: Annuaire<NetDuelAd>,
    private readonly net: Network,
  ) {}

  static async open(code: string | null, onAds: (ads: NetAd[]) => void): Promise<DuelFinder> {
    const net = await network(code);
    const annuaire = new Annuaire<NetDuelAd>({ app: NET_DUEL_APP, salons: net.salons, valideContenu: validateAd });
    const finder = new DuelFinder(annuaire, net);
    const publish = () => onAds([...finder.ads.values()].sort((a, b) => b.t - a.t));
    annuaire.onAnnonce = (a) => {
      finder.ads.set(a.id, a);
      publish();
    };
    annuaire.onRetrait = (id) => {
      if (finder.ads.delete(id)) publish();
    };
    annuaire.onSignal = (_from, _salon, s) => finder.onAnswer?.(s);
    await annuaire.ouvre();
    annuaire.ecouteAnnonces();
    return finder;
  }

  /** Rejoint une partie ; rejette avec `complet` si quelqu'un est déjà arrivé. */
  async join(ad: NetAd, name: string): Promise<NetLink> {
    const { liaison, early } = newLiaison(this.net);
    try {
      const offer = await liaison.creeOffre();
      const answer = new Promise<string>((resolve, reject) => {
        setTimeout(() => reject(new Error('delai')), JOIN_TIMEOUT_MS);
        this.onAnswer = (s) => {
          if (s.type === 'reponse') resolve(s.sdp);
          else if (s.type === 'refus') reject(new Error(s.raison));
        };
      });
      await this.annuaire.signale(ad.id, ad.salon, { type: 'offre', sdp: offer, nom: name, spect: false });
      await liaison.accepteReponse(await answer);
      await liaison.ouverte();
    } catch (e) {
      liaison.ferme();
      throw e;
    } finally {
      this.onAnswer = null;
    }
    this.close();
    return new NetLink(liaison, ad.name, this.net.online, early);
  }

  close(): void {
    this.annuaire.ferme();
  }
}
