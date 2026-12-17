export type LightsMode = 'steady' | 'twinkle' | 'wave' | 'off';

export type TopperType =
  | 'gold_star'
  | 'ice_crystal'
  | 'pastel_bow'
  | 'crescent_moon'
  | 'nordic_star';

export type OrnamentKind =
  | 'bauble'
  | 'bell'
  | 'bow'
  | 'candy_cane'
  | 'gingerbread'
  | 'snowflake'
  | 'star_mini'
  | 'lantern'
  | 'pinecone'
  | 'stocking'
  | 'moon_mini'
  | 'wish_tag'
  | 'photo_frame';

export interface OrnamentCatalogItem {
  id: string;
  label: string;
  kind: OrnamentKind;
  color: string;
  accentColor?: string;
  metallic?: number;
  roughness?: number;
  icon: string;
  description?: string;
}

export interface ThemeConfig {
  id: string;
  index: number;
  name: string;
  subtitle: string;
  badge: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  treeColor: string;
  treeTipColor: string;
  frostAmount: number; // 0 to 1
  lightColors: string[];
  garlandColor: string;
  floorColor: string;
  rugColor: string;
  ambientIntensity: number;
  topperType: TopperType;
  topperLabel: string;
  ornaments: OrnamentCatalogItem[];
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL?: string;
  color: string;
}

export interface GroupMember extends UserProfile {
  joinedAt: number;
}

export interface PlacedOrnament {
  id: string;
  catalogId: string;
  kind: OrnamentKind;
  color: string;
  accentColor?: string;
  pos: [number, number, number];
  normal: [number, number, number];
  scale: number;
  placedBy: string;
  placedByName: string;
  placedAt: number;
  wish?: string;
  photoPath?: string;
  photoData?: string; // local or downloaded photo
}

export interface PlacedGift {
  id: string;
  boxColor: string;
  ribbonColor: string;
  angle: number; // radians around base
  radius: number;
  scale: number;
  fromName: string;
  toName: string;
  message: string;
  placedBy: string;
  placedAt: number;
}

export type PanoramaId = 'cozy-christmas' | 'warm-cabin' | 'snowy-winter' | 'starry-night';
export type LightPalette = 'theme' | 'multicolor' | 'warm' | 'ice';

export interface ThemeProgress {
  themeId: string;
  status: 'active' | 'completed';
  lightsMode: LightsMode;
  lightPalette?: LightPalette;
  snowEnabled: boolean;
  topperEnabled: boolean;
  panoramaId?: PanoramaId;
  ornaments: Record<string, PlacedOrnament>;
  gifts: Record<string, PlacedGift>;
  submitVotes: Record<string, boolean>;
  submittedAt?: number;
}

export interface GroupMeta {
  code: string;
  groupName: string;
  createdAt: number;
  createdBy: string;
  currentThemeIndex: number;
  maxMembers: number;
}

export interface GroupData {
  meta: GroupMeta;
  members: Record<string, GroupMember>;
  themes: Record<string, ThemeProgress>;
}

export interface PresenceEntry {
  uid: string;
  name: string;
  color: string;
  photoURL?: string;
  online: boolean;
  selectedOrnamentId?: string | null;
  lastActive: number;
}

export interface FloatingReaction {
  id: string;
  emoji: string;
  senderName: string;
  createdAt: number;
}

export interface QuestStatus {
  id: string;
  label: string;
  current: number;
  target: number;
  done: boolean;
}
