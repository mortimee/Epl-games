import React from 'react';
import { Club } from '../types/football';

interface ClubCrestProps {
  club: Club;
  size?: number;
  className?: string;
}

export const ClubCrest: React.FC<ClubCrestProps> = ({ club, size = 36, className = '' }) => {
  const isLightPrimary =
    club.primaryColor.toUpperCase() === '#F8FAFC' ||
    club.primaryColor.toUpperCase() === '#F1F5F9' ||
    club.primaryColor.toUpperCase() === '#FFFFFF' ||
    club.primaryColor.toUpperCase() === '#FDB913';

  const textColor = isLightPrimary ? '#0f172a' : '#f8fafc';
  const strokeColor = isLightPrimary ? club.secondaryColor : club.accentColor || '#e2e8f0';

  const renderShape = () => {
    switch (club.crestMotif) {
      case 'circle':
        return (
          <>
            <circle cx="24" cy="24" r="20" fill={club.primaryColor} stroke={strokeColor} strokeWidth="2.5" />
            <circle cx="24" cy="24" r="15.5" fill="none" stroke={club.secondaryColor} strokeWidth="1.2" opacity="0.65" />
          </>
        );
      case 'hexagon':
        return (
          <>
            <polygon
              points="24,3 42,13.5 42,34.5 24,45 6,34.5 6,13.5"
              fill={club.primaryColor}
              stroke={strokeColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <polygon
              points="24,8 37.5,16 37.5,32 24,40 10.5,32 10.5,16"
              fill="none"
              stroke={club.secondaryColor}
              strokeWidth="1.1"
              opacity="0.55"
            />
          </>
        );
      case 'diamond':
        return (
          <>
            <path
              d="M24 3 L42 24 L24 45 L6 24 Z"
              fill={club.primaryColor}
              stroke={strokeColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M24 8.5 L36.5 24 L24 39.5 L11.5 24 Z"
              fill="none"
              stroke={club.secondaryColor}
              strokeWidth="1.1"
              opacity="0.5"
            />
          </>
        );
      case 'banner':
        return (
          <>
            <path
              d="M8 6 H40 V28 C40 36 31 41.5 24 44 C17 41.5 8 36 8 28 Z"
              fill={club.primaryColor}
              stroke={strokeColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <rect x="8" y="6" width="32" height="7" fill={club.secondaryColor} opacity="0.25" />
          </>
        );
      case 'shield':
      default:
        return (
          <>
            <path
              d="M24 3 L40 9 V24 C40 34.5 32.5 41 24 45 C15.5 41 8 34.5 8 24 V9 Z"
              fill={club.primaryColor}
              stroke={strokeColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path
              d="M24 7.5 L35.5 12 V23.5 C35.5 31.5 30 36.8 24 40 C18 36.8 12.5 31.5 12.5 23.5 V12 Z"
              fill="none"
              stroke={club.secondaryColor}
              strokeWidth="1.1"
              opacity="0.55"
            />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={`shrink-0 ${className}`}
      aria-label={`${club.name} crest`}
    >
      {renderShape()}
      <text
        x="24"
        y="28"
        textAnchor="middle"
        fill={textColor}
        fontSize="11.5"
        fontWeight="700"
        fontFamily="Barlow Condensed, system-ui, sans-serif"
        letterSpacing="0.8"
      >
        {club.code}
      </text>
    </svg>
  );
};
