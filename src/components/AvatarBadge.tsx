import { useState } from 'react';
import { Compass, Crown, Feather, Shield } from 'lucide-react';
import { AVATAR_OPTIONS } from '../shared/catalog.ts';

interface AvatarBadgeProps {
  avatarId: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg';
  ringColor?: string;
}

export function AvatarBadge({ avatarId, name, size = 'md', ringColor }: AvatarBadgeProps) {
  const [imgError, setImgError] = useState(false);
  const avatar = AVATAR_OPTIONS.find((a) => a.id === avatarId) ?? AVATAR_OPTIONS[0];

  const sizeClass =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-16 h-16' : 'w-11 h-11';

  const iconSize = size === 'sm' ? 18 : size === 'lg' ? 28 : 22;

  const renderFallbackSvg = () => {
    switch (avatar.svgKind) {
      case 'crown':
        return <Crown size={iconSize} className="text-amber-400" />;
      case 'stag':
        return <Shield size={iconSize} className="text-emerald-400" />;
      case 'owl':
        return <Feather size={iconSize} className="text-indigo-400" />;
      case 'compass':
        return <Compass size={iconSize} className="text-rose-400" />;
      default:
        return <Crown size={iconSize} className="text-amber-400" />;
    }
  };

  return (
    <div
      className={`${sizeClass} relative rounded-full overflow-hidden shrink-0 bg-blue-950/70 flex items-center justify-center select-none`}
      style={ringColor ? { boxShadow: `0 0 0 2px ${ringColor}` } : undefined}
      title={name || avatar.name}
    >
      {avatar.imageUrl && !imgError ? (
        <img
          src={avatar.imageUrl}
          alt={name || avatar.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={`w-full h-full ${
            avatar.imageUrl.includes('/assets/game/') ? 'object-contain' : 'object-cover rounded-full border border-amber-400/60'
          }`}
        />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center"
          style={{ background: `radial-gradient(circle at 30% 30%, ${avatar.accent}33, #0f172a)` }}
        >
          {renderFallbackSvg()}
        </div>
      )}
    </div>
  );
}
