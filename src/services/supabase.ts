import { createClient } from '@supabase/supabase-js';
import type { GroupData, PlacedOrnament, UserProfile } from '../types';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const cloud = url && key && import.meta.env.VITE_SUPABASE_ENABLED === 'true' ? createClient(url, key) : null;
export const isCloudConfigured = Boolean(cloud);

export async function edit(room: string, action: string, payload: object) {
  if (!cloud) throw new Error('Supabase belum dikonfigurasi.');
  const { data, error } = await cloud.rpc('everglow_edit', { room, action, payload });
  if (error) throw new Error(error.message);
  return data as boolean;
}

export function cloudProfile(user: { id: string; email?: string; user_metadata: Record<string, unknown> }): UserProfile {
  const name = String(user.user_metadata.full_name || user.user_metadata.name || user.email?.split('@')[0] || 'Pemain');
  const colors = ['#E6C47A', '#E86F7A', '#6EC4E8', '#7AD4A6'];
  const hash = [...user.id].reduce ( (n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
  return { uid: user.id, name, email: user.email || '', color: colors[hash % colors.length], photoURL: typeof user.user_metadata.avatar_url === 'string' ? user.user_metadata.avatar_url : undefined };
}

export async function uploadPhoto(room: string, theme: string, id: string, dataUrl: string): Promise<string> {
  if (!cloud) throw new Error('Supabase belum dikonfigurasi.');
  const blob = await (await fetch(dataUrl)).blob();
  const path = `${room}/${theme}/${id}.jpg`;
  const { error } = await cloud.storage.from('everglow-photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
  if (error) throw new Error(error.message);
  return path;
}
export async function deletePhoto(path: string) {
  if (!cloud) return;
  const { error } = await cloud.storage.from('everglow-photos').remove([path]);
  if (error) throw new Error(error.message);
}

export function watchGroups(room: string | null, callback: (groups: GroupData[]) => void): () => void {
  if (!cloud) return () => {};
  const client = cloud;
  let stopped = false, running = false, pending = false;
  const urls = new Map<string, string>();
  async function refresh() {
    if (running) { pending = true; return; }
    running = true;
    try {
      let query = client.from('everglow_groups').select('code,meta,members,themes,revision');
      if (room) query = query.eq('code', room);
      const { data, error } = await query;
      if (error) throw error;
      const groups = (data || []) as GroupData[];
      if (room) {
        const ornaments = groups.flatMap(g => Object.values(g.themes).flatMap(t => Object.values(t.ornaments || {}))) as PlacedOrnament[];
        const paths = new Set(ornaments.map(o => o.photoPath).filter((x): x is string => !!x));
        for (const [path, url] of urls) if (!paths.has(path)) { URL.revokeObjectURL(url); urls.delete(path); }
        await Promise.all(ornaments.map(async o => {
          if (!o.photoPath) return;
          let image = urls.get(o.photoPath);
          if (!image) {
            const { data, error } = await client.storage.from('everglow-photos').download(o.photoPath);
            if (!error && data && !stopped) { image = URL.createObjectURL(data); urls.set(o.photoPath, image); }
          }
          if (image) o.photoData = image;
        }));
      }
      if (!stopped) callback(groups);
    } catch (e) {
      console.error('Gagal menyinkronkan grup:', e);
      if (!stopped) window.dispatchEvent(new CustomEvent('everglow-sync-error', { detail: 'Sinkronisasi gagal. Periksa koneksi lalu coba lagi.' }));
    }
    finally { running = false; if (pending && !stopped) { pending = false; void refresh(); } }
  }
  const channel = client.channel(`groups:${room || 'list'}:${crypto.randomUUID()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'everglow_groups', ...(room ? { filter: `code=eq.${room}` } : {}) }, () => { void refresh(); })
    .subscribe(status => { if (status === 'SUBSCRIBED') void refresh(); });
  void refresh();
  const timer = window.setInterval(() => void refresh(), 15000);
  return () => { stopped = true; clearInterval(timer); void client.removeChannel(channel); urls.forEach(URL.revokeObjectURL); };
}
