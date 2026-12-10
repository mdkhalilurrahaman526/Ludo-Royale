import 'package:flutter_test/flutter_test.dart';
import 'package:ludo_royale/engine/ludo_engine.dart';

void main() {
  test('legalTokenIds requires rolling a 6 when tokens are in yard', () {
    final tokens = List.generate(4, (i) => TokenState(id: i, color: PlayerColor.blue));
    expect(LudoEngine.legalTokenIds(tokens, 4), isEmpty);
    expect(LudoEngine.legalTokenIds(tokens, 6), [0, 1, 2, 3]);
  });

  test('safeTrackIndices protects star and start squares', () {
    expect(LudoEngine.isSafeSquare(0), isTrue);
    expect(LudoEngine.isSafeSquare(8), isTrue);
    expect(LudoEngine.isSafeSquare(5), isFalse);
  });

  test('Hard AI prefers capturing opponent token', () {
    final allTokens = <PlayerColor, List<TokenState>>{
      PlayerColor.red: [TokenState(id: 0, color: PlayerColor.red, progress: 32)],
      PlayerColor.yellow: [
        TokenState(id: 0, color: PlayerColor.yellow, progress: 2),
        TokenState(id: 1, color: PlayerColor.yellow, progress: 10),
      ],
    };
    final chosen = LudoEngine.chooseAIMove(
      aiColor: PlayerColor.yellow,
      allTokens: allTokens,
      diceValue: 4,
      difficulty: AIDifficulty.hard,
    );
    expect(chosen, 0);
  });
}
