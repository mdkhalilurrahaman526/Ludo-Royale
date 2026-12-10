import { useId } from 'react';
import type { PlayerColor } from '../shared/ludoTypes.ts';

interface IconProps {
  className?: string;
}

function useSvgIds(prefix: string) {
  const uid = useId().replace(/:/g, '');
  return (name: string) => `${prefix}-${name}-${uid}`;
}

export function MenuIcon({ className = 'w-6 h-6' }: IconProps) {
  const id = useSvgIds('menu');
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id('gold')} x1="12" y1="14" x2="52" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <circle cx="15" cy="18" r="4" fill={`url(#${id('gold')})`} />
      <rect x="24" y="14.5" width="28" height="7" rx="3.5" fill={`url(#${id('gold')})`} />
      <circle cx="15" cy="32" r="4" fill={`url(#${id('gold')})`} />
      <rect x="24" y="28.5" width="28" height="7" rx="3.5" fill={`url(#${id('gold')})`} />
      <circle cx="15" cy="46" r="4" fill={`url(#${id('gold')})`} />
      <rect x="24" y="42.5" width="28" height="7" rx="3.5" fill={`url(#${id('gold')})`} />
    </svg>
  );
}

export function ComputerIcon({ className = 'w-12 h-12' }: IconProps) {
  const id = useSvgIds('comp');
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id('gold')} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={id('screen')} x1="12" y1="16" x2="52" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="55%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#091540" />
        </linearGradient>
      </defs>
      {/* Royal Mini Crown */}
      <path
        d="M22 15L25 8L32 12L39 8L42 15H22Z"
        fill={`url(#${id('gold')})`}
        stroke="#78350F"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Monitor Outer Gold Bezel */}
      <rect
        x="8"
        y="15"
        width="48"
        height="34"
        rx="8"
        fill={`url(#${id('gold')})`}
        stroke="#78350F"
        strokeWidth="1.8"
      />
      {/* Deep Sapphire Screen */}
      <rect x="12" y="19" width="40" height="26" rx="5" fill={`url(#${id('screen')})`} />
      {/* Screen Top Shine */}
      <path d="M14 21H50C44 25 22 26 14 29V21Z" fill="white" fillOpacity="0.14" />
      {/* Smart Bot Eyes & Smile */}
      <rect x="20" y="27" width="7" height="8" rx="3.5" fill="#7DD3FC" />
      <rect x="37" y="27" width="7" height="8" rx="3.5" fill="#7DD3FC" />
      <circle cx="22.5" cy="29.5" r="1.5" fill="#FFFFFF" />
      <circle cx="39.5" cy="29.5" r="1.5" fill="#FFFFFF" />
      <path d="M26 39C28.5 41.2 35.5 41.2 38 39" stroke="#FDE047" strokeWidth="2.4" strokeLinecap="round" />
      {/* Pedestal Stand */}
      <path d="M27 49H37L39 55H25L27 49Z" fill={`url(#${id('gold')})`} stroke="#78350F" strokeWidth="1.4" />
      <rect x="20" y="54" width="24" height="4.5" rx="2.2" fill={`url(#${id('gold')})`} stroke="#78350F" strokeWidth="1.4" />
    </svg>
  );
}

export function PassNPlayIcon({ className = 'w-12 h-12' }: IconProps) {
  const id = useSvgIds('pnp');
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id('gold')} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={id('emerald')} x1="10" y1="14" x2="36" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="55%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#065F46" />
        </linearGradient>
        <linearGradient id={id('crimson')} x1="30" y1="14" x2="54" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCA5A5" />
          <stop offset="55%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#991B1B" />
        </linearGradient>
      </defs>
      {/* Golden Board Pedestal */}
      <ellipse cx="32" cy="51" rx="23" ry="6.5" fill={`url(#${id('gold')})`} stroke="#78350F" strokeWidth="1.8" />
      <ellipse cx="32" cy="50" rx="18" ry="4" fill="#0F2A6B" />
      {/* Left Player Pawn (Emerald) */}
      <circle cx="22" cy="21" r="7.5" fill={`url(#${id('emerald')})`} stroke={`url(#${id('gold')})`} strokeWidth="2" />
      <circle cx="19.8" cy="18.5" r="2.2" fill="white" fillOpacity="0.65" />
      <path
        d="M13 48L17.5 29.5H26.5L31 48C26 49.5 18 49.5 13 48Z"
        fill={`url(#${id('emerald')})`}
        stroke={`url(#${id('gold')})`}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Right Player Pawn (Crimson) */}
      <circle cx="42" cy="21" r="7.5" fill={`url(#${id('crimson')})`} stroke={`url(#${id('gold')})`} strokeWidth="2" />
      <circle cx="39.8" cy="18.5" r="2.2" fill="white" fillOpacity="0.65" />
      <path
        d="M33 48L37.5 29.5H46.5L51 48C46 49.5 38 49.5 33 48Z"
        fill={`url(#${id('crimson')})`}
        stroke={`url(#${id('gold')})`}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Pass Arc Arrows */}
      <path d="M25 11C29 7.5 35 7.5 39 11" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M36.5 11.5H40V8" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function OnlineRoomIcon({ className = 'w-12 h-12' }: IconProps) {
  const id = useSvgIds('online');
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id('gold')} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <radialGradient id={id('globe')} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="50%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#091540" />
        </radialGradient>
      </defs>
      {/* Signal Arcs */}
      <path d="M16 14C25 6.5 39 6.5 48 14" stroke="#FEF08A" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M22 19C28 14.5 36 14.5 42 19" stroke="#7DD3FC" strokeWidth="2.4" strokeLinecap="round" />
      {/* Royal Globe */}
      <circle cx="32" cy="36" r="19" fill={`url(#${id('globe')})`} stroke={`url(#${id('gold')})`} strokeWidth="2.6" />
      {/* Latitude & Longitude */}
      <ellipse cx="32" cy="36" rx="9" ry="19" stroke="#FDE047" strokeWidth="1.6" strokeOpacity="0.85" />
      <path d="M13.5 36H50.5" stroke="#FDE047" strokeWidth="1.6" strokeOpacity="0.85" />
      <path d="M16.5 27.5C24 30 40 30 47.5 27.5" stroke="#FDE047" strokeWidth="1.3" strokeOpacity="0.65" />
      <path d="M16.5 44.5C24 42 40 42 47.5 44.5" stroke="#FDE047" strokeWidth="1.3" strokeOpacity="0.65" />
      {/* Specular Shine */}
      <circle cx="24" cy="27" r="4" fill="white" fillOpacity="0.28" />
    </svg>
  );
}

export function CreateRoomIcon({ className = 'w-11 h-11' }: IconProps) {
  const id = useSvgIds('create');
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id('gold')} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={id('shield')} x1="12" y1="10" x2="46" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#091540" />
        </linearGradient>
      </defs>
      {/* Royal Crest */}
      <path
        d="M30 8L50 15V31C50 43.5 41 52.5 30 56C19 52.5 10 43.5 10 31V15L30 8Z"
        fill={`url(#${id('shield')})`}
        stroke={`url(#${id('gold')})`}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Key / Room Emblem */}
      <circle cx="27" cy="28" r="6" stroke={`url(#${id('gold')})`} strokeWidth="2.8" />
      <path d="M27 34V43M27 39H32" stroke={`url(#${id('gold')})`} strokeWidth="2.8" strokeLinecap="round" />
      {/* Emerald Plus Badge */}
      <circle cx="46" cy="46" r="10.5" fill="#10B981" stroke="#FEF08A" strokeWidth="2.2" />
      <path d="M46 41V51M41 46H51" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

export function JoinRoomIcon({ className = 'w-11 h-11' }: IconProps) {
  const id = useSvgIds('join');
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id('gold')} x1="12" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={id('door')} x1="24" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="60%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#091540" />
        </linearGradient>
      </defs>
      {/* Royal Portal Arch */}
      <rect
        x="24"
        y="10"
        width="30"
        height="44"
        rx="7"
        fill={`url(#${id('door')})`}
        stroke={`url(#${id('gold')})`}
        strokeWidth="2.8"
      />
      <circle cx="47" cy="32" r="2.6" fill="#FDE047" />
      {/* Glowing Enter Arrow */}
      <path
        d="M8 32H34M26 23L35 32L26 41"
        stroke="#34D399"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 32H34M26 23L35 32L26 41"
        stroke="#FEF08A"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SettingsIcon({ className = 'w-7 h-7' }: IconProps) {
  const id = useSvgIds('set');
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id('gold')} x1="10" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path
        d="M27.6 8.5C28.1 6.4 30.1 5 32.3 5.1C34.4 5 36.2 6.4 36.7 8.5L37.4 11.4C39 11.9 40.5 12.6 41.9 13.5L44.5 12.1C46.4 11 48.8 11.4 50.2 13.1C51.6 14.8 51.7 17.2 50.4 19L48.7 21.4C49.5 22.8 50.1 24.3 50.5 25.9L53.4 26.7C55.5 27.3 56.9 29.2 56.9 31.4C56.9 33.6 55.5 35.5 53.4 36.1L50.5 36.9C50.1 38.5 49.5 40 48.7 41.4L50.4 43.8C51.7 45.6 51.6 48 50.2 49.7C48.8 51.4 46.4 51.8 44.5 50.7L41.9 49.3C40.5 50.2 39 50.9 37.4 51.4L36.7 54.3C36.2 56.4 34.3 57.8 32.1 57.8C29.9 57.8 28 56.4 27.5 54.3L26.8 51.4C25.2 50.9 23.7 50.2 22.3 49.3L19.7 50.7C17.8 51.8 15.4 51.4 14 49.7C12.6 48 12.5 45.6 13.8 43.8L15.5 41.4C14.7 40 14.1 38.5 13.7 36.9L10.8 36.1C8.7 35.5 7.3 33.6 7.3 31.4C7.3 29.2 8.7 27.3 10.8 26.7L13.7 25.9C14.1 24.3 14.7 22.8 15.5 21.4L13.8 19C12.5 17.2 12.6 14.8 14 13.1C15.4 11.4 17.8 11 19.7 12.1L22.3 13.5C23.7 12.6 25.2 11.9 26.8 11.4L27.6 8.5Z"
        fill={`url(#${id('gold')})`}
        stroke="#78350F"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="32.1" cy="31.4" r="10.5" fill="#1E3A8A" stroke="#FEF08A" strokeWidth="2.2" />
      <circle cx="32.1" cy="31.4" r="4.5" fill="#7DD3FC" />
    </svg>
  );
}

export function SoundIcon({ className = 'w-7 h-7', muted = false }: IconProps & { muted?: boolean }) {
  const id = useSvgIds('snd');
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id('gold')} x1="10" y1="12" x2="40" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path
        d="M12 24H21L35 12V52L21 40H12C9.8 40 8 38.2 8 36V28C8 25.8 9.8 24 12 24Z"
        fill={`url(#${id('gold')})`}
        stroke="#78350F"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {!muted && (
        <>
          <path d="M42 23.5C45.5 27.5 45.5 36.5 42 40.5" stroke="#7DD3FC" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M49 17.5C55 24.5 55 39.5 49 46.5" stroke="#FEF08A" strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function MusicIcon({ className = 'w-7 h-7' }: IconProps) {
  const id = useSvgIds('mus');
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id('gold')} x1="14" y1="10" x2="50" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      {/* Stem & Beam */}
      <path
        d="M25 44V16L51 11V39"
        stroke={`url(#${id('gold')})`}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M25 23L51 18" stroke="#7DD3FC" strokeWidth="2.8" strokeLinecap="round" />
      {/* Note Heads */}
      <ellipse cx="19" cy="46" rx="8.5" ry="6.5" transform="rotate(-15 19 46)" fill={`url(#${id('gold')})`} stroke="#78350F" strokeWidth="1.8" />
      <ellipse cx="45" cy="41" rx="8.5" ry="6.5" transform="rotate(-15 45 41)" fill={`url(#${id('gold')})`} stroke="#78350F" strokeWidth="1.8" />
      <circle cx="16.5" cy="44" r="2" fill="#FFFFFF" fillOpacity="0.7" />
      <circle cx="42.5" cy="39" r="2" fill="#FFFFFF" fillOpacity="0.7" />
    </svg>
  );
}

export function BackIcon({ className = 'w-6 h-6' }: IconProps) {
  const id = useSvgIds('back');
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id('gold')} x1="10" y1="12" x2="54" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path
        d="M32 13L11 32L32 51V39H52V25H32V13Z"
        fill={`url(#${id('gold')})`}
        stroke="#78350F"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M30 20L17 32L30 44" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HomeIcon({ className = 'w-5 h-5' }: IconProps) {
  const id = useSvgIds('home');
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id('gold')} x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path
        d="M14 29V52C14 53.7 15.3 55 17 55H47C48.7 55 50 53.7 50 52V29L32 14L14 29Z"
        fill="#1D4ED8"
        stroke={`url(#${id('gold')})`}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d="M8 31L32 10L56 31"
        stroke={`url(#${id('gold')})`}
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M26 55V39C26 35.7 28.7 33 32 33C35.3 33 38 35.7 38 39V55" fill={`url(#${id('gold')})`} />
    </svg>
  );
}

export function ShareIcon({ className = 'w-5 h-5' }: IconProps) {
  const id = useSvgIds('shr');
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id('gold')} x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <path d="M20 32L44 17M20 32L44 47" stroke={`url(#${id('gold')})`} strokeWidth="5.5" strokeLinecap="round" />
      <circle cx="18" cy="32" r="9.5" fill="#0EA5E9" stroke={`url(#${id('gold')})`} strokeWidth="3" />
      <circle cx="46" cy="16" r="9.5" fill="#0EA5E9" stroke={`url(#${id('gold')})`} strokeWidth="3" />
      <circle cx="46" cy="48" r="9.5" fill="#0EA5E9" stroke={`url(#${id('gold')})`} strokeWidth="3" />
      <circle cx="15.5" cy="29.5" r="2.5" fill="white" fillOpacity="0.7" />
      <circle cx="43.5" cy="13.5" r="2.5" fill="white" fillOpacity="0.7" />
      <circle cx="43.5" cy="45.5" r="2.5" fill="white" fillOpacity="0.7" />
    </svg>
  );
}

export function CopyCodeIcon({ className = 'w-5 h-5' }: IconProps) {
  const id = useSvgIds('copy');
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id('gold')} x1="12" y1="8" x2="54" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      {/* Back tablet */}
      <rect x="20" y="9" width="32" height="38" rx="6" fill="#1E3A8A" stroke={`url(#${id('gold')})`} strokeWidth="2.5" />
      {/* Front tablet */}
      <rect x="12" y="17" width="32" height="38" rx="6" fill="#0F2A6B" stroke={`url(#${id('gold')})`} strokeWidth="2.8" />
      <path d="M20 29H36M20 36H36M20 43H30" stroke="#7DD3FC" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function VictoryTrophyIcon({ className = 'w-28 h-28' }: IconProps) {
  const id = useSvgIds('trp');
  return (
    <svg viewBox="0 0 96 96" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id('gold')} x1="18" y1="10" x2="78" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="35%" stopColor="#FACC15" />
          <stop offset="75%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id={id('shine')} x1="30" y1="16" x2="64" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Curved Handles */}
      <path
        d="M27 20H16C13.5 20 12 22.5 12.5 25.5C14 35.5 20.5 42 29 44"
        stroke={`url(#${id('gold')})`}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M69 20H80C82.5 20 84 22.5 83.5 25.5C82 35.5 75.5 42 67 44"
        stroke={`url(#${id('gold')})`}
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* Main Cup */}
      <path
        d="M25 14H71V30C71 44.5 60.5 55 48 55C35.5 55 25 44.5 25 30V14Z"
        fill={`url(#${id('gold')})`}
        stroke="#78350F"
        strokeWidth="2.2"
      />
      <path d="M29 17H45C40 30 37 42 35 49C30.5 44 29 36 29 17Z" fill={`url(#${id('shine')})`} />
      {/* Rim */}
      <rect x="22" y="10" width="52" height="6" rx="3" fill="#FEF08A" stroke="#92400E" strokeWidth="1.8" />
      {/* Center Star Jewel */}
      <path
        d="M48 23L51 29.2L57.8 30.2L52.9 35L54 41.8L48 38.6L42 41.8L43.1 35L38.2 30.2L45 29.2L48 23Z"
        fill="#FFFFFF"
        stroke="#B45309"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Stem & Pedestal */}
      <rect x="43" y="54" width="10" height="14" fill={`url(#${id('gold')})`} stroke="#78350F" strokeWidth="1.8" />
      <ellipse cx="48" cy="68" rx="14" ry="4" fill="#FEF08A" stroke="#78350F" strokeWidth="1.8" />
      <path
        d="M28 71H68L72 82H24L28 71Z"
        fill="#1E3A8A"
        stroke={`url(#${id('gold')})`}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect x="36" y="74.5" width="24" height="4" rx="2" fill="#FACC15" />
    </svg>
  );
}

export function DiceCubeGraphic({ className = 'w-full h-full' }: IconProps) {
  const id = useSvgIds('dice');
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id('top')} x1="12" y1="6" x2="52" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id={id('left')} x1="10" y1="22" x2="32" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F1F5F9" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id={id('right')} x1="32" y1="22" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
      </defs>
      {/* Top Face (5) */}
      <path d="M32 6L55 19.5L32 33L9 19.5L32 6Z" fill={`url(#${id('top')})`} stroke="#94A3B8" strokeWidth="1.4" strokeLinejoin="round" />
      {/* Left Face (3) */}
      <path d="M9 19.5L32 33V58L9 44.5V19.5Z" fill={`url(#${id('left')})`} stroke="#94A3B8" strokeWidth="1.4" strokeLinejoin="round" />
      {/* Right Face (2) */}
      <path d="M55 19.5L32 33V58L55 44.5V19.5Z" fill={`url(#${id('right')})`} stroke="#64748B" strokeWidth="1.4" strokeLinejoin="round" />
      {/* Pips on Top */}
      <ellipse cx="32" cy="19.5" rx="3.4" ry="2.2" fill="#0F172A" />
      <ellipse cx="22.5" cy="19.5" rx="2.9" ry="1.8" fill="#0F172A" />
      <ellipse cx="41.5" cy="19.5" rx="2.9" ry="1.8" fill="#0F172A" />
      <ellipse cx="32" cy="13.5" rx="2.9" ry="1.8" fill="#0F172A" />
      <ellipse cx="32" cy="25.5" rx="2.9" ry="1.8" fill="#0F172A" />
      {/* Pips on Left */}
      <ellipse cx="15" cy="29" rx="2.3" ry="3.1" transform="rotate(-24 15 29)" fill="#0F172A" />
      <ellipse cx="20.5" cy="38.5" rx="2.3" ry="3.1" transform="rotate(-24 20.5 38.5)" fill="#0F172A" />
      <ellipse cx="26" cy="48" rx="2.3" ry="3.1" transform="rotate(-24 26 48)" fill="#0F172A" />
      {/* Pips on Right */}
      <ellipse cx="40" cy="43.5" rx="2.3" ry="3.1" transform="rotate(24 40 43.5)" fill="#0F172A" />
      <ellipse cx="47.5" cy="33.5" rx="2.3" ry="3.1" transform="rotate(24 47.5 33.5)" fill="#0F172A" />
    </svg>
  );
}

const TOKEN_PALETTE: Record<
  PlayerColor,
  { highlight: string; main: string; deep: string; rim: string; stroke: string }
> = {
  red: {
    highlight: '#FCA5A5',
    main: '#EF4444',
    deep: '#991B1B',
    rim: '#FECACA',
    stroke: '#450A0A',
  },
  green: {
    highlight: '#86EFAC',
    main: '#16A34A',
    deep: '#14532D',
    rim: '#BBF7D0',
    stroke: '#052E16',
  },
  yellow: {
    highlight: '#FEF9C3',
    main: '#FACC15',
    deep: '#A16207',
    rim: '#FEF08A',
    stroke: '#422006',
  },
  blue: {
    highlight: '#7DD3FC',
    main: '#2563EB',
    deep: '#1E3A8A',
    rim: '#BAE6FD',
    stroke: '#0F172A',
  },
};

export function LudoTokenSvg({
  color,
  className = 'w-full h-full',
}: {
  color: PlayerColor;
  className?: string;
}) {
  const id = useSvgIds(`tkn-${color}`);
  const p = TOKEN_PALETTE[color];
  return (
    <svg viewBox="0 0 64 84" className={className} fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={id('head')} cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="28%" stopColor={p.highlight} />
          <stop offset="70%" stopColor={p.main} />
          <stop offset="100%" stopColor={p.deep} />
        </radialGradient>
        <linearGradient id={id('body')} x1="14" y1="32" x2="50" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.highlight} />
          <stop offset="48%" stopColor={p.main} />
          <stop offset="100%" stopColor={p.deep} />
        </linearGradient>
      </defs>

      {/* Subtle Ground Shadow */}
      <ellipse cx="32" cy="76" rx="22" ry="5" fill="#020617" fillOpacity="0.34" />

      {/* Outer Beveled Base Disk */}
      <ellipse cx="32" cy="71" rx="22" ry="7.2" fill={p.deep} stroke={p.stroke} strokeWidth="2.2" />
      <ellipse cx="32" cy="68.5" rx="20" ry="6" fill={`url(#${id('body')})`} stroke={p.rim} strokeWidth="1.2" />

      {/* Flared Pawn Cone */}
      <path
        d="M23.5 36.5H40.5L48.5 67.5C43 70.8 21 70.8 15.5 67.5L23.5 36.5Z"
        fill={`url(#${id('body')})`}
        stroke={p.stroke}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Specular Sheen on Cone */}
      <path d="M25.5 40L20.5 65C22.5 65.8 25 66.2 27 66.4L29 40H25.5Z" fill="#FFFFFF" fillOpacity="0.32" />

      {/* Neck Collar Ring */}
      <rect x="20" y="31.5" width="24" height="6.2" rx="3.1" fill={`url(#${id('body')})`} stroke={p.stroke} strokeWidth="2" />

      {/* Glossy Crystal Crown Sphere Head */}
      <circle cx="32" cy="19.5" r="14.5" fill={`url(#${id('head')})`} stroke={p.stroke} strokeWidth="2.2" />
      {/* Gloss Window Highlight */}
      <ellipse cx="26.5" cy="13.5" rx="4.5" ry="2.8" transform="rotate(-25 26.5 13.5)" fill="#FFFFFF" fillOpacity="0.8" />
    </svg>
  );
}
