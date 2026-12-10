import type { PlayerColor } from './ludoTypes.ts';

export const GAME_ASSETS = {
  background: '/assets/game/backgrounds/main_background.png',
  logo: '/assets/game/logo/app_logo.png',
  icons: {
    computer: '/assets/game/icons/computer.png',
    passNPlay: '/assets/game/icons/pass_n_play.png',
    onlineRoom: '/assets/game/icons/online_room.png',
    createRoom: '/assets/game/icons/create_room.png',
    joinRoom: '/assets/game/icons/join_room.png',
    settings: '/assets/game/icons/settings.png',
    sound: '/assets/game/icons/sound.png',
    music: '/assets/game/icons/music.png',
    back: '/assets/game/icons/back.png',
    home: '/assets/game/icons/home.png',
    share: '/assets/game/icons/share.png',
    copyCode: '/assets/game/icons/copy_code.png',
  },
  tokens: {
    red: '/assets/game/tokens/red_token.png',
    green: '/assets/game/tokens/green_token.png',
    blue: '/assets/game/tokens/blue_token.png',
    yellow: '/assets/game/tokens/yellow_token.png',
  } satisfies Record<PlayerColor, string>,
  dice: '/assets/game/dice/dice.png',
  avatar: '/assets/game/avatars/player_avatar.png',
  victoryTrophy: '/assets/game/decorative/victory_trophy.png',
} as const;
