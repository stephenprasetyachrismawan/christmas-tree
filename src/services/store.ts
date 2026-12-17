import { cloud, cloudProfile, deletePhoto, edit, isCloudConfigured, uploadPhoto, watchGroups } from './supabase';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  get,
  onDisconnect,
  onValue,
  ref,
  remove,
  set,
  update,
} from 'firebase/database';
import { auth, db, googleProvider, isFirebaseConfigured } from './firebase';
import { createDefaultThemeProgress, THEMES } from '../data/themes';
import type {
  FloatingReaction,
  GroupData,
  GroupMember,
  LightsMode,
  PlacedGift,
  PlacedOrnament,
  PresenceEntry,
  UserProfile,
} from '../types';

const PLAYER_COLORS = ['#E6C47A', '#E86F7A', '#6EC4E8', '#7AD4A6'];
const LOCAL_USER_KEY = 'everglow_demo_user_v1';
const LOCAL_GROUPS_KEY = 'everglow_demo_groups_v1';
const LOCAL_USER_GROUPS_KEY = 'everglow_demo_user_groups_v1';

const usingCloud = () => isCloudConfigured && !localStorage.getItem(LOCAL_USER_KEY);

// Simple pub-sub for Local Demo Mode reactivity
const localListeners = new Set<() => void>();
function notifyLocal() {
  localListeners.forEach((fn) => fn());
}

function pickColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
  }
  return PLAYER_COLORS[Math.abs(hash) % PLAYER_COLORS.length];
}

function generateGroupCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  for (const byte of bytes) suffix += chars[byte & 31];
  return `GLOW-${suffix}`;
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function readLocalGroups(): Record<string, GroupData> {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_GROUPS_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeLocalGroups(groups: Record<string, GroupData>) {
  localStorage.setItem(LOCAL_GROUPS_KEY, JSON.stringify(groups));
  notifyLocal();
}

function readLocalUserGroups(): Record<string, Record<string, boolean>> {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_USER_GROUPS_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeLocalUserGroups(map: Record<string, Record<string, boolean>>) {
  localStorage.setItem(LOCAL_USER_GROUPS_KEY, JSON.stringify(map));
  notifyLocal();
}

function firebaseUserToProfile(u: User): UserProfile {
  return {
    uid: u.uid,
    name: u.displayName || u.email?.split('@')[0] || 'Pemain',
    email: u.email || '',
    photoURL: u.photoURL || undefined,
    color: pickColor(u.uid),
  };
}

// ---------------- AUTH ----------------

export function subscribeAuth(cb: (user: UserProfile | null) => void): () => void {
  if (cloud && !localStorage.getItem(LOCAL_USER_KEY)) {
    const { data: { subscription } } = cloud.auth.onAuthStateChange((_event, session) => cb(session?.user ? cloudProfile(session.user) : null));
    return () => subscription.unsubscribe();
  }
  if (isFirebaseConfigured && auth && !localStorage.getItem(LOCAL_USER_KEY)) {
    return onAuthStateChanged(auth, (u) => {
      cb(u ? firebaseUserToProfile(u) : null);
    });
  }

  const emit = () => {
    try {
      const raw = localStorage.getItem(LOCAL_USER_KEY);
      cb(raw ? (JSON.parse(raw) as UserProfile) : null);
    } catch {
      cb(null);
    }
  };
  emit();
  localListeners.add(emit);
  return () => localListeners.delete(emit);
}

export async function signInWithGoogle(): Promise<UserProfile | null> {
  if (cloud) {
    const { error } = await cloud.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.href } });
    if (error) throw new Error(error.message);
    return null;
  }
  if (isFirebaseConfigured && auth && googleProvider) {
    try {
      const res = await signInWithPopup(auth, googleProvider);
      return firebaseUserToProfile(res.user);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        await signInWithRedirect(auth, googleProvider);
        return null;
      }
      throw err;
    }
  }
  return signInDemo('Anda');
}

export function signInDemo(displayName: string): UserProfile {
  const cleanName = displayName.trim() || 'Anda';
  const uid = `demo_${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '_') || 'user'}`;
  const profile: UserProfile = {
    uid,
    name: cleanName,
    email: `${uid}@gmail.com`,
    color: pickColor(uid),
  };
  localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(profile));
  notifyLocal();
  return profile;
}

export async function signOutUser(): Promise<void> {
  if (localStorage.getItem(LOCAL_USER_KEY)) { localStorage.removeItem(LOCAL_USER_KEY); window.location.reload(); return; }
  if (cloud) { const { error } = await cloud.auth.signOut(); if (error) throw error; return; }
  if (isFirebaseConfigured && auth) {
    await firebaseSignOut(auth);
    return;
  }
  localStorage.removeItem(LOCAL_USER_KEY);
  notifyLocal();
}

// ---------------- GROUPS ----------------

export async function createGroup(user: UserProfile, groupName: string): Promise<string> {
  const code = generateGroupCode();
  const firstTheme = THEMES[0];
  const member: GroupMember = { ...user, joinedAt: Date.now() };
  const initialGroup: GroupData = {
    meta: {
      code,
      groupName: groupName.trim() || 'Grup Everglow',
      createdAt: Date.now(),
      createdBy: user.uid,
      currentThemeIndex: 0,
      maxMembers: 4,
    },
    members: {
      [user.uid]: member,
    },
    themes: {
      [firstTheme.id]: createDefaultThemeProgress(firstTheme.id),
    },
  };

  if (usingCloud()) {
    await edit(code, 'create', { profile: member, meta: initialGroup.meta, themes: initialGroup.themes });
    return code;
  }
  if (isFirebaseConfigured && db) {
    await set(ref(db, `groups/${code}`), initialGroup);
    await set(ref(db, `userGroups/${user.uid}/${code}`), true);
    return code;
  }

  const groups = readLocalGroups();
  groups[code] = initialGroup;
  writeLocalGroups(groups);

  const ug = readLocalUserGroups();
  ug[user.uid] = { ...(ug[user.uid] || {}), [code]: true };
  writeLocalUserGroups(ug);
  return code;
}

export async function joinGroupByCode(user: UserProfile, rawCode: string): Promise<string> {
  const input = rawCode.trim();
  let code = input.toUpperCase();
  try {
    const url = new URL(input);
    code = (url.searchParams.get('join') || '').trim().toUpperCase();
  } catch {
    // A plain group code is also accepted.
  }
  if (!code) throw new Error('Masukkan kode grup terlebih dahulu.');
  if (!/^GLOW-[A-Z0-9]+$/.test(code)) throw new Error('Masukkan kode grup atau tautan undangan yang valid.');

  if (usingCloud()) { await edit(code, 'join', { profile: { ...user, joinedAt: Date.now() } }); return code; }
  if (isFirebaseConfigured && db) {
    const snap = await get(ref(db, `groups/${code}`));
    if (!snap.exists()) {
      throw new Error(`Grup dengan kode "${code}" tidak ditemukan.`);
    }
    const data = snap.val() as GroupData;
    const members = data.members || {};
    if (!members[user.uid]) {
      const count = Object.keys(members).length;
      const max = data.meta?.maxMembers || 4;
      if (count >= max) {
        throw new Error(`Grup ini sudah penuh (maksimal ${max} orang).`);
      }
      await set(ref(db, `groups/${code}/members/${user.uid}`), {
        ...user,
        joinedAt: Date.now(),
      });
    }
    await set(ref(db, `userGroups/${user.uid}/${code}`), true);
    return code;
  }

  const groups = readLocalGroups();
  const group = groups[code];
  if (!group) {
    throw new Error(`Grup dengan kode "${code}" tidak ditemukan.`);
  }
  if (!group.members[user.uid]) {
    const count = Object.keys(group.members).length;
    if (count >= (group.meta.maxMembers || 4)) {
      throw new Error('Grup ini sudah penuh (maksimal 4 orang).');
    }
    group.members[user.uid] = { ...user, joinedAt: Date.now() };
    writeLocalGroups(groups);
  }
  const ug = readLocalUserGroups();
  ug[user.uid] = { ...(ug[user.uid] || {}), [code]: true };
  writeLocalUserGroups(ug);
  return code;
}

export function subscribeUserGroups(
  uid: string,
  cb: (groups: GroupData[]) => void
): () => void {
  if (usingCloud()) return watchGroups(null, cb);
  if (isFirebaseConfigured && db) {
    const database = db;
    let groupUnsubs: (() => void)[] = [];
    const groupMap: Record<string, GroupData> = {};

    const emit = () => {
      const list = Object.values(groupMap).sort(
        (a, b) => (b.meta?.createdAt || 0) - (a.meta?.createdAt || 0)
      );
      cb(list);
    };

    const unsubRoot = onValue(ref(database, `userGroups/${uid}`), (snap) => {
      groupUnsubs.forEach((u) => u());
      groupUnsubs = [];
      Object.keys(groupMap).forEach((k) => delete groupMap[k]);

      const codesObj = (snap.val() || {}) as Record<string, boolean>;
      const codes = Object.keys(codesObj).filter((k) => codesObj[k]);
      if (codes.length === 0) {
        cb([]);
        return;
      }

      codes.forEach((code) => {
        const unsubG = onValue(ref(database, `groups/${code}`), (gSnap) => {
          if (gSnap.exists()) {
            groupMap[code] = gSnap.val() as GroupData;
          } else {
            delete groupMap[code];
          }
          emit();
        });
        groupUnsubs.push(unsubG);
      });
    });

    return () => {
      unsubRoot();
      groupUnsubs.forEach((u) => u());
    };
  }

  const emit = () => {
    const ug = readLocalUserGroups()[uid] || {};
    const all = readLocalGroups();
    const list = Object.keys(ug)
      .filter((code) => ug[code] && all[code])
      .map((code) => all[code])
      .sort((a, b) => b.meta.createdAt - a.meta.createdAt);
    cb(list);
  };
  emit();
  localListeners.add(emit);
  return () => localListeners.delete(emit);
}

export function subscribeGroup(
  code: string,
  cb: (group: GroupData | null) => void
): () => void {
  if (usingCloud()) return watchGroups(code, groups => cb(groups[0] || null));
  if (isFirebaseConfigured && db) {
    return onValue(ref(db, `groups/${code}`), (snap) => {
      cb(snap.exists() ? (snap.val() as GroupData) : null);
    });
  }

  const emit = () => {
    const all = readLocalGroups();
    cb(all[code] ? structuredClone(all[code]) : null);
  };
  emit();
  localListeners.add(emit);
  return () => localListeners.delete(emit);
}

// ---------------- ORNAMENTS & GIFTS ----------------

export async function addOrnament(
  groupCode: string,
  themeId: string,
  ornament: Omit<PlacedOrnament, 'id' | 'placedAt'>
): Promise<string> {
  const id = generateId('orn');
  const full: PlacedOrnament = { ...ornament, id, placedAt: Date.now() };

  if (usingCloud()) {
    if (full.photoData) { full.photoPath = await uploadPhoto(groupCode, themeId, id, full.photoData); delete full.photoData; }
    try { await edit(groupCode, 'ornament', { themeId, id, value: full }); } catch (error) { if (full.photoPath) await deletePhoto(full.photoPath).catch(() => {}); throw error; }
    return id;
  }
  if (isFirebaseConfigured && db) {
    await set(ref(db, `groups/${groupCode}/themes/${themeId}/ornaments/${id}`), full);
    return id;
  }

  const groups = readLocalGroups();
  const theme = groups[groupCode]?.themes?.[themeId];
  if (theme) {
    theme.ornaments = theme.ornaments || {};
    theme.ornaments[id] = full;
    writeLocalGroups(groups);
  }
  return id;
}

export async function updateOrnament(
  groupCode: string,
  themeId: string,
  ornamentId: string,
  patch: Partial<PlacedOrnament>
): Promise<void> {
  if (usingCloud()) { await edit(groupCode, 'move', { themeId, id: ornamentId, value: patch }); return; }
  if (isFirebaseConfigured && db) {
    await update(
      ref(db, `groups/${groupCode}/themes/${themeId}/ornaments/${ornamentId}`),
      patch
    );
    return;
  }

  const groups = readLocalGroups();
  const target = groups[groupCode]?.themes?.[themeId]?.ornaments?.[ornamentId];
  if (target) {
    Object.assign(target, patch);
    writeLocalGroups(groups);
  }
}

export async function removeOrnament(
  groupCode: string,
  themeId: string,
  ornamentId: string
): Promise<void> {
  if (usingCloud()) { await edit(groupCode, 'remove', { themeId, id: ornamentId }); await deletePhoto(`${groupCode}/${themeId}/${ornamentId}.jpg`); return; }
  if (isFirebaseConfigured && db) {
    await remove(ref(db, `groups/${groupCode}/themes/${themeId}/ornaments/${ornamentId}`));
    return;
  }

  const groups = readLocalGroups();
  const orns = groups[groupCode]?.themes?.[themeId]?.ornaments;
  if (orns && orns[ornamentId]) {
    delete orns[ornamentId];
    writeLocalGroups(groups);
  }
}

export async function addGift(
  groupCode: string,
  themeId: string,
  gift: Omit<PlacedGift, 'id' | 'placedAt'>
): Promise<string> {
  const id = generateId('gift');
  const full: PlacedGift = { ...gift, id, placedAt: Date.now() };

  if (usingCloud()) { await edit(groupCode, 'gift', { themeId, id, value: full }); return id; }
  if (isFirebaseConfigured && db) {
    await set(ref(db, `groups/${groupCode}/themes/${themeId}/gifts/${id}`), full);
    return id;
  }

  const groups = readLocalGroups();
  const theme = groups[groupCode]?.themes?.[themeId];
  if (theme) {
    theme.gifts = theme.gifts || {};
    theme.gifts[id] = full;
    writeLocalGroups(groups);
  }
  return id;
}

export async function removeGift(
  groupCode: string,
  themeId: string,
  giftId: string
): Promise<void> {
  if (usingCloud()) { await edit(groupCode, 'ungift', { themeId, id: giftId }); return; }
  if (isFirebaseConfigured && db) {
    await remove(ref(db, `groups/${groupCode}/themes/${themeId}/gifts/${giftId}`));
    return;
  }

  const groups = readLocalGroups();
  const gifts = groups[groupCode]?.themes?.[themeId]?.gifts;
  if (gifts && gifts[giftId]) {
    delete gifts[giftId];
    writeLocalGroups(groups);
  }
}

export async function updateThemeAtmosphere(
  groupCode: string,
  themeId: string,
  patch: Partial<{
    lightsMode: LightsMode;
    lightPalette: import('../types').LightPalette;
    snowEnabled: boolean;
    topperEnabled: boolean;
    panoramaId: import('../types').PanoramaId;
  }>
): Promise<void> {
  if (usingCloud()) { await edit(groupCode, 'settings', { themeId, value: patch }); return; }
  if (isFirebaseConfigured && db) {
    await update(ref(db, `groups/${groupCode}/themes/${themeId}`), patch);
    return;
  }

  const groups = readLocalGroups();
  const theme = groups[groupCode]?.themes?.[themeId];
  if (theme) {
    Object.assign(theme, patch);
    writeLocalGroups(groups);
  }
}

// ---------------- SUBMIT & THEME PROGRESSION ----------------

export async function toggleSubmitVote(
  groupCode: string,
  themeId: string,
  uid: string,
  ready: boolean
): Promise<boolean | void> {
  if (usingCloud()) return await edit(groupCode, 'vote', { themeId, value: ready });
  if (isFirebaseConfigured && db) {
    await set(ref(db, `groups/${groupCode}/themes/${themeId}/submitVotes/${uid}`), ready);
    return;
  }

  const groups = readLocalGroups();
  const theme = groups[groupCode]?.themes?.[themeId];
  if (theme) {
    theme.submitVotes = theme.submitVotes || {};
    theme.submitVotes[uid] = ready;
    writeLocalGroups(groups);
  }
}

export async function finalizeThemeAndAdvance(
  groupCode: string,
  currentThemeIndex: number
): Promise<boolean> {
  const currentTheme = THEMES[currentThemeIndex];
  const nextIndex = currentThemeIndex + 1;
  const hasNext = nextIndex < THEMES.length;
  const nextTheme = hasNext ? THEMES[nextIndex] : null;

  if (usingCloud()) { await edit(groupCode, 'finish', { themeId: currentTheme.id, value: nextTheme ? createDefaultThemeProgress(nextTheme.id) : null }); return hasNext; }
  if (isFirebaseConfigured && db) {
    await update(ref(db, `groups/${groupCode}/themes/${currentTheme.id}`), {
      status: 'completed',
      submittedAt: Date.now(),
      topperEnabled: true,
    });
    if (nextTheme) {
      await set(
        ref(db, `groups/${groupCode}/themes/${nextTheme.id}`),
        createDefaultThemeProgress(nextTheme.id)
      );
      await update(ref(db, `groups/${groupCode}/meta`), {
        currentThemeIndex: nextIndex,
      });
    }
    return hasNext;
  }

  const groups = readLocalGroups();
  const group = groups[groupCode];
  if (!group) return false;
  const theme = group.themes[currentTheme.id];
  if (theme) {
    theme.status = 'completed';
    theme.submittedAt = Date.now();
    theme.topperEnabled = true;
  }
  if (nextTheme) {
    group.themes[nextTheme.id] = createDefaultThemeProgress(nextTheme.id);
    group.meta.currentThemeIndex = nextIndex;
  }
  writeLocalGroups(groups);
  return hasNext;
}

// ---------------- PRESENCE & REACTIONS ----------------

export function subscribePresence(
  groupCode: string,
  user: UserProfile,
  cb: (entries: PresenceEntry[]) => void
): {
  setSelectedOrnament: (id: string | null) => void;
  cleanup: () => void;
} {
  if (!usingCloud() && isFirebaseConfigured && db) {
    const myRef = ref(db, `presence/${groupCode}/${user.uid}`);
    const entry: PresenceEntry = {
      uid: user.uid,
      name: user.name,
      color: user.color,
      photoURL: user.photoURL,
      online: true,
      selectedOrnamentId: null,
      lastActive: Date.now(),
    };
    set(myRef, entry).catch(() => {});
    onDisconnect(myRef).remove().catch(() => {});

    const unsub = onValue(ref(db, `presence/${groupCode}`), (snap) => {
      const val = (snap.val() || {}) as Record<string, PresenceEntry>;
      cb(Object.values(val).filter((e) => e.online));
    });

    return {
      setSelectedOrnament: (id) => {
        update(myRef, { selectedOrnamentId: id, lastActive: Date.now() }).catch(() => {});
      },
      cleanup: () => {
        unsub();
        remove(myRef).catch(() => {});
      },
    };
  }

  // Local Demo presence
  cb([
    {
      uid: user.uid,
      name: user.name,
      color: user.color,
      photoURL: user.photoURL,
      online: true,
      selectedOrnamentId: null,
      lastActive: Date.now(),
    },
  ]);
  return {
    setSelectedOrnament: () => {},
    cleanup: () => {},
  };
}

const localReactionBus = new Set<(r: FloatingReaction) => void>();

export async function sendReaction(
  groupCode: string,
  emoji: string,
  senderName: string
): Promise<void> {
  const reaction: FloatingReaction = {
    id: generateId('rx'),
    emoji,
    senderName,
    createdAt: Date.now(),
  };

  if (!usingCloud() && isFirebaseConfigured && db) {
    await set(ref(db, `groups/${groupCode}/reactions/latest`), reaction);
    return;
  }
  localReactionBus.forEach((fn) => fn(reaction));
}

export function subscribeReactions(
  groupCode: string,
  cb: (r: FloatingReaction) => void
): () => void {
  if (!usingCloud() && isFirebaseConfigured && db) {
    let lastSeenId = '';
    return onValue(ref(db, `groups/${groupCode}/reactions/latest`), (snap) => {
      if (!snap.exists()) return;
      const rx = snap.val() as FloatingReaction;
      if (rx.id && rx.id !== lastSeenId && Date.now() - rx.createdAt < 10000) {
        lastSeenId = rx.id;
        cb(rx);
      }
    });
  }

  localReactionBus.add(cb);
  return () => localReactionBus.delete(cb);
}
