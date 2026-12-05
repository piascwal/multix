import type { IconName } from '../../components/Icon';

// Les multimon : créatures compagnons qui évoluent pendant la partie.
// Noms, types et couleurs viennent de la banque de sprites (multimons/<id>/multimon.json dans
// piascwal/sprite-bank) : les garder identiques. Les images, elles, sont copiées par `npm run sprites`.

export interface MultimonInfo {
  id: string;
  name: string;
  typeLabel: string;
  /** Icône du type (cf. components/Icon). */
  icon: IconName;
  color: string;
  accent: string;
  /** Nom de chaque évolution, de la forme bébé (0) à la forme ultime. */
  stages: readonly string[];
}

export const MULTIMONS: readonly MultimonInfo[] = [
  {
    id: 'braizou',
    name: 'Braizou',
    typeLabel: 'Feu',
    icon: 'fire',
    color: '#ff6a2b',
    accent: '#ffd23f',
    stages: ['Braizou', 'Flamèchon', 'Tisonnard', 'Brasillon', 'Fournaxe', 'Pyrolynx', 'Incandor', 'Magmaréon', 'Volcanox', 'Solarix', 'Infernalion', 'Astrabraise'],
  },
  {
    id: 'plouffy',
    name: 'Plouffy',
    typeLabel: 'Eau',
    icon: 'drop',
    color: '#2bc8ff',
    accent: '#7bf0e0',
    stages: ['Plouffy', 'Bulloplic', 'Clapotin', 'Ondulix', 'Remousse', 'Maréor', 'Torrentis', 'Abyssol', 'Tsunamorph', 'Coralys', 'Léviaflot', 'Océanis Prime'],
  },
  {
    id: 'germillon',
    name: 'Germillon',
    typeLabel: 'Plante',
    icon: 'leaf',
    color: '#39d353',
    accent: '#ff8fc8',
    stages: ['Germillon', 'Pousseton', 'Bourgeonet', 'Feuillard', 'Florissimo', 'Sylvaneau', 'Écorcier', 'Ronceroi', 'Sylvacorne', 'Floralys', 'Gaïamorph', 'Sylvadivin'],
  },
  {
    id: 'voltik',
    name: 'Voltik',
    typeLabel: 'Foudre',
    icon: 'lightning',
    color: '#ffd23f',
    accent: '#b967ff',
    stages: ['Voltik', 'Zippik', 'Étincelor', 'Ampéroc', 'Jouléon', 'Volthorn', 'Fulgurix', 'Orageon', 'Tonnerax', 'Électrarque', 'Tempestor', 'Fulminex'],
  },
  {
    id: 'givrou',
    name: 'Givrou',
    typeLabel: 'Glace',
    icon: 'snowflake',
    color: '#9fe8ff',
    accent: '#e8f7ff',
    stages: ['Givrou', 'Flocounet', 'Frimasson', 'Glacinelle', 'Givralis', 'Cristalou', 'Blizzarion', 'Polarok', 'Aurorian', 'Cryostral', 'Glaciathan', 'Boréalis'],
  },
  {
    id: 'nebulo',
    name: 'Nébulo',
    typeLabel: 'Cosmos',
    icon: 'sparkle',
    color: '#8b5cf6',
    accent: '#ffd23f',
    stages: ['Nébulo', 'Lunichou', 'Astrillon', 'Comètin', 'Orbitron', 'Stellarion', 'Nébulard', 'Gravitor', 'Supernovax', 'Galaxior', 'Cosmotitan', 'Infinitus'],
  },
];

export function multimonById(id: string | null | undefined): MultimonInfo | undefined {
  return MULTIMONS.find((m) => m.id === id);
}
