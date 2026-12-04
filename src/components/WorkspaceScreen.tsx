import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Gift,
  Map,
  MessageSquare,
  Minus,
  Move,
  Plus,
  Share2,
  SlidersHorizontal,
  Smile,
  Snowflake,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  computeQuests,
  createDefaultThemeProgress,
  GIFT_PRESETS,
  QUICK_REACTIONS,
  THEMES,
} from '../data/themes';
import {
  addGift,
  addOrnament,
  finalizeThemeAndAdvance,
  removeGift,
  removeOrnament,
  sendReaction,
  subscribeGroup,
  subscribePresence,
  subscribeReactions,
  toggleSubmitVote,
  updateOrnament,
  updateThemeAtmosphere,
} from '../services/store';
import { TreeScene3D } from './TreeScene3D';
import { OrnamentThumb } from './OrnamentThumb';
import { GalleryModal } from './GalleryModal';
import { compressPhotoToDataUrl } from '../utils/image';
import {
  getSoundMuted,
  playCelebrationSound,
  playPlaceSound,
  playReactionSound,
  setSoundMuted,
} from '../utils/sound';
import type {
  FloatingReaction,
  GroupData,
  LightsMode,
  OrnamentCatalogItem,
  PresenceEntry,
  UserProfile,
} from '../types';

interface WorkspaceScreenProps {
  groupCode: string;
  user: UserProfile;
  onBackToLobby: () => void;
}

type DockTab = 'ornaments' | 'gifts' | 'atmosphere' | 'quests';

export const WorkspaceScreen: React.FC<WorkspaceScreenProps> = ({
  groupCode,
  user,
  onBackToLobby,
}) => {
  const [group, setGroup] = useState<GroupData | null>(null);
  const [viewingThemeId, setViewingThemeId] = useState<string | null>(null);
  const [presence, setPresence] = useState<PresenceEntry[]>([]);
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const [reactionMenuOpen, setReactionMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DockTab>('ornaments');

  const [pendingCatalogItem, setPendingCatalogItem] = useState<OrnamentCatalogItem | null>(null);
  const [pendingPhotoData, setPendingPhotoData] = useState<string | null>(null);
  const [movingOrnamentId, setMovingOrnamentId] = useState<string | null>(null);
  const [selectedOrnamentId, setSelectedOrnamentId] = useState<string | null>(null);
  const [selectedGiftId, setSelectedGiftId] = useState<string | null>(null);

  const [showGallery, setShowGallery] = useState(false);
  const [wishModalOrnId, setWishModalOrnId] = useState<string | null>(null);
  const [wishText, setWishText] = useState('');
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [giftPresetIdx, setGiftPresetIdx] = useState(0);
  const [giftTo, setGiftTo] = useState('');
  const [giftMsg, setGiftMsg] = useState('');
  const [celebrationInfo, setCelebrationInfo] = useState<{ title: string; subtitle: string } | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);
  const [muted, setMuted] = useState(getSoundMuted());

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const presenceCtrlRef = useRef<{
    setSelectedOrnament: (id: string | null) => void;
    cleanup: () => void;
  } | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  useEffect(() => {
    return subscribeGroup(groupCode, (data) => setGroup(data));
  }, [groupCode]);

  const activeThemeConfig = useMemo(() => {
    const idx = group?.meta?.currentThemeIndex ?? 0;
    return THEMES[Math.max(0, Math.min(THEMES.length - 1, idx))];
  }, [group?.meta?.currentThemeIndex]);

  useEffect(() => {
    if (group && !viewingThemeId) {
      setViewingThemeId(activeThemeConfig.id);
    }
  }, [group, viewingThemeId, activeThemeConfig.id]);

  useEffect(() => {
    const ctrl = subscribePresence(groupCode, user, setPresence);
    presenceCtrlRef.current = ctrl;
    return () => {
      ctrl.cleanup();
      presenceCtrlRef.current = null;
    };
  }, [groupCode, user]);

  useEffect(() => {
    presenceCtrlRef.current?.setSelectedOrnament(selectedOrnamentId);
  }, [selectedOrnamentId]);

  useEffect(() => {
    return subscribeReactions(groupCode, (rx) => {
      playReactionSound();
      setReactions((prev) => [...prev.slice(-8), rx]);
      window.setTimeout(() => {
        setReactions((prev) => prev.filter((item) => item.id !== rx.id));
      }, 2200);
    });
  }, [groupCode]);

  const currentTheme = useMemo(() => {
    if (!viewingThemeId) return activeThemeConfig;
    return THEMES.find((t) => t.id === viewingThemeId) || activeThemeConfig;
  }, [viewingThemeId, activeThemeConfig]);

  const themeProgress = useMemo(() => {
    if (!group) return createDefaultThemeProgress(currentTheme.id);
    return group.themes?.[currentTheme.id] || createDefaultThemeProgress(currentTheme.id);
  }, [group, currentTheme.id]);

  const isCompleted = themeProgress.status === 'completed';
  const ornaments = useMemo(
    () => Object.values(themeProgress.ornaments || {}),
    [themeProgress.ornaments]
  );
  const gifts = useMemo(
    () => Object.values(themeProgress.gifts || {}),
    [themeProgress.gifts]
  );

  const selectedOrnament = useMemo(
    () => ornaments.find((o) => o.id === selectedOrnamentId) || null,
    [ornaments, selectedOrnamentId]
  );
  const selectedGift = useMemo(
    () => gifts.find((g) => g.id === selectedGiftId) || null,
    [gifts, selectedGiftId]
  );

  const { quests, spiritPercent, topperUnlocked } = useMemo(
    () => computeQuests(themeProgress),
    [themeProgress]
  );

  useEffect(() => {
    if (!isCompleted && topperUnlocked && !themeProgress.topperEnabled && group) {
      updateThemeAtmosphere(groupCode, currentTheme.id, { topperEnabled: true }).catch(() => {});
      showToast(`${currentTheme.topperLabel} terbuka!`);
    }
  }, [
    topperUnlocked,
    themeProgress.topperEnabled,
    isCompleted,
    group,
    groupCode,
    currentTheme.id,
    currentTheme.topperLabel,
  ]);

  const onlineMembers =
    presence.length > 0
      ? presence
      : [{ uid: user.uid, name: user.name, color: user.color, online: true, lastActive: Date.now() }];
  const votes = themeProgress.submitVotes || {};
  const myReady = Boolean(votes[user.uid]);
  const readyOnlineCount = onlineMembers.filter((m) => votes[m.uid]).length;

  const handlePickCatalogItem = (item: OrnamentCatalogItem) => {
    if (isCompleted) return;
    setSelectedOrnamentId(null);
    setSelectedGiftId(null);
    setMovingOrnamentId(null);

    if (item.kind === 'photo_frame') {
      setPendingCatalogItem(item);
      fileInputRef.current?.click();
      return;
    }

    if (pendingCatalogItem?.id === item.id) {
      setPendingCatalogItem(null);
    } else {
      setPendingCatalogItem(item);
      setPendingPhotoData(null);
    }
  };

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {
      setPendingCatalogItem(null);
      return;
    }
    try {
      const dataUrl = await compressPhotoToDataUrl(file, 256);
      setPendingPhotoData(dataUrl);
      showToast('Ketuk dahan pohon untuk memasang foto!');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat foto');
      setPendingCatalogItem(null);
    }
  };

  const handlePlaceAtPoint = async (
    pos: [number, number, number],
    normal: [number, number, number]
  ) => {
    if (isCompleted) return;

    if (movingOrnamentId) {
      await updateOrnament(groupCode, currentTheme.id, movingOrnamentId, { pos, normal });
      playPlaceSound();
      setMovingOrnamentId(null);
      return;
    }

    if (!pendingCatalogItem) return;
    const newId = await addOrnament(groupCode, currentTheme.id, {
      catalogId: pendingCatalogItem.id,
      kind: pendingCatalogItem.kind,
      color: pendingCatalogItem.color,
      accentColor: pendingCatalogItem.accentColor,
      pos,
      normal,
      scale: 1,
      placedBy: user.uid,
      placedByName: user.name,
      photoData: pendingPhotoData || undefined,
    });
    playPlaceSound();

    const wasWishTag = pendingCatalogItem.kind === 'wish_tag';
    if (pendingCatalogItem.kind === 'photo_frame') {
      setPendingCatalogItem(null);
      setPendingPhotoData(null);
    }
    if (wasWishTag) {
      setPendingCatalogItem(null);
      setWishModalOrnId(newId);
      setWishText('');
    }
  };

  const handleScaleSelected = async (delta: number) => {
    if (!selectedOrnament || isCompleted) return;
    const next = Math.max(0.65, Math.min(1.65, Number((selectedOrnament.scale + delta).toFixed(2))));
    await updateOrnament(groupCode, currentTheme.id, selectedOrnament.id, { scale: next });
  };

  const handleDeleteSelected = async () => {
    if (!selectedOrnament || isCompleted) return;
    await removeOrnament(groupCode, currentTheme.id, selectedOrnament.id);
    setSelectedOrnamentId(null);
  };

  const handleSaveWish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishModalOrnId) return;
    await updateOrnament(groupCode, currentTheme.id, wishModalOrnId, { wish: wishText.trim() });
    setWishModalOrnId(null);
    setWishText('');
    showToast('Pesan tersimpan!');
  };

  const handleAddGift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCompleted) return;
    const preset = GIFT_PRESETS[giftPresetIdx];
    const count = gifts.length;
    const angle = (count * 0.95 + 0.4) % (Math.PI * 2);
    const radius = 0.86 + (count % 3) * 0.24;
    await addGift(groupCode, currentTheme.id, {
      boxColor: preset.boxColor,
      ribbonColor: preset.ribbonColor,
      angle,
      radius,
      scale: 0.92 + (count % 2) * 0.14,
      fromName: user.name,
      toName: giftTo.trim() || 'Semua',
      message: giftMsg.trim() || 'Selamat Natal!',
      placedBy: user.uid,
    });
    playPlaceSound();
    setGiftTo('');
    setGiftMsg('');
    setGiftModalOpen(false);
    showToast('Kado diletakkan di bawah pohon!');
  };

  const handleToggleReady = async () => {
    if (isCompleted || !group) return;
    const nextReady = !myReady;
    await toggleSubmitVote(groupCode, currentTheme.id, user.uid, nextReady);

    const everyoneReady = onlineMembers.every((m) =>
      m.uid === user.uid ? nextReady : Boolean(votes[m.uid])
    );

    if (nextReady && everyoneReady) {
      const idx = currentTheme.index;
      const hasNext = await finalizeThemeAndAdvance(groupCode, idx);
      playCelebrationSound();
      setPendingCatalogItem(null);
      setSelectedOrnamentId(null);
      setCelebrationInfo({
        title: hasNext ? 'Keren! Tema Selesai!' : 'Luar Biasa! Semua Tema Selesai!',
        subtitle: hasNext
          ? `${currentTheme.name} sudah masuk galeri. Siap menghias ${THEMES[idx + 1].name}?`
          : 'Semua 5 pohon Natal grup Anda sudah tersimpan permanen di peta tema.',
      });
      if (hasNext) {
        setViewingThemeId(THEMES[idx + 1].id);
      }
    }
  };

  const handleShareInvite = async () => {
    const inviteUrl = `${window.location.origin}${window.location.pathname}?join=${groupCode}`;
    const shareText = `Yuk hias pohon Natal 3D bareng di Everglow! Kode grup "${group?.meta.groupName}": ${groupCode}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Everglow', text: shareText, url: inviteUrl });
        return;
      } catch {
        // cancelled
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText} ${inviteUrl}`);
      showToast(`Kode ${groupCode} disalin!`);
    } catch {
      showToast(`Kode grup: ${groupCode}`);
    }
  };

  const handleTakePhoto = async () => {
    const srcCanvas = canvasRef.current;
    if (!srcCanvas) return;
    const out = document.createElement('canvas');
    out.width = srcCanvas.width;
    out.height = srcCanvas.height;
    const ctx = out.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(srcCanvas, 0, 0);
    const barH = Math.round(out.height * 0.13);
    const grad = ctx.createLinearGradient(0, out.height - barH, 0, out.height);
    grad.addColorStop(0, 'rgba(9, 13, 12, 0)');
    grad.addColorStop(1, 'rgba(9, 13, 12, 0.85)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, out.height - barH, out.width, barH);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.max(18, Math.round(out.width * 0.038))}px Fredoka, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(
      group?.meta.groupName || 'Everglow',
      out.width / 2,
      out.height - Math.round(barH * 0.44)
    );
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.font = `700 ${Math.max(12, Math.round(out.width * 0.024))}px Nunito, sans-serif`;
    ctx.fillText(
      `${currentTheme.name} · Everglow`,
      out.width / 2,
      out.height - Math.round(barH * 0.18)
    );

    const filename = `everglow-${currentTheme.id}.png`;
    out.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ title: currentTheme.name, files: [file] });
          return;
        } catch {
          // fallback
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Foto tersimpan!');
    }, 'image/png');
  };

  if (!group) {
    return (
      <main className="screen loading-screen">
        <img src="./favicon.svg" alt="Everglow" className="loading-logo" />
        <p>Menyiapkan pohon 3D...</p>
      </main>
    );
  }

  const membersList = Object.values(group.members || {});
  const isPlacingOrMoving = Boolean(pendingCatalogItem || movingOrnamentId);

  return (
    <main className="workspace-screen">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handlePhotoFileChange}
      />

      <TreeScene3D
        theme={currentTheme}
        ornaments={ornaments}
        gifts={gifts}
        lightsMode={themeProgress.lightsMode || 'twinkle'}
        snowEnabled={themeProgress.snowEnabled ?? true}
        topperEnabled={Boolean(themeProgress.topperEnabled)}
        placementMode={isPlacingOrMoving}
        selectedOrnamentId={selectedOrnamentId}
        selectedGiftId={selectedGiftId}
        presence={presence}
        currentUserId={user.uid}
        readOnly={isCompleted}
        onPlaceAtPoint={handlePlaceAtPoint}
        onSelectOrnament={setSelectedOrnamentId}
        onSelectGift={setSelectedGiftId}
        canvasRef={canvasRef}
      />

      {/* Duolingo-Style Lesson Top Bar: Exit + Chunky Glossy Progress Bar + Map/Share/Camera */}
      <header className="duo-topbar">
        <button
          id="btn-back-lobby"
          type="button"
          className="duo-round-btn"
          onClick={onBackToLobby}
          aria-label="Keluar"
        >
          <X size={18} strokeWidth={2.8} />
        </button>

        {/* Signature Duolingo glossy progress bar */}
        <button
          id="btn-open-gallery"
          type="button"
          className="duo-progress-wrap"
          onClick={() => setShowGallery(true)}
          title="Buka Peta Tema"
        >
          <div className="duo-progress-meta">
            <span className="duo-theme-label">
              {currentTheme.badge} · {currentTheme.name}
            </span>
            <span className="duo-theme-pct">{isCompleted ? '100%' : `${spiritPercent}%`}</span>
          </div>
          <div className="duo-progress-track">
            <div
              className={`duo-progress-fill ${isCompleted ? 'is-gold' : ''}`}
              style={{ width: `${isCompleted ? 100 : Math.max(8, spiritPercent)}%` }}
            >
              <span className="duo-progress-shine" />
            </div>
          </div>
        </button>

        <div className="duo-topbar-actions">
          <button
            id="btn-invite-share"
            type="button"
            className="duo-round-btn"
            onClick={handleShareInvite}
            aria-label="Undang Partner"
          >
            <Share2 size={16} strokeWidth={2.5} />
          </button>
          <button
            id="btn-take-photo"
            type="button"
            className="duo-round-btn"
            onClick={handleTakePhoto}
            aria-label="Foto"
          >
            <Camera size={16} strokeWidth={2.5} />
          </button>
        </div>
      </header>

      {/* Compact Member Avatars Pill (top-left below bar) */}
      <div className="ws-members-strip">
        <div className="online-avatars" title={`${membersList.length}/4 anggota`}>
          {membersList.map((m) => {
            const isOnline = presence.some((p) => p.uid === m.uid);
            return (
              <span
                key={m.uid}
                className={`mini-avatar ${isOnline ? 'is-online' : 'is-offline'}`}
                style={{ background: m.color }}
                title={m.name}
              >
                {m.photoURL ? (
                  <img src={m.photoURL} alt={m.name} />
                ) : (
                  m.name.slice(0, 1).toUpperCase()
                )}
              </span>
            );
          })}
        </div>
        <button type="button" className="duo-map-chip" onClick={() => setShowGallery(true)}>
          <Map size={13} strokeWidth={2.5} /> Peta ({currentTheme.index + 1}/{THEMES.length})
        </button>
      </div>

      {/* Placement / Archive Floating Pill */}
      {isCompleted && (
        <div className="duo-floating-banner is-gold">
          <span>Arsip Tema Selesai</span>
          {currentTheme.id !== activeThemeConfig.id && (
            <button
              type="button"
              className="duo-banner-btn"
              onClick={() => setViewingThemeId(activeThemeConfig.id)}
            >
              KE TEMA AKTIF
            </button>
          )}
        </div>
      )}

      {isPlacingOrMoving && !isCompleted && (
        <div className="duo-floating-banner is-blue">
          <span>
            {movingOrnamentId
              ? 'Ketuk dahan baru untuk pindah'
              : `Ketuk pohon untuk pasang ${pendingCatalogItem?.label}`}
          </span>
          <button
            type="button"
            className="duo-banner-btn"
            onClick={() => {
              setPendingCatalogItem(null);
              setPendingPhotoData(null);
              setMovingOrnamentId(null);
            }}
          >
            BATAL
          </button>
        </div>
      )}

      {/* Discreet Reaction Button */}
      <div className="reaction-anchor">
        {reactionMenuOpen && (
          <div className="reaction-popover">
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className="reaction-btn"
                onClick={() => {
                  sendReaction(groupCode, emoji, user.name);
                  setReactionMenuOpen(false);
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          className="duo-round-btn"
          onClick={() => setReactionMenuOpen((v) => !v)}
          aria-label="Kirim Reaksi"
        >
          <Smile size={18} strokeWidth={2.4} />
        </button>
      </div>

      {/* Floating Reactions */}
      <div className="floating-reactions-layer" aria-hidden="true">
        {reactions.map((r, i) => (
          <div
            key={r.id}
            className="floating-reaction-bubble"
            style={{ right: `${18 + (i % 3) * 14}px` }}
          >
            <span className="rx-emoji">{r.emoji}</span>
            <span className="rx-name">{r.senderName}</span>
          </div>
        ))}
      </div>

      {toast && <div className="toast-banner">{toast}</div>}

      {/* Selected Ornament Floating Card */}
      {selectedOrnament && (
        <div className="duo-inspector-card">
          <div className="inspector-header">
            <div className="inspector-meta">
              <span className="inspector-by">Dipasang oleh {selectedOrnament.placedByName}</span>
              {selectedOrnament.wish && <p className="inspector-wish">“{selectedOrnament.wish}”</p>}
            </div>
            <button
              type="button"
              className="duo-close-sm"
              onClick={() => setSelectedOrnamentId(null)}
              aria-label="Tutup"
            >
              <X size={15} strokeWidth={2.5} />
            </button>
          </div>
          {selectedOrnament.photoData && (
            <img src={selectedOrnament.photoData} alt="Foto" className="inspector-photo-preview" />
          )}
          {!isCompleted && (
            <div className="inspector-actions">
              <button
                type="button"
                className="duo-chip-btn"
                onClick={() => {
                  setMovingOrnamentId(selectedOrnament.id);
                  setPendingCatalogItem(null);
                }}
              >
                <Move size={14} strokeWidth={2.3} /> Pindah
              </button>
              <button type="button" className="duo-chip-btn" onClick={() => handleScaleSelected(-0.15)}>
                <Minus size={14} strokeWidth={2.5} />
              </button>
              <button type="button" className="duo-chip-btn" onClick={() => handleScaleSelected(0.15)}>
                <Plus size={14} strokeWidth={2.5} />
              </button>
              <button
                type="button"
                className="duo-chip-btn is-blue"
                onClick={() => {
                  setWishModalOrnId(selectedOrnament.id);
                  setWishText(selectedOrnament.wish || '');
                }}
              >
                <MessageSquare size={14} strokeWidth={2.3} /> Pesan
              </button>
              <button type="button" className="duo-chip-btn is-red" onClick={handleDeleteSelected}>
                <Trash2 size={14} strokeWidth={2.3} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Selected Gift Card */}
      {selectedGift && (
        <div className="duo-inspector-card">
          <div className="inspector-header">
            <div className="inspector-meta">
              <span className="inspector-by">
                Kado untuk {selectedGift.toName} · dari {selectedGift.fromName}
              </span>
              <p className="inspector-wish">“{selectedGift.message}”</p>
            </div>
            <button
              type="button"
              className="duo-close-sm"
              onClick={() => setSelectedGiftId(null)}
              aria-label="Tutup"
            >
              <X size={15} strokeWidth={2.5} />
            </button>
          </div>
          {!isCompleted && (
            <div className="inspector-actions">
              <button
                type="button"
                className="duo-chip-btn is-red"
                onClick={async () => {
                  await removeGift(groupCode, currentTheme.id, selectedGift.id);
                  setSelectedGiftId(null);
                }}
              >
                <Trash2 size={14} strokeWidth={2.3} /> Hapus Kado
              </button>
            </div>
          )}
        </div>
      )}

      {/* Crisp White Duolingo Bottom Tray */}
      <section className="duo-bottom-dock">
        <div className="dock-content">
          {activeTab === 'ornaments' && (
            <div className="ornament-tray">
              {currentTheme.ornaments.map((item) => {
                const isSelected = pendingCatalogItem?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isCompleted}
                    className={`duo-ornament-tile ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => handlePickCatalogItem(item)}
                  >
                    <OrnamentThumb
                      kind={item.kind}
                      color={item.color}
                      accentColor={item.accentColor}
                    />
                    <span className="duo-ornament-label">{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'gifts' && (
            <div className="dock-panel-row">
              <div className="dock-panel-text">
                <strong>Kado di Bawah Pohon ({gifts.length})</strong>
                <span>Tambahkan kotak kado 3D dengan ucapan spesial</span>
              </div>
              <button
                id="btn-add-gift"
                type="button"
                className="duo-btn duo-btn-green duo-btn-sm"
                disabled={isCompleted}
                onClick={() => setGiftModalOpen(true)}
              >
                <Plus size={16} strokeWidth={2.8} /> TAMBAH
              </button>
            </div>
          )}

          {activeTab === 'atmosphere' && (
            <div className="atmosphere-controls">
              <div className="duo-mode-grid">
                {(['twinkle', 'steady', 'wave', 'off'] as LightsMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    disabled={isCompleted}
                    className={`duo-chip-btn ${themeProgress.lightsMode === mode ? 'is-blue' : ''}`}
                    onClick={() =>
                      updateThemeAtmosphere(groupCode, currentTheme.id, { lightsMode: mode })
                    }
                  >
                    {mode === 'twinkle'
                      ? 'Kerlip'
                      : mode === 'steady'
                      ? 'Stabil'
                      : mode === 'wave'
                      ? 'Alir'
                      : 'Mati'}
                  </button>
                ))}
              </div>
              <div className="atmosphere-toggles">
                <button
                  type="button"
                  disabled={isCompleted}
                  className={`duo-chip-btn ${themeProgress.snowEnabled ? 'is-blue' : ''}`}
                  onClick={() =>
                    updateThemeAtmosphere(groupCode, currentTheme.id, {
                      snowEnabled: !themeProgress.snowEnabled,
                    })
                  }
                >
                  <Snowflake size={14} strokeWidth={2.4} /> Salju
                </button>
                <button
                  type="button"
                  disabled={isCompleted || !topperUnlocked}
                  className={`duo-chip-btn ${themeProgress.topperEnabled ? 'is-gold' : ''}`}
                  onClick={() =>
                    updateThemeAtmosphere(groupCode, currentTheme.id, {
                      topperEnabled: !themeProgress.topperEnabled,
                    })
                  }
                >
                  <Star size={14} strokeWidth={2.4} /> {topperUnlocked ? 'Puncak' : 'Terkunci'}
                </button>
                <button
                  type="button"
                  className={`duo-chip-btn ${!muted ? 'is-blue' : ''}`}
                  onClick={() => {
                    const next = !muted;
                    setMuted(next);
                    setSoundMuted(next);
                  }}
                >
                  {muted ? <VolumeX size={14} strokeWidth={2.4} /> : <Volume2 size={14} strokeWidth={2.4} />}
                  Suara
                </button>
              </div>
            </div>
          )}

          {activeTab === 'quests' && (
            <div className="quests-panel">
              <div className="quest-list-compact">
                {quests.map((q) => (
                  <div key={q.id} className={`duo-quest-row ${q.done ? 'is-done' : ''}`}>
                    <span className="duo-quest-check">
                      {q.done ? <Check size={12} strokeWidth={3} /> : null}
                    </span>
                    <span className="quest-text">{q.label}</span>
                    <span className="duo-quest-count">
                      {q.current}/{q.target}
                    </span>
                  </div>
                ))}
              </div>

              {!isCompleted && (
                <button
                  id="btn-submit-theme"
                  type="button"
                  className={`duo-btn ${myReady ? 'duo-btn-blue' : 'duo-btn-green'} w-full`}
                  onClick={handleToggleReady}
                >
                  {onlineMembers.length > 1
                    ? myReady
                      ? `MENUNGGU PARTNER (${readyOnlineCount}/${onlineMembers.length})`
                      : `SUBMIT TEMA (${readyOnlineCount}/${onlineMembers.length})`
                    : 'SUBMIT TEMA & LANJUT'}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Duolingo Bold 4-Tab Bar */}
        <nav className="duo-tabs" aria-label="Menu">
          <button
            type="button"
            className={`duo-tab ${activeTab === 'ornaments' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('ornaments')}
          >
            <Sparkles size={19} strokeWidth={2.3} />
            <span>HIAS</span>
          </button>
          <button
            type="button"
            className={`duo-tab ${activeTab === 'gifts' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('gifts')}
          >
            <Gift size={19} strokeWidth={2.3} />
            <span>KADO</span>
          </button>
          <button
            type="button"
            className={`duo-tab ${activeTab === 'atmosphere' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('atmosphere')}
          >
            <SlidersHorizontal size={19} strokeWidth={2.3} />
            <span>LAMPU</span>
          </button>
          <button
            type="button"
            className={`duo-tab ${activeTab === 'quests' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('quests')}
          >
            <Trophy size={19} strokeWidth={2.3} />
            <span>MISI</span>
          </button>
        </nav>
      </section>

      {/* Wish Modal */}
      {wishModalOrnId && (
        <div className="modal-backdrop" onClick={() => setWishModalOrnId(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleSaveWish}>
              <h3 className="modal-title">Tulis Pesan Natal</h3>
              <p className="modal-desc">Anggota grup bisa mengetuk ornamen ini untuk membaca.</p>
              <textarea
                className="text-input textarea-input"
                rows={3}
                maxLength={140}
                placeholder="Tulis harapan atau ucapan hangat..."
                value={wishText}
                onChange={(e) => setWishText(e.target.value)}
                autoFocus
              />
              <div className="modal-actions">
                <button type="button" className="duo-btn duo-btn-white" onClick={() => setWishModalOrnId(null)}>
                  BATAL
                </button>
                <button type="submit" className="duo-btn duo-btn-green">
                  SIMPAN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Gift Modal */}
      {giftModalOpen && (
        <div className="modal-backdrop" onClick={() => setGiftModalOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleAddGift}>
              <h3 className="modal-title">Taruh Kado 3D</h3>
              <label className="field-label">Pilih Warna Bungkus</label>
              <div className="gift-preset-row">
                {GIFT_PRESETS.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`gift-swatch-btn ${giftPresetIdx === idx ? 'is-selected' : ''}`}
                    style={{ background: p.boxColor, borderColor: p.ribbonColor }}
                    onClick={() => setGiftPresetIdx(idx)}
                    aria-label={p.label}
                  />
                ))}
              </div>
              <label htmlFor="input-gift-to" className="field-label">
                Untuk Siapa
              </label>
              <input
                id="input-gift-to"
                type="text"
                className="text-input"
                placeholder="Misal: Partner / Semua"
                value={giftTo}
                onChange={(e) => setGiftTo(e.target.value)}
                maxLength={24}
              />
              <label htmlFor="input-gift-msg" className="field-label">
                Ucapan Singkat
              </label>
              <textarea
                id="input-gift-msg"
                className="text-input textarea-input"
                rows={2}
                placeholder="Selamat Natal!"
                value={giftMsg}
                onChange={(e) => setGiftMsg(e.target.value)}
                maxLength={120}
              />
              <div className="modal-actions">
                <button type="button" className="duo-btn duo-btn-white" onClick={() => setGiftModalOpen(false)}>
                  BATAL
                </button>
                <button type="submit" className="duo-btn duo-btn-green">
                  TARUH KADO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showGallery && (
        <GalleryModal
          group={group}
          viewingThemeId={currentTheme.id}
          onSelectTheme={(id) => {
            setViewingThemeId(id);
            setSelectedOrnamentId(null);
            setSelectedGiftId(null);
            setPendingCatalogItem(null);
          }}
          onClose={() => setShowGallery(false)}
        />
      )}

      {/* Duolingo-Style Green Slide-Up Celebration Banner */}
      {celebrationInfo && (
        <div className="modal-backdrop" onClick={() => setCelebrationInfo(null)}>
          <div className="duo-celebration-banner" onClick={(e) => e.stopPropagation()}>
            <div className="duo-celebration-row">
              <div className="duo-celebration-check">
                <Check size={24} strokeWidth={3.2} />
              </div>
              <div>
                <h3 className="duo-celebration-title">{celebrationInfo.title}</h3>
                <p className="duo-celebration-sub">{celebrationInfo.subtitle}</p>
              </div>
            </div>
            <button
              type="button"
              className="duo-btn duo-btn-green w-full"
              onClick={() => setCelebrationInfo(null)}
            >
              LANJUTKAN
            </button>
          </div>
        </div>
      )}
    </main>
  );
};
