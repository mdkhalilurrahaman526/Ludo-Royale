import avatarEmeraldFalcon from '../assets/images/avatar_emerald_falcon_1796372695213.jpg';
import avatarGoldChampion from '../assets/images/avatar_gold_champion_1796866097731.jpg';
import avatarRoyalLion from '../assets/images/avatar_royal_lion_1796372695341.jpg';
import avatarRubyPhoenix from '../assets/images/avatar_ruby_phoenix_1796372697755.jpg';
import avatarSapphireKnight from '../assets/images/avatar_sapphire_knight_1796372695790.jpg';

export interface AvatarOption {
  id: string;
  name: string;
  imageUrl?: string;
  svgKind?: 'crown' | 'stag' | 'owl' | 'compass';
  accent: string;
}

export type AppLanguage = 'en' | 'es' | 'hi' | 'ar';

export const LANGUAGE_OPTIONS: Array<{ id: AppLanguage; label: string }> = [
  { id: 'en', label: 'English' },
  { id: 'es', label: 'Español' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'ar', label: 'العربية' },
];

export const UI_STRINGS: Record<
  AppLanguage,
  {
    computer: string;
    computerDesc: string;
    passNPlay: string;
    passNPlayDesc: string;
    onlineRoom: string;
    onlineRoomDesc: string;
    settings: string;
    startGame: string;
    createRoom: string;
    joinRoom: string;
    back: string;
    sound: string;
    music: string;
    vibration: string;
    language: string;
    resetSettings: string;
    appVersion: string;
  }
> = {
  en: {
    computer: 'COMPUTER',
    computerDesc: 'Play offline against smart AI opponents',
    passNPlay: 'PASS N PLAY',
    passNPlayDesc: 'Play together on the same device offline',
    onlineRoom: 'ONLINE ROOM',
    onlineRoomDesc: 'Create or join a 6-digit private room',
    settings: 'Settings',
    startGame: 'Start Game',
    createRoom: 'Create Room',
    joinRoom: 'Join Room',
    back: 'Back',
    sound: 'Sound Effects',
    music: 'Background Music',
    vibration: 'Vibration',
    language: 'Language',
    resetSettings: 'Reset Local Game Settings',
    appVersion: 'App Version',
  },
  es: {
    computer: 'COMPUTADORA',
    computerDesc: 'Juega sin conexión contra la IA',
    passNPlay: 'PASAR Y JUGAR',
    passNPlayDesc: 'Multijugador local en el mismo dispositivo',
    onlineRoom: 'SALA EN LÍNEA',
    onlineRoomDesc: 'Crea o únete con un código de 6 dígitos',
    settings: 'Ajustes',
    startGame: 'Iniciar Partida',
    createRoom: 'Crear Sala',
    joinRoom: 'Unirse a Sala',
    back: 'Volver',
    sound: 'Efectos de Sonido',
    music: 'Música de Fondo',
    vibration: 'Vibración',
    language: 'Idioma',
    resetSettings: 'Restablecer Ajustes Locales',
    appVersion: 'Versión de la App',
  },
  hi: {
    computer: 'कंप्यूटर',
    computerDesc: 'बिना इंटरनेट के AI के खिलाफ खेलें',
    passNPlay: 'पास एंड प्ले',
    passNPlayDesc: 'एक ही फ़ोन पर दोस्तों के साथ खेलें',
    onlineRoom: 'ऑनलाइन रूम',
    onlineRoomDesc: '6-अंकीय कोड से रूम बनाएं या जुड़ें',
    settings: 'सेटिंग्स',
    startGame: 'गेम शुरू करें',
    createRoom: 'रूम बनाएं',
    joinRoom: 'रूम से जुड़ें',
    back: 'वापस',
    sound: 'साउंड इफेक्ट्स',
    music: 'बैकग्राउंड म्यूज़िक',
    vibration: 'वाइब्रेशन',
    language: 'भाषा',
    resetSettings: 'लोकल सेटिंग्स रीसेट करें',
    appVersion: 'ऐप वर्ज़न',
  },
  ar: {
    computer: 'الكمبيوتر',
    computerDesc: 'العب بدون إنترنت ضد الذكاء الاصطناعي',
    passNPlay: 'مرر والعب',
    passNPlayDesc: 'لعب محلي مع الأصدقاء على نفس الجهاز',
    onlineRoom: 'غرفة أونلاين',
    onlineRoomDesc: 'أنشئ أو انضم برمز من 6 أرقام',
    settings: 'الإعدادات',
    startGame: 'ابدأ اللعبة',
    createRoom: 'إنشاء غرفة',
    joinRoom: 'انضمام لغرفة',
    back: 'رجوع',
    sound: 'المؤثرات الصوتية',
    music: 'الموسيقى',
    vibration: 'الاهتزاز',
    language: 'اللغة',
    resetSettings: 'إعادة ضبط الإعدادات المحلية',
    appVersion: 'إصدار التطبيق',
  },
};

export const AVATAR_OPTIONS: AvatarOption[] = [
  {
    id: 'royal_champion',
    name: 'Royal Champion',
    imageUrl: avatarGoldChampion,
    accent: '#FACC15',
  },
  {
    id: 'royal_lion',
    name: 'Royal Lion',
    imageUrl: avatarRoyalLion,
    accent: '#D97706',
  },
  {
    id: 'emerald_falcon',
    name: 'Emerald Falcon',
    imageUrl: avatarEmeraldFalcon,
    accent: '#10B981',
  },
  {
    id: 'sapphire_knight',
    name: 'Sapphire Knight',
    imageUrl: avatarSapphireKnight,
    accent: '#3B82F6',
  },
  {
    id: 'ruby_phoenix',
    name: 'Ruby Phoenix',
    imageUrl: avatarRubyPhoenix,
    accent: '#EF4444',
  },
  {
    id: 'imperial_crown',
    name: 'Imperial Crown',
    svgKind: 'crown',
    accent: '#F59E0B',
  },
  {
    id: 'velvet_stag',
    name: 'Velvet Stag',
    svgKind: 'stag',
    accent: '#059669',
  },
  {
    id: 'obsidian_owl',
    name: 'Obsidian Owl',
    svgKind: 'owl',
    accent: '#6366F1',
  },
  {
    id: 'golden_compass',
    name: 'Golden Compass',
    svgKind: 'compass',
    accent: '#E11D48',
  },
];
