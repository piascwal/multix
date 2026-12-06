import { normaliseCode } from '@piascwal/lan-kit';
import { useEffect, useRef, useState } from 'preact/hooks';
import { isDefaultName } from '../game/netDuel';
import { DuelFinder, netName, type NetAd, type NetLink } from '../net/lobby';
import { Icon } from './Icon';

interface NetDuelLobbyProps {
  defaultName: string;
  /** Code reçu par un lien d'invitation : on rejoint directement ce salon dès que le pseudo est saisi. */
  initialCode: string | null;
  error: string;
  /** Créer une partie (le choix des tables vient ensuite) ; `online` : par Internet, avec un code. */
  onHost: (myName: string, online: boolean) => void;
  onJoined: (link: NetLink, myName: string) => void;
  onBack: () => void;
}

type Step = { k: 'idle' } | { k: 'browsing'; code: string | null } | { k: 'joining' };

/** Les erreurs de lan-kit et de la liaison, en mots d'enfant. */
export function explainNetError(e: unknown): string {
  const m = e instanceof Error ? e.message : '';
  if (m === 'reseau') return 'Réseau Wi-Fi introuvable (Wi-Fi invité ?). Essaie plutôt par Internet avec un code.';
  if (m.startsWith('aucun serveur')) return 'Pas de connexion Internet pour trouver les autres appareils.';
  if (m === 'complet') return 'Cette partie a déjà commencé, ou elle est pleine.';
  if (m === 'code') return 'Ce code n’est pas valide.';
  return 'Connexion impossible. Vérifie que les appareils sont sur le même Wi-Fi, ou passe par un code.';
}

/** Entrée du multi : son pseudo, puis créer ou rejoindre, sur le Wi-Fi (en premier) ou par Internet. */
export function NetDuelLobby({ defaultName, initialCode, error, onHost, onJoined, onBack }: NetDuelLobbyProps) {
  const [name, setName] = useState(isDefaultName(defaultName) ? '' : defaultName);
  const [codeInput, setCodeInput] = useState(initialCode ?? '');
  const [step, setStep] = useState<Step>({ k: 'idle' });
  const [ads, setAds] = useState<NetAd[]>([]);
  const [message, setMessage] = useState(error || (initialCode ? 'Choisis ton pseudo pour rejoindre la partie.' : ''));
  const [nameError, setNameError] = useState(false);
  const closeRef = useRef<(() => void) | null>(null);
  const finderRef = useRef<DuelFinder | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  /** Incrémenté à chaque annulation : une ouverture qui aboutit après coup est refermée aussitôt. */
  const attempt = useRef(0);

  useEffect(() => () => closeRef.current?.(), []);

  /** Le pseudo réseau, ou null (et le champ en rouge) tant que c'est le pseudo par défaut. */
  function checkedName(): string | null {
    if (isDefaultName(name)) {
      setNameError(true);
      setMessage('Choisis ton pseudo pour que les autres te reconnaissent.');
      inputRef.current?.focus();
      return null;
    }
    return netName(name);
  }

  function stop(): void {
    attempt.current++;
    closeRef.current?.();
    closeRef.current = null;
    finderRef.current = null;
    setAds([]);
    setStep({ k: 'idle' });
  }

  function host(online: boolean): void {
    const me = checkedName();
    if (me) onHost(me, online);
  }

  async function browse(code: string | null): Promise<void> {
    const me = checkedName();
    if (!me) return;
    setMessage('');
    setStep({ k: 'browsing', code });
    const mine = ++attempt.current;
    let latest: NetAd[] = [];
    try {
      // par code, il n'y a qu'une partie dans le salon : on la rejoint dès qu'elle apparaît
      const finder = await DuelFinder.open(code, (list) => {
        latest = list;
        setAds(list);
        if (code && list[0] && finderRef.current) void join(list[0], me);
      });
      if (mine !== attempt.current) {
        finder.close();
        return;
      }
      finderRef.current = finder;
      closeRef.current = () => finder.close();
      if (code && latest[0]) void join(latest[0], me);
    } catch (e) {
      if (mine !== attempt.current) return;
      stop();
      setMessage(explainNetError(e));
    }
  }

  function browseWithCode(): void {
    const code = normaliseCode(codeInput);
    if (!code) setMessage('Ce code n’est pas valide : 8 lettres ou chiffres, comme NYXK-4K7P.');
    else void browse(code);
  }

  async function join(ad: NetAd, me: string): Promise<void> {
    const finder = finderRef.current;
    if (!finder) return;
    finderRef.current = null;
    setStep({ k: 'joining' });
    try {
      const link = await finder.join(ad, me);
      closeRef.current = null;
      onJoined(link, me);
    } catch (e) {
      stop();
      setMessage(explainNetError(e));
    }
  }

  if (step.k !== 'idle') {
    return (
      <section class="screen active">
        <h1 class="neon-title net-title">
          <Icon name="wifi-high" /> MULTI
        </h1>
        <div class="panel">
          {step.k === 'joining' && (
            <div class="net-waiting">
              <Icon name="plug" /> Connexion…
            </div>
          )}
          {step.k === 'browsing' && step.code && (
            <div class="net-waiting">
              <Icon name="magnifying-glass" /> Recherche du salon {step.code}…
            </div>
          )}
          {step.k === 'browsing' && !step.code && (
            <>
              {ads.length === 0 && (
                <div class="net-waiting">
                  <Icon name="magnifying-glass" /> Recherche des parties sur ce Wi-Fi…
                </div>
              )}
              {ads.map((ad) => (
                <button key={ad.id} type="button" class="mode-card net-ad" onClick={() => void join(ad, netName(name))}>
                  <span class="mode-card-title">
                    <Icon name="crown" /> {ad.name}
                  </span>
                  <span class="mode-card-desc">
                    {ad.players} joueur{ad.players > 1 ? 's' : ''} · tables {ad.tables.join(', ')}
                  </span>
                </button>
              ))}
            </>
          )}
        </div>
        <button type="button" class="btn-secondary btn-icon-text net-wide" onClick={stop}>
          <Icon name="x" /> Annuler
        </button>
      </section>
    );
  }

  return (
    <section class="screen active">
      <h1 class="neon-title net-title">
        <Icon name="wifi-high" /> MULTI
      </h1>

      <div class="panel">
        <div class="section-label">
          <span class="dot" />
          Ton pseudo
        </div>
        <input
          ref={inputRef}
          type="text"
          class={`text-input${nameError ? ' text-input--error' : ''}`}
          maxLength={14}
          placeholder="Ton pseudo"
          value={name}
          onInput={(e) => {
            setName((e.target as HTMLInputElement).value);
            setNameError(false);
          }}
        />
      </div>

      <div class="panel net-wifi">
        <div class="section-label">
          <span class="dot" />
          <Icon name="wifi-high" /> Sur le même Wi-Fi
        </div>
        <button type="button" class="btn-start" onClick={() => host(false)}>
          <Icon name="crown" /> CRÉER UNE PARTIE
        </button>
        <button type="button" class="btn-start btn-start--alt" onClick={() => void browse(null)}>
          <Icon name="users-three" /> REJOINDRE
        </button>
      </div>

      <div class="panel">
        <div class="section-label">
          <span class="dot" />
          <Icon name="globe" /> Par Internet, avec un code
        </div>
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
        <button type="button" class="btn-secondary net-wide" onClick={() => host(true)}>
          Créer un salon avec code
        </button>
      </div>

      <div class="hint-error">{message}</div>
      <button type="button" class="btn-secondary btn-icon-text net-wide" onClick={onBack}>
        <Icon name="caret-left" /> Retour
      </button>
    </section>
  );
}
