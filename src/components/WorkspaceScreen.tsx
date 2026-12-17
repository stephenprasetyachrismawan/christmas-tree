import { isCloudConfigured } from '../services/supabase';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Edit3,
  Gift,
  Image as ImageIcon,
  Mail,
  Map,
  MessageSquare,
  Minus,
  Music,
  Pause,
  Play,
  Plus,
  Share2,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  computeQuests,
  createDefaultThemeProgress,
  DEFAULT_THEME_PANORAMA,
  extractYoutubeId,
  GIFT_PRESETS,
  PANORAMAS,
  THEMES,
  YOUTUBE_CHRISTMAS_TRACKS,
} from '../data/themes';
import {
  addGift,
  addOrnament,
  finalizeThemeAndAdvance,
  removeGift,
  removeOrnament,
  subscribeGroup,
  subscribePresence,
  toggleSubmitVote,
  updateOrnament,
  updateThemeAtmosphere,
} from '../services/store';
import { TreeScene3D } from './TreeScene3D';
import { OrnamentThumb } from './OrnamentThumb';
import { GalleryModal } from './GalleryModal';
import { compressPhotoToDataUrl } from '../utils/image';
import { playCelebrationSound, playPlaceSound } from '../utils/sound';
import type {
  GroupData,
  LightPalette,
  LightsMode,
  OrnamentCatalogItem,
  PanoramaId,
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
  const [activeTab, setActiveTab] = useState<DockTab>('ornaments');
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const [pendingCatalogItem, setPendingCatalogItem] = useState<OrnamentCatalogItem | null>(null);
  const [pendingPhotoData, setPendingPhotoData] = useState<string | null>(null);
  const [selectedOrnamentId, setSelectedOrnamentId] = useState<string | null>(null);
  const [selectedGiftId, setSelectedGiftId] = useState<string | null>(null);
  const [isDraggingOrn, setIsDraggingOrn] = useState(false);

  // Immersive Letter & Photo viewer / editor modals
  const [editingWishOrnId, setEditingWishOrnId] = useState<string | null>(null);
  const [wishText, setWishText] = useState('');
  const [showGallery, setShowGallery] = useState(false);
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [giftPresetIdx, setGiftPresetIdx] = useState(0);
  const [giftTo, setGiftTo] = useState('');
  const [giftMsg, setGiftMsg] = useState('');
  const [celebrationInfo, setCelebrationInfo] = useState<{ title: string; subtitle: string } | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);

  // YouTube Christmas Music Player state
  const [musicModalOpen, setMusicModalOpen] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [activeTrackId, setActiveTrackId] = useState(YOUTUBE_CHRISTMAS_TRACKS[0].id);
  const [customYtInput, setCustomYtInput] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const presenceCtrlRef = useRef<{
    setSelectedOrnament: (id: string | null) => void;
    cleanup: () => void;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2300);
  }, []);

  useEffect(() => {
    const onSyncError = (event: Event) => showToast((event as CustomEvent<string>).detail);
    window.addEventListener('everglow-sync-error', onSyncError);
    return () => window.removeEventListener('everglow-sync-error', onSyncError);
  }, [showToast]);

  useEffect(() => {
    return subscribeGroup(groupCode, (data) => setGroup(data));
  }, [groupCode]);

  const activeThemeConfig = useMemo(() => {
    const idx = group?.meta?.currentThemeIndex ?? 0;
    return THEMES[Math.max(0, Math.min(THEMES.length - 1, idx))];
  }, [group?.meta?.currentThemeIndex]);

  const previousActiveTheme = useRef<string | null>(null);
  useEffect(() => {
    if (!group) return;
    const previous = previousActiveTheme.current;
    if (!viewingThemeId || (previous && previous !== activeThemeConfig.id && viewingThemeId === previous)) {
      setViewingThemeId(activeThemeConfig.id);
    }
    previousActiveTheme.current = activeThemeConfig.id;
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

  const currentTheme = useMemo(() => {
    if (!viewingThemeId) return activeThemeConfig;
    return THEMES.find((t) => t.id === viewingThemeId) || activeThemeConfig;
  }, [viewingThemeId, activeThemeConfig]);

  const themeProgress = useMemo(() => {
    if (!group) return createDefaultThemeProgress(currentTheme.id);
    return group.themes?.[currentTheme.id] || createDefaultThemeProgress(currentTheme.id);
  }, [group, currentTheme.id]);

  const [localPanorama, setLocalPanorama] = useState<PanoramaId | null>(null);
  const panoramaId: PanoramaId =
    localPanorama ||
    themeProgress.panoramaId ||
    DEFAULT_THEME_PANORAMA[currentTheme.id] ||
    'cozy-christmas';

  // Reset local override when switching themes
  useEffect(() => {
    setLocalPanorama(null);
  }, [currentTheme.id]);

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
    showToast,
  ]);

  const onlineMembers =
    isCloudConfigured && !user.uid.startsWith('demo_') && group
      ? Object.values(group.members).map(m => ({ ...m, online: true, lastActive: m.joinedAt }))
      : presence.length > 0
      ? presence
      : [{ uid: user.uid, name: user.name, color: user.color, online: true, lastActive: Date.now() }];
  const votes = themeProgress.submitVotes || {};
  const myReady = Boolean(votes[user.uid]);
  const readyOnlineCount = onlineMembers.filter((m) => votes[m.uid]).length;

  const handlePickCatalogItem = (item: OrnamentCatalogItem) => {
    if (isCompleted) return;
    setSelectedOrnamentId(null);
    setSelectedGiftId(null);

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
      const dataUrl = await compressPhotoToDataUrl(file, 320);
      setPendingPhotoData(dataUrl);
      showToast('Ketuk dahan pohon untuk menggantung foto!');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat foto');
      setPendingCatalogItem(null);
    }
  };

  const handlePlaceAtPoint = useCallback(
    async (pos: [number, number, number], normal: [number, number, number]) => {
      if (isCompleted || !pendingCatalogItem) return;
      try {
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
        setEditingWishOrnId(newId);
        setWishText('');
      }
      } catch (error) { showToast(error instanceof Error ? error.message : 'Gagal menambahkan ornamen.'); }
    },
    [isCompleted, pendingCatalogItem, groupCode, currentTheme.id, user.uid, user.name, pendingPhotoData, showToast]
  );

  // Hold-and-drag directly on the 3D tree
  const handleMoveOrnament = useCallback(
    async (
      ornamentId: string,
      pos: [number, number, number],
      normal: [number, number, number]
    ) => {
      if (isCompleted) return;
      await updateOrnament(groupCode, currentTheme.id, ornamentId, { pos, normal });
      playPlaceSound();
    },
    [isCompleted, groupCode, currentTheme.id]
  );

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
    if (!editingWishOrnId) return;
    await updateOrnament(groupCode, currentTheme.id, editingWishOrnId, { wish: wishText.trim() });
    setEditingWishOrnId(null);
    setWishText('');
    showToast('Surat tersimpan di pohon!');
  };

  const handleAddGift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCompleted) return;
    const preset = GIFT_PRESETS[giftPresetIdx];
    const count = gifts.length;
    const angle = (count * 0.95 + 0.4) % (Math.PI * 2);
    const radius = 0.92 + (count % 3) * 0.24;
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
    if (nextReady && !window.confirm('Siap menyelesaikan tema ini? Jika semua pemain siap, pohon akan disimpan dan permainan berlanjut ke tema berikutnya.')) return;
    try {
    const serverReady = await toggleSubmitVote(groupCode, currentTheme.id, user.uid, nextReady);

    const everyoneReady = onlineMembers.every((m) =>
      m.uid === user.uid ? nextReady : Boolean(votes[m.uid])
    );

    if (nextReady && (serverReady ?? everyoneReady)) {
      const idx = currentTheme.index;
      const hasNext = await finalizeThemeAndAdvance(groupCode, idx);
      playCelebrationSound();
      setPendingCatalogItem(null);
      setSelectedOrnamentId(null);
      setCelebrationInfo({
        title: hasNext ? 'Keren! Tema Selesai!' : 'Semua Tema Selesai!',
        subtitle: hasNext
          ? `${currentTheme.name} tersimpan di galeri. Lanjut menghias ${THEMES[idx + 1].name}!`
          : 'Semua 5 pohon Natal grup Anda sudah tersimpan permanen.',
      });
      if (hasNext) setViewingThemeId(THEMES[idx + 1].id);
    }
    } catch (error) { showToast(error instanceof Error ? error.message : 'Gagal menyimpan kesiapan.'); }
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
    const barH = Math.round(out.height * 0.12);
    const grad = ctx.createLinearGradient(0, out.height - barH, 0, out.height);
    grad.addColorStop(0, 'rgba(9, 13, 12, 0)');
    grad.addColorStop(1, 'rgba(9, 13, 12, 0.82)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, out.height - barH, out.width, barH);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.max(18, Math.round(out.width * 0.036))}px Fredoka, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(
      group?.meta.groupName || 'Everglow',
      out.width / 2,
      out.height - Math.round(barH * 0.45)
    );
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.font = `700 ${Math.max(12, Math.round(out.width * 0.023))}px Nunito, sans-serif`;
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

  const handlePlayCustomYoutube = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYoutubeId(customYtInput);
    if (!id) {
      showToast('Link YouTube tidak valid');
      return;
    }
    setActiveTrackId(id);
    setMusicPlaying(true);
    setCustomYtInput('');
    showToast('Memutar musik YouTube...');
  };

  if (!group) {
    return (
      <main className="screen loading-screen">
        <img src="./favicon.svg" alt="Everglow" className="loading-logo" />
        <p>Menyiapkan pohon 3D...</p>
      </main>
    );
  }

  const isSelectedLetter = selectedOrnament?.kind === 'wish_tag';
  const isSelectedPhoto = selectedOrnament?.kind === 'photo_frame';
  const isSelectedRegularOrnament = Boolean(
    selectedOrnament && !isSelectedLetter && !isSelectedPhoto
  );

  return (
    <main className="workspace-screen">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handlePhotoFileChange}
      />

      {/* Hidden YouTube Christmas Music Audio Iframe */}
      {musicPlaying && (
        <iframe
          key={activeTrackId}
          className="yt-hidden-player"
          src={`https://www.youtube.com/embed/${activeTrackId}?autoplay=1&loop=1&playlist=${activeTrackId}&controls=0&playsinline=1`}
          title="Everglow Christmas Music"
          allow="autoplay; encrypted-media"
        />
      )}

      {/* Fullscreen 3D Viewport */}
      <TreeScene3D
        theme={currentTheme}
        panoramaId={panoramaId}
        ornaments={ornaments}
        gifts={gifts}
        lightsMode={themeProgress.lightsMode || 'twinkle'}
        lightPalette={themeProgress.lightPalette || 'multicolor'}
        snowEnabled={themeProgress.snowEnabled ?? true}
        topperEnabled={Boolean(themeProgress.topperEnabled)}
        placementMode={Boolean(pendingCatalogItem)}
        selectedOrnamentId={selectedOrnamentId}
        selectedGiftId={selectedGiftId}
        presence={presence}
        currentUserId={user.uid}
        readOnly={isCompleted}
        onPlaceAtPoint={handlePlaceAtPoint}
        onMoveOrnament={handleMoveOrnament}
        onSelectOrnament={setSelectedOrnamentId}
        onSelectGift={setSelectedGiftId}
        onDragStateChange={setIsDraggingOrn}
        canvasRef={canvasRef}
      />

      {/* Compact Uncluttered Duolingo Top Bar */}
      <header className="duo-topbar">
        <button
          id="btn-back-lobby"
          type="button"
          className="duo-round-btn"
          onClick={onBackToLobby}
          aria-label="Keluar"
        >
          <X size={17} strokeWidth={2.8} />
        </button>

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
            <span className="duo-theme-pct">
              <Map size={11} strokeWidth={2.8} /> {currentTheme.index + 1}/{THEMES.length}
            </span>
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
            id="btn-music-modal"
            type="button"
            className={`duo-round-btn ${musicPlaying ? 'is-music-on' : ''}`}
            onClick={() => setMusicModalOpen(true)}
            aria-label="Musik Natal"
            title="Musik Natal YouTube"
          >
            <Music size={16} strokeWidth={2.5} />
          </button>
          <button
            id="btn-invite-share"
            type="button"
            className="duo-round-btn"
            onClick={handleShareInvite}
            aria-label="Undang"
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

      {/* Active Dragging / Placement Banner */}
      {isDraggingOrn && (
        <div className="duo-floating-banner is-green">
          <span>Geser jari di pohon untuk memindah · Lepas untuk tempel</span>
        </div>
      )}

      {!isDraggingOrn && pendingCatalogItem && !isCompleted && (
        <div className="duo-floating-banner is-blue">
          <span>Ketuk dahan pohon untuk pasang {pendingCatalogItem.label}</span>
          <button
            type="button"
            className="duo-banner-btn"
            onClick={() => {
              setPendingCatalogItem(null);
              setPendingPhotoData(null);
            }}
          >
            BATAL
          </button>
        </div>
      )}

      {!isDraggingOrn && isCompleted && (
        <div className="duo-floating-banner is-gold">
          <span>Arsip Tema Selesai</span>
          {currentTheme.id !== activeThemeConfig.id && (
            <button
              type="button"
              className="duo-banner-btn"
              onClick={() => setViewingThemeId(activeThemeConfig.id)}
            >
              TEMA AKTIF
            </button>
          )}
        </div>
      )}

      {toast && <div className="toast-banner">{toast}</div>}

      {/* Ultra-Compact 1-Row Floating Pill for Regular Ornaments (NEVER covers the tree!) */}
      {isSelectedRegularOrnament && selectedOrnament && !isDraggingOrn && (
        <div className="mini-floating-pill">
          {!isCompleted ? (
            <>
              <button
                type="button"
                className="mini-pill-btn"
                onClick={() => handleScaleSelected(-0.15)}
                aria-label="Perkecil"
              >
                <Minus size={15} strokeWidth={2.6} />
              </button>
              <button
                type="button"
                className="mini-pill-btn"
                onClick={() => handleScaleSelected(0.15)}
                aria-label="Perbesar"
              >
                <Plus size={15} strokeWidth={2.6} />
              </button>
              <button
                type="button"
                className="mini-pill-btn is-blue"
                onClick={() => {
                  setEditingWishOrnId(selectedOrnament.id);
                  setWishText(selectedOrnament.wish || '');
                }}
              >
                <MessageSquare size={14} strokeWidth={2.4} />
                <span>{selectedOrnament.wish ? 'Baca' : 'Pesan'}</span>
              </button>
              <button
                type="button"
                className="mini-pill-btn is-red"
                onClick={handleDeleteSelected}
                aria-label="Hapus"
              >
                <Trash2 size={14} strokeWidth={2.4} />
              </button>
              <span className="mini-pill-hint">Tahan & geser di pohon</span>
            </>
          ) : (
            <span className="mini-pill-hint">
              Oleh {selectedOrnament.placedByName}
              {selectedOrnament.wish ? ` · “${selectedOrnament.wish}”` : ''}
            </span>
          )}
        </div>
      )}

      {/* Compact Floating Card for Selected Gift */}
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

      {/* Sleek Collapsible Duolingo Bottom Dock */}
      <section className={`duo-bottom-dock ${dockCollapsed ? 'is-collapsed' : ''}`}>
        <button
          type="button"
          className="dock-collapse-handle"
          onClick={() => setDockCollapsed((v) => !v)}
          aria-label={dockCollapsed ? 'Buka panel' : 'Lipat panel'}
        >
          {dockCollapsed ? <ChevronUp size={16} strokeWidth={2.6} /> : <ChevronDown size={16} strokeWidth={2.6} />}
        </button>

        {!dockCollapsed && (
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
                  <span>Ketuk kado di bawah pohon untuk membaca ucapannya</span>
                </div>
                <button
                  id="btn-add-gift"
                  type="button"
                  className="duo-btn duo-btn-green duo-btn-sm"
                  disabled={isCompleted}
                  onClick={() => setGiftModalOpen(true)}
                >
                  <Plus size={15} strokeWidth={2.8} /> TAMBAH
                </button>
              </div>
            )}

            {activeTab === 'atmosphere' && (
              <div className="atmosphere-controls">
                {/* 360° Panoramic Environment Switcher (works anytime!) */}
                <div className="pano-strip">
                  {PANORAMAS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`duo-chip-btn ${panoramaId === p.id ? 'is-blue' : ''}`}
                      onClick={() => {
                        setLocalPanorama(p.id);
                        if (!isCompleted) {
                          updateThemeAtmosphere(groupCode, currentTheme.id, { panoramaId: p.id });
                        }
                      }}
                    >
                      <ImageIcon size={13} strokeWidth={2.3} /> {p.label}
                    </button>
                  ))}
                </div>

                {/* Multicolor / Warm / Ice / Theme Light Color Picker */}
                <div className="duo-mode-grid">
                  {(
                    [
                      { id: 'multicolor', label: 'Warna-Warni' },
                      { id: 'warm', label: 'Emas' },
                      { id: 'ice', label: 'Putih Es' },
                      { id: 'theme', label: 'Tema' },
                    ] as { id: LightPalette; label: string }[]
                  ).map((pal) => {
                    const activePal = themeProgress.lightPalette || 'multicolor';
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        disabled={isCompleted}
                        className={`duo-chip-btn ${activePal === pal.id ? 'is-gold' : ''}`}
                        onClick={() =>
                          updateThemeAtmosphere(groupCode, currentTheme.id, {
                            lightPalette: pal.id,
                          })
                        }
                      >
                        {pal.label}
                      </button>
                    );
                  })}
                </div>

                {/* Light animation modes */}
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
                    className={`duo-chip-btn ${musicPlaying ? 'is-blue' : ''}`}
                    onClick={() => setMusicModalOpen(true)}
                  >
                    <Music size={14} strokeWidth={2.4} /> Musik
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
                        ? `MENUNGGU ANGGOTA (${readyOnlineCount}/${onlineMembers.length})`
                        : `SUBMIT TEMA (${readyOnlineCount}/${onlineMembers.length})`
                      : 'SUBMIT TEMA & LANJUT'}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <nav className="duo-tabs" aria-label="Menu">
          <button
            type="button"
            className={`duo-tab ${activeTab === 'ornaments' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('ornaments');
              setDockCollapsed(false);
            }}
          >
            <Sparkles size={18} strokeWidth={2.3} />
            <span>HIAS</span>
          </button>
          <button
            type="button"
            className={`duo-tab ${activeTab === 'gifts' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('gifts');
              setDockCollapsed(false);
            }}
          >
            <Gift size={18} strokeWidth={2.3} />
            <span>KADO</span>
          </button>
          <button
            type="button"
            className={`duo-tab ${activeTab === 'atmosphere' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('atmosphere');
              setDockCollapsed(false);
            }}
          >
            <SlidersHorizontal size={18} strokeWidth={2.3} />
            <span>SUASANA</span>
          </button>
          <button
            type="button"
            className={`duo-tab ${activeTab === 'quests' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab('quests');
              setDockCollapsed(false);
            }}
          >
            <Trophy size={18} strokeWidth={2.3} />
            <span>MISI</span>
          </button>
        </nav>
      </section>

      {/* IMMERSIVE CHRISTMAS LETTER VIEWER (Opens like a real wax-sealed parchment letter!) */}
      {isSelectedLetter && selectedOrnament && !editingWishOrnId && !isDraggingOrn && (
        <div className="modal-backdrop" onClick={() => setSelectedOrnamentId(null)}>
          <div className="christmas-letter-card" onClick={(e) => e.stopPropagation()}>
            <div className="letter-wax-seal" aria-hidden="true">
              <Mail size={20} strokeWidth={2.2} />
            </div>
            <p className="letter-postmark">Surat Natal · {currentTheme.name}</p>
            <div className="letter-divider" />
            <p className="letter-body">
              {selectedOrnament.wish?.trim() || 'Surat ini belum diisi tulisan.'}
            </p>
            <p className="letter-signature">— {selectedOrnament.placedByName}</p>

            <div className="letter-footer">
              {!isCompleted && (
                <>
                  <button
                    type="button"
                    className="duo-chip-btn is-blue"
                    onClick={() => {
                      setEditingWishOrnId(selectedOrnament.id);
                      setWishText(selectedOrnament.wish || '');
                    }}
                  >
                    <Edit3 size={14} strokeWidth={2.3} /> Ubah Surat
                  </button>
                  <button
                    type="button"
                    className="duo-chip-btn is-red"
                    onClick={handleDeleteSelected}
                  >
                    <Trash2 size={14} strokeWidth={2.3} />
                  </button>
                </>
              )}
              <button
                type="button"
                className="duo-chip-btn"
                onClick={() => setSelectedOrnamentId(null)}
              >
                Tutup
              </button>
            </div>
            <p className="letter-drag-tip">Tip: Tahan & geser surat langsung di pohon untuk memindah</p>
          </div>
        </div>
      )}

      {/* IMMERSIVE POLAROID PHOTO LIGHTBOX (Opens crisp full photo when tapped!) */}
      {isSelectedPhoto && selectedOrnament && !editingWishOrnId && !isDraggingOrn && (
        <div className="modal-backdrop" onClick={() => setSelectedOrnamentId(null)}>
          <div className="polaroid-lightbox" onClick={(e) => e.stopPropagation()}>
            <div className="polaroid-frame-big">
              {selectedOrnament.photoData ? (
                <img
                  src={selectedOrnament.photoData}
                  alt="Foto Natal"
                  className="polaroid-img-big"
                />
              ) : (
                <div className="polaroid-empty">Belum ada foto</div>
              )}
              <div className="polaroid-caption-area">
                <p className="polaroid-caption-text">
                  {selectedOrnament.wish?.trim() || `Kenangan oleh ${selectedOrnament.placedByName}`}
                </p>
                <span className="polaroid-by">Dipasang oleh {selectedOrnament.placedByName}</span>
              </div>
            </div>

            <div className="polaroid-actions">
              {!isCompleted && (
                <>
                  <button
                    type="button"
                    className="duo-chip-btn"
                    onClick={() => handleScaleSelected(-0.15)}
                  >
                    <Minus size={14} strokeWidth={2.5} />
                  </button>
                  <button
                    type="button"
                    className="duo-chip-btn"
                    onClick={() => handleScaleSelected(0.15)}
                  >
                    <Plus size={14} strokeWidth={2.5} />
                  </button>
                  <button
                    type="button"
                    className="duo-chip-btn is-blue"
                    onClick={() => {
                      setEditingWishOrnId(selectedOrnament.id);
                      setWishText(selectedOrnament.wish || '');
                    }}
                  >
                    <Edit3 size={14} strokeWidth={2.3} /> Caption
                  </button>
                  <button
                    type="button"
                    className="duo-chip-btn is-red"
                    onClick={handleDeleteSelected}
                  >
                    <Trash2 size={14} strokeWidth={2.3} />
                  </button>
                </>
              )}
              <button
                type="button"
                className="duo-chip-btn"
                onClick={() => setSelectedOrnamentId(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Letter / Caption Editor Sheet */}
      {editingWishOrnId && (
        <div className="modal-backdrop" onClick={() => setEditingWishOrnId(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleSaveWish}>
              <h3 className="modal-title">Tulis Surat Natal</h3>
              <p className="modal-desc">
                Tulisan ini akan langsung terlihat di kartu surat yang menggantung di pohon 3D.
              </p>
              <textarea
                className="text-input textarea-input"
                rows={4}
                maxLength={160}
                placeholder="Tulis harapan atau pesan hangat untuk Natal ini..."
                value={wishText}
                onChange={(e) => setWishText(e.target.value)}
                autoFocus
              />
              <div className="modal-actions">
                <button
                  type="button"
                  className="duo-btn duo-btn-white"
                  onClick={() => setEditingWishOrnId(null)}
                >
                  BATAL
                </button>
                <button type="submit" className="duo-btn duo-btn-green">
                  SIMPAN SURAT
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* YouTube Christmas Music Picker Modal */}
      {musicModalOpen && (
        <div className="modal-backdrop" onClick={() => setMusicModalOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="path-header">
              <div>
                <p className="path-kicker">Musik Natal YouTube</p>
                <h3 className="modal-title">Pilih Lagu Suasana</h3>
              </div>
              <button
                type="button"
                className="duo-close-btn"
                onClick={() => setMusicModalOpen(false)}
                aria-label="Tutup"
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            </div>

            <div className="music-list">
              {YOUTUBE_CHRISTMAS_TRACKS.map((track) => {
                const isCurrent = activeTrackId === track.id && musicPlaying;
                return (
                  <button
                    key={track.id}
                    type="button"
                    className={`music-track-row ${isCurrent ? 'is-playing' : ''}`}
                    onClick={() => {
                      if (isCurrent) {
                        setMusicPlaying(false);
                      } else {
                        setActiveTrackId(track.id);
                        setMusicPlaying(true);
                      }
                    }}
                  >
                    <span className="music-play-icon">
                      {isCurrent ? <Pause size={16} strokeWidth={2.6} /> : <Play size={16} strokeWidth={2.6} />}
                    </span>
                    <div className="music-track-info">
                      <strong>{track.title}</strong>
                      <span>{track.vibe}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <form className="custom-yt-form" onSubmit={handlePlayCustomYoutube}>
              <label htmlFor="input-yt-url" className="field-label">
                Atau tempel link lagu Natal YouTube sendiri
              </label>
              <div className="custom-yt-row">
                <input
                  id="input-yt-url"
                  type="text"
                  className="text-input"
                  placeholder="https://youtu.be/..."
                  value={customYtInput}
                  onChange={(e) => setCustomYtInput(e.target.value)}
                />
                <button type="submit" className="duo-btn duo-btn-green duo-btn-sm">
                  PUTAR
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
                <button
                  type="button"
                  className="duo-btn duo-btn-white"
                  onClick={() => setGiftModalOpen(false)}
                >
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
