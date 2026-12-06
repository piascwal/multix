import { useEffect, useRef, useState } from 'preact/hooks';
import type { LeaderboardEntry } from '../game/types';
import { Icon } from './Icon';

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  highlightId?: string | null;
  /** Si fourni, la ligne mise en avant porte un crayon pour changer son nom. */
  onRename?: (name: string) => void;
}

export function LeaderboardTable({ entries, highlightId, onRename }: LeaderboardTableProps) {
  const highlightRef = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    if (highlightId && highlightRef.current) {
      const timer = setTimeout(() => {
        highlightRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 200);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [highlightId]);

  return (
    <div class="lb-scroll">
      <table class="lb-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Joueur</th>
            <th>Score</th>
            <th>Combo</th>
          </tr>
        </thead>
        <tbody>
          {entries.length === 0 ? (
            <tr>
              <td colSpan={4} style={{ textAlign: 'center', opacity: 0.6, padding: '16px' }}>
                Aucun score enregistré pour le moment
              </td>
            </tr>
          ) : (
            entries.map((entry, idx) => {
              const isHighlighted = entry.id === highlightId;
              return (
                <tr key={entry.id} ref={isHighlighted ? highlightRef : null} class={isHighlighted ? 'current-entry' : ''}>
                  <td>{idx + 1}</td>
                  <td>{isHighlighted && onRename ? <EditableName name={entry.name} onRename={onRename} /> : entry.name}</td>
                  <td>{entry.score}</td>
                  <td>{entry.combo}</td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

/** Nom de la ligne qu'on vient d'ajouter : un crayon l'ouvre en champ, Entrée ou un appui ailleurs valide. */
function EditableName({ name, onRename }: { name: string; onRename: (name: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const inputRef = useRef<HTMLInputElement>(null);
  const editingRef = useRef(false);

  useEffect(() => {
    if (!editing) return;
    inputRef.current?.focus();
    inputRef.current?.select();
  }, [editing]);

  function commit(): void {
    // Entrée puis la perte de focus à la fermeture du champ : ne valider qu'une fois
    if (!editingRef.current) return;
    editingRef.current = false;
    setEditing(false);
    const next = draft.trim();
    if (next && next !== name) onRename(next);
    else setDraft(name);
  }

  if (editing) {
    return (
      <form
        class="lb-name-edit"
        onSubmit={(e) => {
          e.preventDefault();
          commit();
        }}
      >
        <input
          ref={inputRef}
          type="text"
          class="lb-name-input"
          maxLength={15}
          aria-label="Nom du joueur"
          value={draft}
          onInput={(e) => setDraft((e.target as HTMLInputElement).value)}
          onBlur={commit}
        />
      </form>
    );
  }

  return (
    <button
      type="button"
      class="lb-name-btn"
      aria-label={`Changer le nom (${name})`}
      onClick={() => {
        setDraft(name);
        editingRef.current = true;
        setEditing(true);
      }}
    >
      <span class="lb-name-text">{name}</span>
      <Icon name="pencil-simple" />
    </button>
  );
}
