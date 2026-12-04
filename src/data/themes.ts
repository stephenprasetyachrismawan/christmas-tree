import type {
  OrnamentCatalogItem,
  PanoramaId,
  QuestStatus,
  ThemeConfig,
  ThemeProgress,
} from '../types';

// Priority order requested: Foto first, then Surat, then Baubles & other ornaments
const PRIORITY_PERSONAL: OrnamentCatalogItem[] = [
  {
    id: 'photo_frame',
    label: 'Foto',
    kind: 'photo_frame',
    color: '#FAF6EE',
    accentColor: '#DFBE74',
    icon: 'photo',
    description: 'Gantung foto dari galeri HP',
  },
  {
    id: 'wish_tag',
    label: 'Surat',
    kind: 'wish_tag',
    color: '#F6ECD8',
    accentColor: '#C82333',
    icon: 'wish',
    description: 'Tulis surat & harapan Natal',
  },
];

export const PANORAMAS: { id: PanoramaId; label: string; url: string; previewColor: string }[] = [
  {
    id: 'cozy-christmas',
    label: 'Ruang Natal',
    url: './panoramas/cozy-christmas.jpg',
    previewColor: '#3a2218',
  },
  {
    id: 'warm-cabin',
    label: 'Kabin Kayu',
    url: './panoramas/warm-cabin.jpg',
    previewColor: '#4c321e',
  },
  {
    id: 'snowy-winter',
    label: 'Alam Salju',
    url: './panoramas/snowy-winter.jpg',
    previewColor: '#23425c',
  },
  {
    id: 'starry-night',
    label: 'Malam Bintang',
    url: './panoramas/starry-night.jpg',
    previewColor: '#121d36',
  },
];

export const DEFAULT_THEME_PANORAMA: Record<string, PanoramaId> = {
  'classic-cozy': 'cozy-christmas',
  'winter-wonderland': 'snowy-winter',
  'candy-gingerbread': 'cozy-christmas',
  'midnight-starlight': 'starry-night',
  'rustic-nordic': 'warm-cabin',
};

export interface YoutubeChristmasTrack {
  id: string;
  title: string;
  vibe: string;
}

export const YOUTUBE_CHRISTMAS_TRACKS: YoutubeChristmasTrack[] = [
  { id: 'H9FwZLvhrXU', title: 'Cozy Christmas Jazz', vibe: 'Fireplace & Jazz' },
  { id: 'vW1kHc9fKEI', title: 'Soft Christmas Piano', vibe: 'Damai & Hangat' },
  { id: '5UL72uimWcY', title: 'Christmas Lofi Beats', vibe: 'Santai & Modern' },
  { id: 'nljDghkPW1A', title: 'Fireplace Ambience', vibe: 'Klasik Natal' },
  { id: 'O_Yoo-GY2uI', title: 'Peaceful Carols Piano', vibe: 'Instrumental' },
];

export function extractYoutubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

export const THEMES: ThemeConfig[] = [
  {
    id: 'classic-cozy',
    index: 0,
    name: 'Classic Cozy',
    subtitle: 'Cemara hangat, kilau emas & merah klasik',
    badge: 'Tema 1',
    skyTop: '#071713',
    skyBottom: '#133128',
    fogColor: '#0e251e',
    treeColor: '#194a34',
    treeTipColor: '#286949',
    frostAmount: 0.08,
    lightColors: ['#FFE29A', '#FFC55C', '#FFF3D1'],
    garlandColor: '#DFBE74',
    floorColor: '#112620',
    rugColor: '#6E1D23',
    ambientIntensity: 0.72,
    topperType: 'gold_star',
    topperLabel: 'Bintang Emas Klasik',
    ornaments: [
      ...PRIORITY_PERSONAL,
      { id: 'bauble_ruby', label: 'Bola Ruby', kind: 'bauble', color: '#B91C2E', accentColor: '#E6C47A', metallic: 0.75, roughness: 0.16, icon: 'bauble' },
      { id: 'bauble_gold', label: 'Bola Emas', kind: 'bauble', color: '#E2B95B', accentColor: '#FFF0C2', metallic: 0.88, roughness: 0.14, icon: 'bauble' },
      { id: 'bell_gold', label: 'Lonceng', kind: 'bell', color: '#E5BE67', accentColor: '#B91C2E', icon: 'bell' },
      { id: 'bow_velvet', label: 'Pita Merah', kind: 'bow', color: '#C82333', accentColor: '#E6C47A', icon: 'bow' },
      { id: 'stocking_cozy', label: 'Kaus Kaki', kind: 'stocking', color: '#B91C2E', accentColor: '#F5EFE6', icon: 'stocking' },
      { id: 'candy_classic', label: 'Permen', kind: 'candy_cane', color: '#FFFFFF', accentColor: '#D62828', icon: 'candy' },
    ],
  },
  {
    id: 'winter-wonderland',
    index: 1,
    name: 'Winter Wonderland',
    subtitle: 'Pohon bersalju lembut dengan kristal biru es',
    badge: 'Tema 2',
    skyTop: '#091829',
    skyBottom: '#1A3A57',
    fogColor: '#132C44',
    treeColor: '#2B5B63',
    treeTipColor: '#DCEFF7',
    frostAmount: 0.62,
    lightColors: ['#D8F3FF', '#8CD3FF', '#FFFFFF'],
    garlandColor: '#CFE9F7',
    floorColor: '#152A3D',
    rugColor: '#254C6B',
    ambientIntensity: 0.85,
    topperType: 'ice_crystal',
    topperLabel: 'Kristal Salju Es',
    ornaments: [
      ...PRIORITY_PERSONAL,
      { id: 'bauble_ice', label: 'Bola Es', kind: 'bauble', color: '#7CC8F8', accentColor: '#E6F7FF', metallic: 0.78, roughness: 0.14, icon: 'bauble' },
      { id: 'bauble_silver', label: 'Bola Perak', kind: 'bauble', color: '#D7E2EB', accentColor: '#FFFFFF', metallic: 0.92, roughness: 0.12, icon: 'bauble' },
      { id: 'snowflake_crystal', label: 'Kristal', kind: 'snowflake', color: '#BCE8FF', accentColor: '#FFFFFF', icon: 'snowflake' },
      { id: 'lantern_frost', label: 'Lentera', kind: 'lantern', color: '#B7D3E8', accentColor: '#FFF3C4', icon: 'lantern' },
      { id: 'bow_ice', label: 'Pita Perak', kind: 'bow', color: '#9BD5F5', accentColor: '#FFFFFF', icon: 'bow' },
      { id: 'star_frost', label: 'Bintang Es', kind: 'star_mini', color: '#E0F5FF', accentColor: '#90D4FF', icon: 'star' },
    ],
  },
  {
    id: 'candy-gingerbread',
    index: 2,
    name: 'Candy & Gingerbread',
    subtitle: 'Nuansa manis pastel, kue jahe & permen tongkat',
    badge: 'Tema 3',
    skyTop: '#24131B',
    skyBottom: '#422330',
    fogColor: '#311A24',
    treeColor: '#215B4B',
    treeTipColor: '#4A8C78',
    frostAmount: 0.35,
    lightColors: ['#FFB7CE', '#FFE394', '#AEEFD8'],
    garlandColor: '#F6B8C8',
    floorColor: '#2C1822',
    rugColor: '#8B3D54',
    ambientIntensity: 0.8,
    topperType: 'pastel_bow',
    topperLabel: 'Pita Besar Pastel',
    ornaments: [
      ...PRIORITY_PERSONAL,
      { id: 'bauble_rose', label: 'Bola Pink', kind: 'bauble', color: '#F28BA8', accentColor: '#FFF0F5', metallic: 0.55, roughness: 0.22, icon: 'bauble' },
      { id: 'bauble_mint', label: 'Bola Mint', kind: 'bauble', color: '#7ED6BC', accentColor: '#E9FFF8', metallic: 0.55, roughness: 0.22, icon: 'bauble' },
      { id: 'gingerbread_man', label: 'Kue Jahe', kind: 'gingerbread', color: '#B86B35', accentColor: '#FFF6EB', icon: 'gingerbread' },
      { id: 'candy_pastel', label: 'Permen', kind: 'candy_cane', color: '#FFF4F7', accentColor: '#F06292', icon: 'candy' },
      { id: 'bow_cream', label: 'Pita Krim', kind: 'bow', color: '#F7D08A', accentColor: '#FFF5E1', icon: 'bow' },
      { id: 'stocking_sweet', label: 'Kaus Kaki', kind: 'stocking', color: '#E86F8E', accentColor: '#FFF7F0', icon: 'stocking' },
    ],
  },
  {
    id: 'midnight-starlight',
    index: 3,
    name: 'Midnight Starlight',
    subtitle: 'Malam gelap elegan dengan cahaya bintang & lentera',
    badge: 'Tema 4',
    skyTop: '#060A17',
    skyBottom: '#131D36',
    fogColor: '#0C1326',
    treeColor: '#123338',
    treeTipColor: '#1E4D54',
    frostAmount: 0.14,
    lightColors: ['#F9D976', '#FFEBB0', '#F3B64B'],
    garlandColor: '#E8C56E',
    floorColor: '#0B1020',
    rugColor: '#1D2948',
    ambientIntensity: 0.65,
    topperType: 'crescent_moon',
    topperLabel: 'Bulan Sabit Starlight',
    ornaments: [
      ...PRIORITY_PERSONAL,
      { id: 'bauble_midnight', label: 'Bola Navy', kind: 'bauble', color: '#1F3A68', accentColor: '#E6C47A', metallic: 0.85, roughness: 0.14, icon: 'bauble' },
      { id: 'bauble_champagne', label: 'Champagne', kind: 'bauble', color: '#EBD39D', accentColor: '#FFFFFF', metallic: 0.9, roughness: 0.15, icon: 'bauble' },
      { id: 'moon_gold', label: 'Bulan', kind: 'moon_mini', color: '#F2CF72', accentColor: '#FFF6D1', icon: 'moon' },
      { id: 'star_champagne', label: 'Bintang', kind: 'star_mini', color: '#F5D47A', accentColor: '#FFF8DC', icon: 'star' },
      { id: 'lantern_gold', label: 'Lentera', kind: 'lantern', color: '#D4A84B', accentColor: '#FFE89E', icon: 'lantern' },
      { id: 'bell_star', label: 'Lonceng', kind: 'bell', color: '#DFBE74', accentColor: '#1F3A68', icon: 'bell' },
    ],
  },
  {
    id: 'rustic-nordic',
    index: 4,
    name: 'Rustic Nordic',
    subtitle: 'Sentuhan kayu hangat, buah pinus & pita krem alami',
    badge: 'Tema 5',
    skyTop: '#161B16',
    skyBottom: '#283126',
    fogColor: '#1E251D',
    treeColor: '#294A35',
    treeTipColor: '#426B4D',
    frostAmount: 0.22,
    lightColors: ['#FFCF87', '#FFE5B4', '#F5B567'],
    garlandColor: '#D6B88D',
    floorColor: '#1F1B16',
    rugColor: '#5B4634',
    ambientIntensity: 0.78,
    topperType: 'nordic_star',
    topperLabel: 'Bintang Kayu Nordic',
    ornaments: [
      ...PRIORITY_PERSONAL,
      { id: 'bauble_terracotta', label: 'Terracotta', kind: 'bauble', color: '#B55B3D', accentColor: '#E8D9C0', metallic: 0.25, roughness: 0.55, icon: 'bauble' },
      { id: 'bauble_sage', label: 'Bola Sage', kind: 'bauble', color: '#7A967D', accentColor: '#E8D9C0', metallic: 0.3, roughness: 0.5, icon: 'bauble' },
      { id: 'pinecone_wood', label: 'Buah Pinus', kind: 'pinecone', color: '#7D4F2D', accentColor: '#DFC7A7', icon: 'pinecone' },
      { id: 'star_wood', label: 'Bintang', kind: 'star_mini', color: '#C99B6B', accentColor: '#F3DFC1', icon: 'star' },
      { id: 'bow_linen', label: 'Pita Linen', kind: 'bow', color: '#E8D9C0', accentColor: '#B38B59', icon: 'bow' },
      { id: 'lantern_amber', label: 'Lentera', kind: 'lantern', color: '#8A5A36', accentColor: '#FFD98E', icon: 'lantern' },
    ],
  },
];

export const GIFT_PRESETS = [
  { id: 'gift_crimson', label: 'Merah Emas', boxColor: '#A91D2D', ribbonColor: '#E6C47A' },
  { id: 'gift_emerald', label: 'Hijau Pinus', boxColor: '#1C5B44', ribbonColor: '#F1D48C' },
  { id: 'gift_cream', label: 'Krim Elegan', boxColor: '#EFE4D0', ribbonColor: '#B91C2E' },
  { id: 'gift_navy', label: 'Biru Malam', boxColor: '#1E3A63', ribbonColor: '#E6C47A' },
  { id: 'gift_rose', label: 'Pastel Rose', boxColor: '#D87592', ribbonColor: '#FFF3E0' },
];

export const QUICK_REACTIONS = ['❤️', '✨', '❄️', '🎄', '👏'];

export function getThemeByIndex(index: number): ThemeConfig {
  const safe = Math.max(0, Math.min(THEMES.length - 1, index));
  return THEMES[safe];
}

export function createDefaultThemeProgress(themeId: string): ThemeProgress {
  return {
    themeId,
    status: 'active',
    lightsMode: 'twinkle',
    snowEnabled: true,
    topperEnabled: false,
    panoramaId: DEFAULT_THEME_PANORAMA[themeId] || 'cozy-christmas',
    ornaments: {},
    gifts: {},
    submitVotes: {},
  };
}

export function computeQuests(progress: ThemeProgress): {
  quests: QuestStatus[];
  spiritPercent: number;
  topperUnlocked: boolean;
} {
  const ornamentsList = Object.values(progress.ornaments || {});
  const giftsList = Object.values(progress.gifts || {});
  const personalCount = ornamentsList.filter(
    (o) =>
      Boolean(o.wish?.trim()) ||
      Boolean(o.photoData) ||
      o.kind === 'wish_tag' ||
      o.kind === 'photo_frame'
  ).length;

  const q1Count = Math.min(6, ornamentsList.length);
  const q2Count = Math.min(1, personalCount);
  const q3Count = Math.min(1, giftsList.length);

  const quests: QuestStatus[] = [
    {
      id: 'ornaments',
      label: 'Pasang 6 ornamen di pohon',
      current: q1Count,
      target: 6,
      done: q1Count >= 6,
    },
    {
      id: 'personal',
      label: 'Gantung 1 foto atau surat Natal',
      current: q2Count,
      target: 1,
      done: q2Count >= 1,
    },
    {
      id: 'gift',
      label: 'Taruh 1 kado di bawah pohon',
      current: q3Count,
      target: 1,
      done: q3Count >= 1,
    },
  ];

  const completedRatio = (q1Count / 6) * 0.5 + (q2Count / 1) * 0.25 + (q3Count / 1) * 0.25;
  const spiritPercent = Math.round(completedRatio * 100);
  const topperUnlocked = quests.every((q) => q.done);

  return { quests, spiritPercent, topperUnlocked };
}
