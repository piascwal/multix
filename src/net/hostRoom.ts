import { parseGuestMessage, uniqueName, type GuestMessage, type NetDuelAd, type NetRules } from '../game/netDuel';
import type { HostHandle, NetLink } from './lobby';

/** Une place dans le salon : l'hôte (sans liaison) en premier, puis les invités dans l'ordre d'arrivée. */
interface Seat {
  name: string;
  link: NetLink | null;
  gone: boolean;
  /** Temps ajouté à chaque réponse de ce joueur (ms), réglé par l'hôte. */
  handicap: number;
}

/**
 * Le salon côté hôte : qui est là, sous quel nom, et à qui parler. Avant la
 * partie, un invité qui part libère sa place ; pendant, il reste au tableau
 * des scores, grisé.
 */
export class HostRoom {
  onChange: () => void = () => {};
  onAnswer: (seat: number, m: GuestMessage) => void = () => {};
  private readonly seats: Seat[];
  private started = false;

  constructor(
    hostName: string,
    private readonly handle: HostHandle,
    private readonly tables: number[],
  ) {
    this.seats = [{ name: hostName, link: null, gone: false, handicap: 0 }];
  }

  get names(): string[] {
    return this.seats.map((s) => s.name);
  }

  get gone(): boolean[] {
    return this.seats.map((s) => s.gone);
  }

  get handicaps(): number[] {
    return this.seats.map((s) => s.handicap);
  }

  /** Pour l'arbitre : un joueur parti ne répondra plus, il ne doit faire attendre personne. */
  get roundHandicaps(): number[] {
    return this.seats.map((s) => (s.gone ? Infinity : s.handicap));
  }

  setHandicap(seat: number, ms: number): void {
    const s = this.seats[seat];
    if (!s) return;
    s.handicap = ms;
    this.changed();
  }

  /** Invités encore connectés. */
  get guestCount(): number {
    return this.seats.filter((s) => s.link && !s.gone).length;
  }

  /** Le ping le plus lent des invités : c'est lui qui fixe le délai d'arbitrage. */
  get maxLatencyMs(): number | null {
    const pings = this.seats.flatMap((s) => (s.link && !s.gone && s.link.latencyMs !== null ? [s.link.latencyMs] : []));
    return pings.length ? Math.max(...pings) : null;
  }

  private get ad(): NetDuelAd {
    return { name: this.seats[0]!.name, tables: this.tables, players: this.seats.length };
  }

  add(link: NetLink): void {
    if (this.started) {
      link.close();
      return;
    }
    const seat: Seat = { name: uniqueName(link.peerName, this.names), link, gone: false, handicap: 0 };
    this.seats.push(seat);
    link.listen((m) => {
      const answer = parseGuestMessage(m);
      const i = this.seats.indexOf(seat);
      if (answer && i > 0 && !seat.gone) this.onAnswer(i, answer);
    });
    link.onClose = () => {
      if (this.started) seat.gone = true;
      else this.seats.splice(this.seats.indexOf(seat), 1);
      this.changed();
    };
    this.changed();
  }

  private changed(): void {
    if (!this.started) this.handle.update(this.ad);
    this.broadcastPlayers();
    this.onChange();
  }

  private broadcastPlayers(): void {
    this.broadcast({ t: 'players', names: this.names, gone: this.gone, handicaps: this.handicaps });
  }

  broadcast(m: object): void {
    for (const s of this.seats) if (s.link && !s.gone) s.link.send(m);
  }

  /** Lance la partie (ou la revanche) : plus personne n'entre, chacun apprend sa place. */
  start(rules: NetRules): void {
    if (!this.started) {
      this.started = true;
      this.handle.lock();
    }
    this.broadcastPlayers();
    this.seats.forEach((s, i) => {
      if (s.link && !s.gone) s.link.send({ t: 'start', you: i, rules });
    });
  }

  close(): void {
    this.handle.close();
    for (const s of this.seats) {
      if (!s.link) continue;
      s.link.onClose = () => {};
      s.link.close();
    }
  }
}
