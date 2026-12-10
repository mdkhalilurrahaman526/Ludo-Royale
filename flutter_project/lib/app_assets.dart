import 'engine/ludo_engine.dart';

class AppAssets {
  AppAssets._();

  static const String mainBackground = 'assets/backgrounds/main_background.png';
  static const String appLogo = 'assets/logo/app_logo.png';

  static const String computerIcon = 'assets/icons/computer.png';
  static const String passNPlayIcon = 'assets/icons/pass_n_play.png';
  static const String onlineRoomIcon = 'assets/icons/online_room.png';
  static const String createRoomIcon = 'assets/icons/create_room.png';
  static const String joinRoomIcon = 'assets/icons/join_room.png';
  static const String settingsIcon = 'assets/icons/settings.png';
  static const String soundIcon = 'assets/icons/sound.png';
  static const String musicIcon = 'assets/icons/music.png';
  static const String backIcon = 'assets/icons/back.png';
  static const String homeIcon = 'assets/icons/home.png';
  static const String shareIcon = 'assets/icons/share.png';
  static const String copyCodeIcon = 'assets/icons/copy_code.png';

  static const String redToken = 'assets/tokens/red_token.png';
  static const String greenToken = 'assets/tokens/green_token.png';
  static const String blueToken = 'assets/tokens/blue_token.png';
  static const String yellowToken = 'assets/tokens/yellow_token.png';

  static const String dice = 'assets/dice/dice.png';
  static const String playerAvatar = 'assets/avatars/player_avatar.png';
  static const String victoryTrophy = 'assets/decorative/victory_trophy.png';

  static String tokenForColor(PlayerColor color) {
    switch (color) {
      case PlayerColor.red:
        return redToken;
      case PlayerColor.green:
        return greenToken;
      case PlayerColor.blue:
        return blueToken;
      case PlayerColor.yellow:
        return yellowToken;
    }
  }
}
