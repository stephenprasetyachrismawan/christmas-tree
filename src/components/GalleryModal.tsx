import React from 'react';
import { Check, Lock, Star, X } from 'lucide-react';
import { THEMES } from '../data/themes';
import type { GroupData } from '../types';

interface GalleryModalProps {
  group: GroupData;
  viewingThemeId: string;
  onSelectTheme: (themeId: string) => void;
  onClose: () => void;
}

const NODE_OFFSETS = [0, -52, 46, -42, 0];

export const GalleryModal: React.FC<GalleryModalProps> = ({
  group,
  viewingThemeId,
  onSelectTheme,
  onClose,
}) => {
  const activeIdx = group.meta.currentThemeIndex || 0;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet path-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="path-header">
          <div>
            <p className="path-kicker">{group.meta.groupName}</p>
            <h3 className="modal-title">Peta Tema Pohon</h3>
          </div>
          <button type="button" className="duo-close-btn" onClick={onClose} aria-label="Tutup">
            <X size={18} strokeWidth={2.5} />
          </button>
        </div>

        <div className="duo-path-container">
          {THEMES.map((theme, idx) => {
            const progress = group.themes?.[theme.id];
            const isCompleted = progress?.status === 'completed';
            const isCurrent = theme.index === activeIdx && !isCompleted;
            const isLocked = theme.index > activeIdx && !progress;
            const isViewing = viewingThemeId === theme.id;
            const ornCount = Object.keys(progress?.ornaments || {}).length;
            const offset = NODE_OFFSETS[idx % NODE_OFFSETS.length];

            return (
              <div
                key={theme.id}
                className="duo-path-step"
                style={{ transform: `translateX(${offset}px)` }}
              >
                {isCurrent && <div className="duo-callout-bubble">TEMA AKTIF</div>}

                <button
                  type="button"
                  disabled={isLocked}
                  className={`duo-path-node ${
                    isCompleted
                      ? 'is-completed'
                      : isCurrent
                      ? 'is-current'
                      : 'is-locked'
                  } ${isViewing ? 'is-viewing' : ''}`}
                  onClick={() => {
                    onSelectTheme(theme.id);
                    onClose();
                  }}
                >
                  {isLocked ? (
                    <Lock size={24} strokeWidth={2.4} />
                  ) : isCompleted ? (
                    <Check size={28} strokeWidth={3} />
                  ) : (
                    <Star size={26} strokeWidth={2.4} fill="currentColor" />
                  )}
                </button>

                <div className="duo-path-label">
                  <strong>{theme.name}</strong>
                  <span>
                    {isLocked
                      ? `Tema ${idx + 1} · Terkunci`
                      : isCompleted
                      ? `Selesai · ${ornCount} ornamen`
                      : `Tema ${idx + 1} · ${ornCount} ornamen`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
