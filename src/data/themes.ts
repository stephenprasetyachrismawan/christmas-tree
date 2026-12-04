import type { OrnamentCatalogItem, QuestStatus, ThemeConfig, ThemeProgress } from '../types';

const UNIVERSAL_PERSONAL: OrnamentCatalogItem[] = [
  {
    id: 'wish_tag',
    label: 'Kartu Harapan',
    kind: 'wish_tag',
    color: '#F5EAD6',
    accentColor: '#DFBE74',
    icon: '💌',
    description: 'Tulis pesan & harapan Natal',
  },
  {
    id: 'photo_frame',
    label: 'Bingkai Foto',
    kind: 'photo_frame',
    color: '#F8F4EC',
    accentColor: '#DFBE74',
    icon: '🖼️',
    description: 'Pasang foto dari galeri HP',
  },
];

export const THEMES: ThemeConfig[] = [
  {
    id: 'classic-cozy',
    index: 0,
    name: 'Classic Cozy',
    subtitle: 'Hijau cemara hangat, kilau emas & merah klasik',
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
    ambientIntensity: 0.7,
    topperType: 'gold_star',
    topperLabel: 'Bintang Emas Klasik',
    ornaments: [
      { id: 'bauble_ruby', label: 'Bola Ruby', kind: 'bauble', color: '#B91C2E', accentColor: '#E6C47A', metallic: 0.72, roughness: 0.18, icon: '🔴' },
      { id: 'bauble_gold', label: 'Bola Emas', kind: 'bauble', color: '#E2B95B', accentColor: '#FFF0C2', metallic: 0.88, roughness: 0.16, icon: '🟡' },
      { id: 'bell_gold', label: 'Lonceng Emas', kind: 'bell', color: '#E5BE67', accentColor: '#B91C2E', icon: '🔔' },
      { id: 'bow_velvet', label: 'Pita Merah', kind: 'bow', color: '#C82333', accentColor: '#E6C47A', icon: '🎀' },
      { id: 'stocking_cozy', label: 'Kaus Kaki', kind: 'stocking', color: '#B91C2E', accentColor: '#F5EFE6', icon: '🧦' },
      { id: 'candy_classic', label: 'Permen Tongkat', kind: 'candy_cane', color: '#FFFFFF', accentColor: '#D62828', icon: '🍬' },
      ...UNIVERSAL_PERSONAL,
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
      { id: 'bauble_ice', label: 'Bola Biru Es', kind: 'bauble', color: '#7CC8F8', accentColor: '#E6F7FF', metallic: 0.78, roughness: 0.14, icon: '🔵' },
      { id: 'bauble_silver', label: 'Bola Perak', kind: 'bauble', color: '#D7E2EB', accentColor: '#FFFFFF', metallic: 0.92, roughness: 0.12, icon: '⚪' },
      { id: 'snowflake_crystal', label: 'Kristal Salju', kind: 'snowflake', color: '#BCE8FF', accentColor: '#FFFFFF', icon: '❄️' },
      { id: 'lantern_frost', label: 'Lentera Salju', kind: 'lantern', color: '#B7D3E8', accentColor: '#FFF3C4', icon: '🏮' },
      { id: 'bow_ice', label: 'Pita Perak', kind: 'bow', color: '#9BD5F5', accentColor: '#FFFFFF', icon: '🎀' },
      { id: 'star_frost', label: 'Bintang Es', kind: 'star_mini', color: '#E0F5FF', accentColor: '#90D4FF', icon: '✨' },
      ...UNIVERSAL_PERSONAL,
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
      { id: 'gingerbread_man', label: 'Kue Jahe', kind: 'gingerbread', color: '#B86B35', accentColor: '#FFF6EB', icon: '🍪' },
      { id: 'candy_pastel', label: 'Permen Tongkat', kind: 'candy_cane', color: '#FFF4F7', accentColor: '#F06292', icon: '🍬' },
      { id: 'bauble_rose', label: 'Bola Pink', kind: 'bauble', color: '#F28BA8', accentColor: '#FFF0F5', metallic: 0.55, roughness: 0.22, icon: '🩷' },
      { id: 'bauble_mint', label: 'Bola Mint', kind: 'bauble', color: '#7ED6BC', accentColor: '#E9FFF8', metallic: 0.55, roughness: 0.22, icon: '🟢' },
      { id: 'bow_cream', label: 'Pita Krim', kind: 'bow', color: '#F7D08A', accentColor: '#FFF5E1', icon: '🎀' },
      { id: 'stocking_sweet', label: 'Kaus Kaki Manis', kind: 'stocking', color: '#E86F8E', accentColor: '#FFF7F0', icon: '🧦' },
      ...UNIVERSAL_PERSONAL,
    ],
  },
  {
    id: 'midnight-starlight',
    index: 3,
    name: 'Midnight Starlight',
    subtitle: 'Malam gelap elegan dengan cahaya bintang & lentera emas',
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
    ambientIntensity: 0.62,
    topperType: 'crescent_moon',
    topperLabel: 'Bulan Sabit Starlight',
    ornaments: [
      { id: 'moon_gold', label: 'Bulan Sabit', kind: 'moon_mini', color: '#F2CF72', accentColor: '#FFF6D1', icon: '🌙' },
      { id: 'star_champagne', label: 'Bintang Emas', kind: 'star_mini', color: '#F5D47A', accentColor: '#FFF8DC', icon: '⭐' },
      { id: 'lantern_gold', label: 'Lentera Emas', kind: 'lantern', color: '#D4A84B', accentColor: '#FFE89E', icon: '🏮' },
      { id: 'bauble_midnight', label: 'Bola Navy', kind: 'bauble', color: '#1F3A68', accentColor: '#E6C47A', metallic: 0.85, roughness: 0.14, icon: '🌑' },
      { id: 'bauble_champagne', label: 'Bola Champagne', kind: 'bauble', color: '#EBD39D', accentColor: '#FFFFFF', metallic: 0.9, roughness: 0.15, icon: '✨' },
      { id: 'bell_star', label: 'Lonceng Malam', kind: 'bell', color: '#DFBE74', accentColor: '#1F3A68', icon: '🔔' },
      ...UNIVERSAL_PERSONAL,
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
    ambientIntensity: 0.76,
    topperType: 'nordic_star',
    topperLabel: 'Bintang Kayu Nordic',
    ornaments: [
      { id: 'pinecone_wood', label: 'Buah Pinus', kind: 'pinecone', color: '#7D4F2D', accentColor: '#DFC7A7', icon: '🌲' },
      { id: 'star_wood', label: 'Bintang Kayu', kind: 'star_mini', color: '#C99B6B', accentColor: '#F3DFC1', icon: '🪵' },
      { id: 'bow_linen', label: 'Pita Linen', kind: 'bow', color: '#E8D9C0', accentColor: '#B38B59', icon: '🎀' },
      { id: 'bauble_terracotta', label: 'Bola Terracotta', kind: 'bauble', color: '#B55B3D', accentColor: '#E8D9C0', metallic: 0.25, roughness: 0.55, icon: '🟠' },
      { id: 'bauble_sage', label: 'Bola Sage', kind: 'bauble', color: '#7A967D', accentColor: '#E8D9C0', metallic: 0.3, roughness: 0.5, icon: '🟢' },
      { id: 'lantern_amber', label: 'Lentera Amber', kind: 'lantern', color: '#8A5A36', accentColor: '#FFD98E', icon: '🕯️' },
      ...UNIVERSAL_PERSONAL,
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
    (o) => Boolean(o.wish?.trim()) || Boolean(o.photoData) || o.kind === 'wish_tag' || o.kind === 'photo_frame'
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
      label: 'Selipkan 1 ucapan atau foto kenangan',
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

  const completedRatio =
    (q1Count / 6) * 0.5 + (q2Count / 1) * 0.25 + (q3Count / 1) * 0.25;
  const spiritPercent = Math.round(completedRatio * 100);
  const topperUnlocked = quests.every((q) => q.done);

  return { quests, spiritPercent, topperUnlocked };
}
