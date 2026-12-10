import 'package:cloud_functions/cloud_functions.dart';
import 'package:firebase_database/firebase_database.dart';

class OnlineRoomService {
  final FirebaseFunctions _functions = FirebaseFunctions.instance;
  final FirebaseDatabase _db = FirebaseDatabase.instance;

  String? _roomSessionToken;

  Future<Map<String, dynamic>> createRoom({
    required String guestId,
    required String username,
    required String avatarId,
    required int maxPlayers,
    String mode = 'classic',
  }) async {
    final callable = _functions.httpsCallable('createPrivateRoom');
    final result = await callable.call({
      'guestId': guestId,
      'username': username,
      'avatarId': avatarId,
      'maxPlayers': maxPlayers,
      'mode': mode,
    });
    final data = Map<String, dynamic>.from(result.data as Map);
    _roomSessionToken = data['roomSessionToken'] as String?;
    return data;
  }

  Future<Map<String, dynamic>> joinRoom({
    required String code,
    required String guestId,
    required String username,
    required String avatarId,
  }) async {
    final callable = _functions.httpsCallable('joinPrivateRoom');
    final result = await callable.call({
      'code': code,
      'guestId': guestId,
      'username': username,
      'avatarId': avatarId,
    });
    final data = Map<String, dynamic>.from(result.data as Map);
    _roomSessionToken = data['roomSessionToken'] as String?;
    return data;
  }

  Stream<DatabaseEvent> watchRoom(String code) {
    final ref = _db.ref('rooms/$code');
    ref.keepSynced(true);
    return ref.onValue;
  }

  Future<int> rollDice(String code) async {
    final callable = _functions.httpsCallable('rollRoomDice');
    final result = await callable.call({
      'code': code,
      'roomSessionToken': _roomSessionToken,
    });
    final data = Map<String, dynamic>.from(result.data as Map);
    return (data['diceValue'] as num).toInt();
  }

  Future<void> moveToken(String code, int tokenId) async {
    final callable = _functions.httpsCallable('moveRoomToken');
    await callable.call({
      'code': code,
      'roomSessionToken': _roomSessionToken,
      'tokenId': tokenId,
    });
  }
}
