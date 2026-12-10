import 'dart:math';

enum PlayerColor { red, green, yellow, blue }

enum AIDifficulty { easy, medium, hard }

enum GamePhase { waitingForRoll, waitingForMove, gameOver }

class TokenState {
  final int id;
  final PlayerColor color;
  int progress; // -1 = yard, 0..50 = outer track, 51..55 = home stretch, 56 = finished

  TokenState({required this.id, required this.color, this.progress = -1});

  TokenState copy() => TokenState(id: id, color: color, progress: progress);

  Map<String, dynamic> toJson() => {
        'id': id,
        'color': color.name,
        'progress': progress,
      };
}

class LudoEngine {
  static const Map<PlayerColor, int> startTrackIndex = {
    PlayerColor.red: 0,
    PlayerColor.green: 13,
    PlayerColor.yellow: 26,
    PlayerColor.blue: 39,
  };

  static const Set<int> safeTrackIndices = {0, 8, 13, 21, 26, 34, 39, 47};

  static List<PlayerColor> colorsForPlayerCount(int count) {
    if (count == 2) return [PlayerColor.red, PlayerColor.yellow];
    if (count == 3) return [PlayerColor.red, PlayerColor.green, PlayerColor.yellow];
    return PlayerColor.values;
  }

  static int? globalTrackIndex(PlayerColor color, int progress) {
    if (progress < 0 || progress > 50) return null;
    return (startTrackIndex[color]! + progress) % 52;
  }

  static bool isSafeSquare(int? globalIndex) {
    if (globalIndex == null) return true;
    return safeTrackIndices.contains(globalIndex);
  }

  static List<int> legalTokenIds(List<TokenState> tokens, int diceValue) {
    if (diceValue < 1 || diceValue > 6) return [];
    final legal = <int>[];
    for (final t in tokens) {
      if (t.progress == 56) continue;
      if (t.progress == -1) {
        if (diceValue == 6) legal.add(t.id);
      } else if (t.progress + diceValue <= 56) {
        legal.add(t.id);
      }
    }
    return legal;
  }

  static int chooseAIMove({
    required PlayerColor aiColor,
    required Map<PlayerColor, List<TokenState>> allTokens,
    required int diceValue,
    required AIDifficulty difficulty,
  }) {
    final myTokens = allTokens[aiColor] ?? [];
    final legal = legalTokenIds(myTokens, diceValue);
    if (legal.isEmpty) throw StateError('No legal moves for AI');
    if (legal.length == 1 || difficulty == AIDifficulty.easy) {
      return legal[Random().nextInt(legal.length)];
    }

    int bestId = legal.first;
    double bestScore = -1e9;

    for (final id in legal) {
      final t = myTokens.firstWhere((tok) => tok.id == id);
      final toProgress = t.progress == -1 ? 0 : t.progress + diceValue;
      double score = toProgress * 0.35;

      if (toProgress == 56) score += 130;
      if (t.progress <= 50 && toProgress >= 51) score += 85;
      if (t.progress == -1 && toProgress == 0) score += 70;

      final destGlobal = globalTrackIndex(aiColor, toProgress);
      if (destGlobal != null && isSafeSquare(destGlobal)) {
        score += 40;
      } else if (destGlobal != null) {
        for (final entry in allTokens.entries) {
          if (entry.key == aiColor) continue;
          for (final opp in entry.value) {
            if (globalTrackIndex(entry.key, opp.progress) == destGlobal) {
              score += difficulty == AIDifficulty.hard ? 140 : 95;
            }
          }
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestId = id;
      }
    }

    return bestId;
  }
}
