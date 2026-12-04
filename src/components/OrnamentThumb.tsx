import React from 'react';
import type { OrnamentKind } from '../types';

interface OrnamentThumbProps {
  kind: OrnamentKind;
  color: string;
  accentColor?: string;
}

/**
 * Clean vector miniature previews for each 3D ornament type.
 * Replaces raw OS emojis with cohesive, studio-crafted thumbnails.
 */
export const OrnamentThumb: React.FC<OrnamentThumbProps> = ({
  kind,
  color,
  accentColor = '#E6D3A3',
}) => {
  const gradId = `g_${kind}_${color.replace('#', '')}`;

  return (
    <svg
      viewBox="0 0 40 40"
      width="34"
      height="34"
      fill="none"
      aria-hidden="true"
      className="orn-thumb-svg"
    >
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="45%" stopColor={color} />
          <stop offset="100%" stopColor="#090D0C" stopOpacity="0.45" />
        </radialGradient>
      </defs>

      {kind === 'bauble' && (
        <g>
          <path d="M20 5v4" stroke={accentColor} strokeWidth="1.6" strokeLinecap="round" />
          <rect x="16.5" y="8.5" width="7" height="3.5" rx="1.2" fill={accentColor} />
          <circle cx="20" cy="23" r="11.5" fill={color} />
          <circle cx="20" cy="23" r="11.5" fill={`url(#${gradId})`} />
          <ellipse cx="15.8" cy="18.2" rx="2.6" ry="1.6" transform="rotate(-32 15.8 18.2)" fill="#FFFFFF" fillOpacity="0.55" />
        </g>
      )}

      {kind === 'bell' && (
        <g>
          <circle cx="20" cy="8" r="2.2" stroke={accentColor} strokeWidth="1.6" />
          <path
            d="M12 26.5c0-1.5 1.8-3 2.4-7.2.6-4.2 2.4-7.3 5.6-7.3s5 3.1 5.6 7.3c.6 4.2 2.4 5.7 2.4 7.2 0 1.2-1 2-2.2 2H14.2c-1.2 0-2.2-.8-2.2-2Z"
            fill={color}
          />
          <circle cx="20" cy="30.5" r="2.6" fill={accentColor} />
          <path d="M16.5 14.5c.8-1 2-1.5 3.5-1.5" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )}

      {kind === 'bow' && (
        <g>
          <path d="M18 21L13 33l4.5-1.5L20 23" fill={color} opacity="0.88" />
          <path d="M22 21l5 12-4.5-1.5L20 23" fill={color} opacity="0.88" />
          <path d="M20 18c-3.5-5.5-11-6-11-1s7.5 4.5 11 1Z" fill={color} />
          <path d="M20 18c3.5-5.5 11-6 11-1s-7.5 4.5-11 1Z" fill={color} />
          <circle cx="20" cy="18.5" r="3" fill={accentColor} />
        </g>
      )}

      {kind === 'candy_cane' && (
        <g>
          <path
            d="M23 33V14.5a5 5 0 0 0-10 0v2"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M23 30v-3M23 24v-3M23 18v-3M19.5 10.2l-2.8 1.6M13.3 14.5v2"
            stroke={accentColor}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </g>
      )}

      {kind === 'gingerbread' && (
        <g>
          <circle cx="20" cy="11.5" r="4.5" fill={color} />
          <path
            d="M11 18.5h18M16.5 17h7v8.5l2.8 6.5M16.5 25.5L13.7 32"
            stroke={color}
            strokeWidth="4.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18.5" cy="10.8" r="0.9" fill={accentColor} />
          <circle cx="21.5" cy="10.8" r="0.9" fill={accentColor} />
          <circle cx="20" cy="20" r="1.1" fill={accentColor} />
          <circle cx="20" cy="23.5" r="1.1" fill={accentColor} />
        </g>
      )}

      {kind === 'snowflake' && (
        <g stroke={color} strokeWidth="2" strokeLinecap="round">
          <path d="M20 7v26M8.7 13.5l22.6 13M31.3 13.5l-22.6 13" />
          <path d="M17.5 10l2.5 2.5L22.5 10M17.5 30l2.5-2.5 2.5 2.5" strokeWidth="1.5" />
          <circle cx="20" cy="20" r="2.8" fill={accentColor} stroke="none" />
        </g>
      )}

      {kind === 'star_mini' && (
        <path
          d="M20 6.5l3.6 8.3 9 .8-6.8 6 2 8.9L20 25.8l-7.8 4.7 2-8.9-6.8-6 9-.8L20 6.5Z"
          fill={color}
          stroke={accentColor}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )}

      {kind === 'lantern' && (
        <g>
          <path d="M16 9h8l2.5 4h-13L16 9Z" fill={color} />
          <rect x="13.5" y="13" width="13" height="16" rx="2" fill={accentColor} fillOpacity="0.9" stroke={color} strokeWidth="1.8" />
          <rect x="12" y="29" width="16" height="3" rx="1.2" fill={color} />
          <ellipse cx="20" cy="21" rx="2.5" ry="4" fill="#FFFFFF" fillOpacity="0.7" />
        </g>
      )}

      {kind === 'pinecone' && (
        <g>
          <ellipse cx="20" cy="22" rx="8.5" ry="11" fill={color} />
          <path
            d="M14 17l6 3.5 6-3.5M12.5 22l7.5 4 7.5-4M14.5 27l5.5 3 5.5-3"
            stroke={accentColor}
            strokeOpacity="0.55"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M20 8v4" stroke={accentColor} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {kind === 'stocking' && (
        <g>
          <path
            d="M16 11h9v11.5c0 2.5-1.2 4.5-3.4 5.8l-4.2 2.4c-2 1.1-4.6.4-5.7-1.6-1.1-2-.4-4.5 1.5-5.6L16 22V11Z"
            fill={color}
          />
          <rect x="14.5" y="8.5" width="12" height="4.5" rx="2" fill={accentColor} />
        </g>
      )}

      {kind === 'moon_mini' && (
        <path
          d="M25.5 28.5A11 11 0 0 1 15 9.8a11.2 11.2 0 1 0 13.5 18.2c-1 .3-2 .5-3 .5Z"
          fill={color}
        />
      )}

      {kind === 'wish_tag' && (
        <g>
          <path d="M20 5v4" stroke={accentColor} strokeWidth="1.5" strokeLinecap="round" />
          <rect x="11.5" y="9" width="17" height="22" rx="2.5" fill={color} stroke={accentColor} strokeWidth="1.4" />
          <path d="M15 16h10M15 20h7" stroke="#6B5E4A" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="20" cy="25.8" r="2.3" fill={accentColor} />
        </g>
      )}

      {kind === 'photo_frame' && (
        <g>
          <path d="M20 5v4" stroke={accentColor} strokeWidth="1.5" strokeLinecap="round" />
          <rect x="10" y="9" width="20" height="24" rx="2" fill="#F8F5EE" />
          <rect x="12.5" y="11.5" width="15" height="14.5" rx="1" fill="#1D4035" />
          <circle cx="17" cy="16" r="2" fill={accentColor} />
          <path d="M13 24.5l4.5-4.5 3.2 2.8 2.5-2.2 3.8 3.9H13Z" fill="#3C735F" />
        </g>
      )}
    </svg>
  );
};
