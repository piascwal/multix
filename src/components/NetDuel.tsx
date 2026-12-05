import './NetDuel.css';
import { useEffect, useState } from 'preact/hooks';
import type { NetLink } from '../net/lobby';
import { useNetDuelGuest, useNetDuelHost } from '../net/useNetDuel';
import { DuelResults } from './DuelResults';
import { NetDuelBoard } from './NetDuelBoard';
import { NetDuelLobby, type NetRole } from './NetDuelLobby';

interface Effects {
  flashScreen: (color: 'green' | 'red') => void;
}

interface NetDuelProps {
  tables: ReadonlySet<number>;
  defaultName: string;
  initialCode: string | null;
  effects: Effects;
  onNameChange: (name: string) => void;
  onExit: () => void;
}

interface Session {
  link: NetLink;
  role: NetRole;
  myName: string;
}

/** Latence affichée, rafraîchie chaque seconde (la veille de lan-kit la mesure en continu). */
function useLatency(link: NetLink): number | null {
  const [ms, setMs] = useState(link.latencyMs);
  useEffect(() => {
    const t = setInterval(() => setMs(link.latencyMs), 1000);
    return () => clearInterval(t);
  }, [link]);
  return ms;
}

function HostSession({ session, tables, effects, onExit }: { session: Session; tables: number[]; effects: Effects; onExit: () => void }) {
  const { state, answer, rematch } = useNetDuelHost(session.link, session.myName, tables, effects);
  const latency = useLatency(session.link);
  if (state.phase === 'results' && state.result) return <DuelResults result={state.result} onMenu={onExit} onReplay={rematch} />;
  return <NetDuelBoard state={state} me={1} latencyMs={latency} onAnswer={answer} />;
}

function GuestSession({ session, effects, onExit }: { session: Session; effects: Effects; onExit: () => void }) {
  const { state, answer } = useNetDuelGuest(session.link, effects);
  const latency = useLatency(session.link);
  if (state.phase === 'results' && state.result) return <DuelResults result={state.result} onMenu={onExit} />;
  return <NetDuelBoard state={state} me={2} latencyMs={latency} onAnswer={answer} />;
}

/** Duel sur deux appareils : salon d'attente, puis partie tant que la liaison tient. */
export function NetDuel({ tables, defaultName, initialCode, effects, onNameChange, onExit }: NetDuelProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState('');
  // le lien d'invitation ne sert qu'une fois : après une déconnexion, on revient au salon d'attente vierge
  const [code, setCode] = useState(initialCode);

  useEffect(() => () => session?.link.close(), [session]);

  function connected(link: NetLink, role: NetRole, myName: string): void {
    onNameChange(myName);
    setCode(null);
    link.onClose = () => {
      setError(`Connexion perdue avec ${link.peerName}.`);
      setSession(null);
    };
    setError('');
    setSession({ link, role, myName });
  }

  function exit(): void {
    if (session) session.link.onClose = () => {};
    onExit();
  }

  if (!session)
    return (
      <NetDuelLobby
        tables={[...tables].sort((a, b) => a - b)}
        defaultName={defaultName}
        initialCode={code}
        error={error}
        onConnected={connected}
        onBack={onExit}
      />
    );
  if (session.role === 'host')
    return <HostSession session={session} tables={[...tables]} effects={effects} onExit={exit} />;
  return <GuestSession session={session} effects={effects} onExit={exit} />;
}
