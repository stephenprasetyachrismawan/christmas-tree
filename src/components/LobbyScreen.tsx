import React, { useEffect, useState } from 'react';
import { LogOut, Plus, Users, ChevronRight, KeyRound, CheckCircle2 } from 'lucide-react';
import {
  createGroup,
  joinGroupByCode,
  signOutUser,
  subscribeUserGroups,
} from '../services/store';
import { isCloudConfigured } from '../services/supabase';
import { isFirebaseConfigured } from '../services/firebase';
import { getThemeByIndex, THEMES } from '../data/themes';
import type { GroupData, UserProfile } from '../types';

interface LobbyScreenProps {
  user: UserProfile;
  onOpenGroup: (groupCode: string) => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({ user, onOpenGroup }) => {
  const [groups, setGroups] = useState<GroupData[]>([]);
  const [modalMode, setModalMode] = useState<'none' | 'create' | 'join'>('none');
  const [groupName, setGroupName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return subscribeUserGroups(user.uid, setGroups);
  }, [user.uid]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const code = await createGroup(user, groupName || 'Pohon Cemara Kita');
      setGroupName('');
      setModalMode('none');
      onOpenGroup(code);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal membuat grup.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const code = await joinGroupByCode(user, joinCode);
      setJoinCode('');
      setModalMode('none');
      onOpenGroup(code);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal bergabung ke grup.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="screen lobby-screen">
      <header className="lobby-header">
        <div className="lobby-brand">
          <img src="./favicon.svg" alt="Everglow" className="lobby-icon" />
          <div>
            <h1 className="lobby-title">Everglow</h1>
            <p className="lobby-subtitle">
              {(isFirebaseConfigured || isCloudConfigured) && !user.uid.startsWith('demo_') ? user.email : 'Mode Preview Lokal'}
            </p>
          </div>
        </div>
        <button
          id="btn-signout"
          type="button"
          className="icon-btn"
          onClick={() => signOutUser()}
          aria-label="Keluar"
          title="Keluar"
        >
          <LogOut size={18} />
        </button>
      </header>

      <section className="lobby-hero">
        <div className="user-greeting">
          <div className="avatar-circle" style={{ background: user.color }}>
            {user.photoURL ? (
              <img src={user.photoURL} alt={user.name} />
            ) : (
              user.name.slice(0, 1).toUpperCase()
            )}
          </div>
          <div>
            <p className="greeting-label">Halo, {user.name}</p>
            <p className="greeting-sub">Pilih grup atau buat ruang menghias baru</p>
          </div>
        </div>

        <div className="lobby-actions">
          <button
            id="btn-open-create"
            type="button"
            className="btn-primary"
            onClick={() => {
              setError(null);
              setModalMode('create');
            }}
          >
            <Plus size={18} />
            <span>Buat Grup</span>
          </button>
          <button
            id="btn-open-join"
            type="button"
            className="btn-secondary"
            onClick={() => {
              setError(null);
              setModalMode('join');
            }}
          >
            <KeyRound size={18} />
            <span>Gabung Kode</span>
          </button>
        </div>
      </section>

      <section className="lobby-list-section">
        <h2 className="section-title">Grup Saya ({groups.length})</h2>

        {groups.length === 0 ? (
          <div className="empty-state">
            <p className="empty-title">Belum ada grup menghias</p>
            <p className="empty-desc">
              Buat grup baru lalu bagikan link undangan ke pasangan atau teman (maks. 4 orang).
            </p>
          </div>
        ) : (
          <div className="group-list">
            {groups.map((g) => {
              const members = Object.values(g.members || {});
              const currentTheme = getThemeByIndex(g.meta.currentThemeIndex || 0);
              const completedCount = Object.values(g.themes || {}).filter(
                (t) => t.status === 'completed'
              ).length;

              return (
                <button
                  key={g.meta.code}
                  type="button"
                  className="group-card"
                  onClick={() => onOpenGroup(g.meta.code)}
                >
                  <div className="group-card-main">
                    <div className="group-card-top">
                      <span className="group-name">{g.meta.groupName}</span>
                      <span className="group-code-chip">{g.meta.code}</span>
                    </div>
                    <p className="group-theme-line">
                      {completedCount >= THEMES.length ? (
                        <>
                          <CheckCircle2 size={14} /> Semua {THEMES.length} tema selesai!
                        </>
                      ) : (
                        <>
                          {currentTheme.badge}: <strong>{currentTheme.name}</strong> ({completedCount}
                          /{THEMES.length} selesai)
                        </>
                      )}
                    </p>
                    <div className="group-members-row">
                      <div className="avatar-stack">
                        {members.map((m) => (
                          <span
                            key={m.uid}
                            className="mini-avatar"
                            style={{ background: m.color }}
                            title={m.name}
                          >
                            {m.photoURL ? (
                              <img src={m.photoURL} alt={m.name} />
                            ) : (
                              m.name.slice(0, 1).toUpperCase()
                            )}
                          </span>
                        ))}
                      </div>
                      <span className="member-count">
                        <Users size={13} /> {members.length}/{g.meta.maxMembers || 4}
                      </span>
                    </div>
                  </div>
                  <ChevronRight size={20} className="group-chevron" />
                </button>
              );
            })}
          </div>
        )}
      </section>

      {modalMode !== 'none' && (
        <div className="modal-backdrop" onClick={() => setModalMode('none')}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            {modalMode === 'create' ? (
              <form onSubmit={handleCreate}>
                <h3 className="modal-title">Buat Grup Baru</h3>
                <p className="modal-desc">
                  Satu grup bisa diisi hingga 4 orang dan progres semua temanya tersimpan terus.
                </p>
                <label htmlFor="input-group-name" className="field-label">
                  Nama Grup
                </label>
                <input
                  id="input-group-name"
                  type="text"
                  className="text-input"
                  placeholder="Misal: Natal Berdua / Geng Cemara"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  maxLength={32}
                  autoFocus
                />
                {error && <p className="error-text">{error}</p>}
                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setModalMode('none')}
                  >
                    Batal
                  </button>
                  <button id="btn-confirm-create" type="submit" className="btn-primary" disabled={busy}>
                    {busy ? 'Membuat...' : 'Buat Grup'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleJoin}>
                <h3 className="modal-title">Gabung ke Grup</h3>
                <p className="modal-desc">Masukkan kode grup atau tempel tautan undangan.</p>
                <label htmlFor="input-join-code" className="field-label">
                  Kode atau tautan undangan
                </label>
                <input
                  id="input-join-code"
                  type="text"
                  className="text-input code-input"
                  placeholder="GLOW-XXXX atau tautan undangan"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  autoFocus
                />
                {error && <p className="error-text">{error}</p>}
                <div className="modal-actions">
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => setModalMode('none')}
                  >
                    Batal
                  </button>
                  <button id="btn-confirm-join" type="submit" className="btn-primary" disabled={busy}>
                    {busy ? 'Bergabung...' : 'Gabung'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
};
