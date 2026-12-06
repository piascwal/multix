import './NetDuel.css';
import { genereCode } from '@piascwal/lan-kit';
import { useEffect, useRef, useState } from 'preact/hooks';
import { HostRoom } from '../net/hostRoom';
import { hostGame, type NetLink } from '../net/lobby';
import { useNetGameGuest, useNetGameHost } from '../net/useNetDuel';
import { Icon } from './Icon';
import { NetDuelBoard } from './NetDuelBoard';
import { explainNetError, NetDuelLobby } from './NetDuelLobby';
import { NetResults } from './NetResults';
import { NetRoom } from './NetRoom';
import { StepTables } from './setup/StepTables';

interface Effects {
  flashScreen: (color: 'green' | 'red') => void;
}

interface NetDuelProps {
  defaultName: string;
  initialCode: string | null;
  effects: Effects;
  onNameChange: (name: string) => void;
  onExit: () => void;
}

type Session =
  | { k: 'lobby' }
  | { k: 'tables'; myName: string; online: boolean }
  | { k: 'opening' }
  | { k: 'host'; room: HostRoom; code: string | null; tables: number[] }
  | { k: 'guest'; link: NetLink };

const ALL_TABLES = Array.from({ length: 11 }, (_, i) => i + 2);

/** Latence affichée, rafraîchie chaque seconde (la veille de lan-kit la mesure en continu). */
function useLatency(link: NetLink): number | null {
  const [ms, setMs] = useState(link.latencyMs);
  useEffect(() => {
    const t = setInterval(() => setMs(link.latencyMs), 1000);
    return () => clearInterval(t);
  }, [link]);
  return ms;
}

/** Choix des tables par celui qui crée la partie. */
function HostTables({ onOpen, onBack }: { onOpen: (tables: number[]) => void; onBack: () => void }) {
  const [tables, setTables] = useState<Set<number>>(new Set());
  const [error, setError] = useState('');
  function toggle(t: number): void {
    setTables((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
    setError('');
  }
  return (
    <section class="screen active">
      <h1 class="neon-title net-title">
        <Icon name="squares-four" /> TABLES DE LA PARTIE
      </h1>
      <StepTables tables={tables} onToggleTable={toggle} onSelectAll={(all) => setTables(all ? new Set() : new Set(ALL_TABLES))} />
      <div class="hint-error">{error}</div>
      <div class="net-footer">
        <button type="button" class="btn-secondary" onClick={onBack}>
          <Icon name="caret-left" /> Retour
        </button>
        <button
          type="button"
          class="btn-start"
          onClick={() => (tables.size ? onOpen([...tables].sort((a, b) => a - b)) : setError('Choisis au moins une table !'))}
        >
          <Icon name="check" /> OUVRIR
        </button>
      </div>
    </section>
  );
}

interface HostSessionProps {
  session: Extract<Session, { k: 'host' }>;
  effects: Effects;
  onExit: () => void;
  onAlone: () => void;
}

function HostSession({ session, effects, onExit, onAlone }: HostSessionProps) {
  const { room } = session;
  const { state, answer, start } = useNetGameHost(room, session.tables, effects);
  const alone = state.phase !== 'room' && state.gone.slice(1).every(Boolean);
  useEffect(() => {
    if (alone) onAlone();
  }, [alone]);
  if (state.phase === 'room')
    return (
      <NetRoom
        names={state.names}
        handicaps={state.handicaps}
        me={0}
        code={session.code}
        onSetHandicap={(i, ms) => room.setHandicap(i, ms)}
        onStart={() => start()}
        onLeave={onExit}
      />
    );
  if (state.phase === 'results') return <NetResults state={state} onMenu={onExit} onReplay={() => start()} />;
  return <NetDuelBoard state={state} latencyMs={null} onAnswer={answer} />;
}

function GuestSession({ link, effects, onExit }: { link: NetLink; effects: Effects; onExit: () => void }) {
  const { state, answer } = useNetGameGuest(link, effects);
  const latency = useLatency(link);
  if (state.phase === 'room') return <NetRoom names={state.names} handicaps={state.handicaps} me={state.me} code={null} onLeave={onExit} />;
  if (state.phase === 'results') return <NetResults state={state} onMenu={onExit} />;
  return <NetDuelBoard state={state} latencyMs={latency} onAnswer={answer} />;
}

/** Partie multi sur plusieurs appareils : entrée, choix des tables, salon, partie, tant que les liaisons tiennent. */
export function NetDuel({ defaultName, initialCode, effects, onNameChange, onExit }: NetDuelProps) {
  const [session, setSession] = useState<Session>({ k: 'lobby' });
  const [error, setError] = useState('');
  // le lien d'invitation ne sert qu'une fois : après une déconnexion, on revient à l'entrée vierge
  const [code, setCode] = useState(initialCode);
  const opening = useRef(0);

  useEffect(
    () => () => {
      if (session.k === 'host') session.room.close();
      if (session.k === 'guest') {
        session.link.onClose = () => {};
        session.link.close();
      }
    },
    [session],
  );

  function backToLobby(message: string): void {
    setError(message);
    setSession({ k: 'lobby' });
  }

  async function open(myName: string, online: boolean, tables: number[]): Promise<void> {
    const mine = ++opening.current;
    setSession({ k: 'opening' });
    const roomCode = online ? genereCode() : null;
    let room: HostRoom | null = null;
    const early: NetLink[] = [];
    try {
      const handle = await hostGame(roomCode, { name: myName, tables, players: 1 }, (link) => (room ? room.add(link) : early.push(link)));
      if (mine !== opening.current) {
        handle.close();
        return;
      }
      const r = new HostRoom(myName, handle, tables);
      room = r;
      early.forEach((l) => r.add(l));
      setError('');
      setSession({ k: 'host', room: r, code: roomCode, tables });
    } catch (e) {
      if (mine === opening.current) backToLobby(explainNetError(e));
    }
  }

  function joined(link: NetLink, myName: string): void {
    onNameChange(myName);
    setCode(null);
    link.onClose = () => backToLobby(`Connexion perdue avec ${link.peerName}.`);
    setError('');
    setSession({ k: 'guest', link });
  }

  if (session.k === 'lobby')
    return (
      <NetDuelLobby
        defaultName={defaultName}
        initialCode={code}
        error={error}
        onHost={(myName, online) => {
          onNameChange(myName);
          setSession({ k: 'tables', myName, online });
        }}
        onJoined={joined}
        onBack={onExit}
      />
    );
  if (session.k === 'tables')
    return <HostTables onOpen={(tables) => void open(session.myName, session.online, tables)} onBack={() => setSession({ k: 'lobby' })} />;
  if (session.k === 'opening')
    return (
      <section class="screen active">
        <div class="net-waiting">
          <Icon name="broadcast" /> Ouverture du salon…
        </div>
        <button
          type="button"
          class="btn-secondary btn-icon-text net-wide"
          onClick={() => {
            opening.current++;
            setSession({ k: 'lobby' });
          }}
        >
          <Icon name="x" /> Annuler
        </button>
      </section>
    );
  if (session.k === 'host') return (
      <HostSession
        key="host"
        session={session}
        effects={effects}
        onExit={onExit}
        onAlone={() => backToLobby('Tous les autres joueurs sont partis.')}
      />
    );
  return <GuestSession key="guest" link={session.link} effects={effects} onExit={onExit} />;
}
