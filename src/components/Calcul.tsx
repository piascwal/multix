/** Un calcul affiché en grand : le × prend sa couleur dorée (signature du jeu). */
export function Calcul({ text }: { text: string }) {
  const [a, b] = text.split('×');
  return (
    <>
      {a}
      {b !== undefined && <i>×</i>}
      {b}
    </>
  );
}
