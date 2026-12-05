import { genereCode, lienInvitation, normaliseCode } from '@piascwal/lan-kit';
import { useEffect, useRef, useState } from 'preact/hooks';
import { DuelFinder, hostDuel, netName, type NetAd, type NetLink } from '../net/lobby';
import { Icon } from './Icon';

export type NetRole = 'host' | 'guest';

interface NetDuelLobbyProps {
  tables: readonly number[];
  defaultName: string;
  /** Code reçu par un lien d'invitation : on rejoint directement ce salon. */
  initialCode: string | null;
  error: string;
  onConnected: (link: NetLink, role: NetRole, myName: string) => void;
  onBack: () => void;
}

type Step = { k: 'idle' } | { k: 'hosting'; code: string | null } | { k: 'browsing'; code: string | null } | { k: 'joining' };

/** Les erreurs de lan-kit et de la liaison, en mots d'enfant. */
function explain(e: unknown): string {
  const m = e instanceof Error ? e.message : '';
  if (m === 'reseau') return 'Réseau Wi-Fi introuvable (Wi-Fi invité ?). Essaie plutôt par Internet avec un code.';
  if (m.startsWith('aucun serveur')) return 'Pas de connexion Internet pour trouver l’autre appareil.';
  if (m === 'complet') return 'Cette partie a déjà un adversaire.';
  if (m === 'code') return 'Ce code n’est pas valide.';
  return 'Connexion impossible. Vérifie que les deux appareils sont sur le même Wi-Fi, ou passe par un code.';
}

export function NetDuelLobby({ tables, defaultName, initialCode, error, onConnected, onBack }: NetDuelLobbyProps) {
  const [name, setName] = useState(defaultName);
  const [codeInput, setCodeInput] = useState(initialCode ?? '');
  const [step, setStep] = useState<Step>({ k: 'idle' });
  const [ads, setAds] = useState<NetAd[]>([]);
  const [message, setMessage] = useState(error);
  const [copied, setCopied] = useState(false);
  const closeRef = useRef<(() => void) | null>(null);
  const finderRef = useRef<DuelFinder | null>(null);
  /** Incrémenté à chaque annulation : une ouverture qui aboutit après coup est refermée aussitôt. */
  const attempt = useRef(0);
  const myName = () => netName(name);

  function stop(): void {
    attempt.current++;
    closeRef.current?.();
    closeRef.current = null;
    finderRef.current = null;
    setAds([]);
    setStep({ k: 'idle' });
  }

  useEffect(() => {
    if (initialCode) void browse(initialCode);
    return () => closeRef.current?.();
  }, []);

  async function host(online: boolean): Promise<void> {
    if (tables.length === 0) {
      setMessage('Choisis au moins une table sur l’écran précédent pour créer la partie.');
      return;
    }
    const code = online ? genereCode() : null;
    setMessage('');
    setStep({ k: 'hosting', code });
    const mine = ++attempt.current;
    try {
      const h = await hostDuel(code, { name: myName(), tables: [...tables] }, (link) => {
        closeRef.current = null;
        onConnected(link, 'host', myName());
      });
      if (mine !== attempt.current) h.close();
      else closeRef.current = h.close;
    } catch (e) {
      if (mine !== attempt.current) return;
      stop();
      setMessage(explain(e));
    }
  }

  async function browse(code: string | null): Promise<void> {
    setMessage('');
    setStep({ k: 'browsing', code });
    const mine = ++attempt.current;
    let latest: NetAd[] = [];
    try {
      // par code, il n'y a qu'une partie dans le salon : on la rejoint dès qu'elle apparaît
      const finder = await DuelFinder.open(code, (list) => {
        latest = list;
        setAds(list);
        if (code && list[0] && finderRef.current) void join(list[0]);
      });
      if (mine !== attempt.current) {
        finder.close();
        return;
      }
      finderRef.current = finder;
      closeRef.current = () => finder.close();
      if (code && latest[0]) void join(latest[0]);
    } catch (e) {
      if (mine !== attempt.current) return;
      stop();
      setMessage(explain(e));
    }
  }

  function browseWithCode(): void {
    const code = normaliseCode(codeInput);
    if (!code) setMessage('Ce code n’est pas valide : 8 lettres ou chiffres, comme NYXK-4K7P.');
    else void browse(code);
  }

  async function join(ad: NetAd): Promise<void> {
    const finder = finderRef.current;
    if (!finder) return;
    finderRef.current = null;
    setStep({ k: 'joining' });
    try {
      const link = await finder.join(ad, myName());
      closeRef.current = null;
      onConnected(link, 'guest', myName());
    } catch (e) {
      stop();
      setMessage(explain(e));
    }
  }

  async function share(code: string): Promise<void> {
    const url = lienInvitation(location.href, code);
    if (navigator.share) {
      await navigator.share({ title: 'Duel Multi Fusion', text: `Rejoins mon duel avec le code ${code}`, url }).catch(() => {});
      return;
    }
    await navigator.clipboard?.writeText(url).then(() => setCopied(true), () => {});
  }

  if (step.k !== 'idle') {
    return (
      <section class="screen active">
        <h1 class="neon-title" style={{ fontSize: 'clamp(22px,6vw,34px)' }}>
          <Icon name="broadcast" /> DUEL EN RÉSEAU
        </h1>
        <div class="panel">
          {step.k === 'hosting' && step.code && (
            <>
              <div class="section-label">
                <span class="dot" />
                Code du salon
              </div>
              <div class="net-code">{step.code}</div>
              <button type="button" class="btn-secondary" style={{ width: '100%' }} onClick={() => void share(step.code!)}>
                {copied ? (
                  <>
                    <Icon name="check-circle" /> Lien copié
                  </>
                ) : (
                  <>
                    <Icon name="link" /> Envoyer le lien d’invitation
                  </>
                )}
              </button>
            </>
          )}
          {step.k === 'hosting' && <div class="net-waiting"><Icon name="hourglass" /> En attente d’un adversaire…</div>}
          {step.k === 'joining' && <div class="net-waiting"><Icon name="plug" /> Connexion…</div>}
          {step.k === 'browsing' && step.code && <div class="net-waiting"><Icon name="magnifying-glass" /> Recherche du salon {step.code}…</div>}
          {step.k === 'browsing' && !step.code && (
            <>
              <div class="section-label">
                <span class="dot" />
                Parties sur ce Wi-Fi
              </div>
              {ads.length === 0 && (
                <div class="net-waiting"><Icon name="magnifying-glass" /> Recherche… Sur l’autre appareil, choisis « Créer la partie ».</div>
              )}
              {ads.map((ad) => (
                <button key={ad.id} type="button" class="mode-card net-ad" onClick={() => void join(ad)}>
                  <span class="mode-card-title"><Icon name="sword" /> {ad.name}</span>
                  <span class="mode-card-desc">Tables {ad.tables.join(', ')}</span>
                </button>
              ))}
            </>
          )}
        </div>
        <button type="button" class="btn-secondary" style={{ width: '100%', marginTop: '12px' }} onClick={stop}>
          <Icon name="x" /> Annuler
        </button>
      </section>
    );
  }

  return (
    <section class="screen active">
      <h1 class="neon-title" style={{ fontSize: 'clamp(22px,6vw,34px)' }}>
        <Icon name="broadcast" /> DUEL EN RÉSEAU
      </h1>

      <div class="panel">
        <div class="section-label">
          <span class="dot" />
          Ton pseudo
        </div>
        <input
          type="text"
          class="text-input"
          maxLength={14}
          placeholder="Joueur"
          value={name}
          onInput={(e) => setName((e.target as HTMLInputElement).value)}
        />
      </div>

      <div class="panel">
        <div class="section-label">
          <span class="dot" />
          <Icon name="wifi-high" /> Sur le même Wi-Fi
        </div>
        <div class="net-actions">
          <button type="button" class="btn-primary" onClick={() => void host(false)}>
            Créer la partie
          </button>
          <button type="button" class="btn-secondary" onClick={() => void browse(null)}>
            Chercher une partie
          </button>
        </div>
      </div>

      <div class="panel">
        <div class="section-label">
          <span class="dot" />
          <Icon name="globe" /> Par Internet, avec un code
        </div>
        <button type="button" class="btn-primary" style={{ width: '100%', marginBottom: '10px' }} onClick={() => void host(true)}>
          Créer un salon
        </button>
        <div class="net-actions">
          <input
            type="text"
            class="text-input"
            placeholder="CODE"
            autocapitalize="characters"
            value={codeInput}
            onInput={(e) => setCodeInput((e.target as HTMLInputElement).value)}
          />
          <button type="button" class="btn-secondary" onClick={browseWithCode}>
            Rejoindre
          </button>
        </div>
      </div>

      <div class="hint-error">{message}</div>
      <div class="selection-info" style={{ textAlign: 'center' }}>
        Celui qui crée la partie choisit les tables ({tables.length ? tables.join(', ') : 'aucune pour l’instant'}).
      </div>
      <button type="button" class="btn-secondary" style={{ width: '100%', marginTop: '12px' }} onClick={onBack}>
        <Icon name="caret-left" /> Retour
      </button>
    </section>
  );
}
