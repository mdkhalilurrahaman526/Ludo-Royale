import 'dart:convert';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:uuid/uuid.dart';

class GuestIdentity {
  final String guestId;
  final String username;
  final String avatarId;

  const GuestIdentity({
    required this.guestId,
    required this.username,
    required this.avatarId,
  });

  GuestIdentity copyWith({String? username, String? avatarId}) => GuestIdentity(
        guestId: guestId,
        username: username ?? this.username,
        avatarId: avatarId ?? this.avatarId,
      );
}

class GuestIdentityService {
  static const _secureStorage = FlutterSecureStorage();
  static const _guestIdKey = 'ludo_royale_guest_id';
  static const _prefsKey = 'ludo_royale_guest_prefs';

  Future<GuestIdentity> loadOrCreate() async {
    String? guestId = await _secureStorage.read(key: _guestIdKey);
    if (guestId == null || guestId.isEmpty) {
      guestId = 'guest-${const Uuid().v4().replaceAll('-', '').substring(0, 16)}';
      await _secureStorage.write(key: _guestIdKey, value: guestId);
    }

    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_prefsKey);
    if (raw != null) {
      final decoded = jsonDecode(raw) as Map<String, dynamic>;
      return GuestIdentity(
        guestId: guestId,
        username: (decoded['username'] as String?) ?? 'RoyalPlayer',
        avatarId: (decoded['avatarId'] as String?) ?? 'royal_lion',
      );
    }

    final initial = GuestIdentity(
      guestId: guestId,
      username: 'Royal_${guestId.substring(guestId.length - 4).toUpperCase()}',
      avatarId: 'royal_lion',
    );
    await savePreferences(initial);
    return initial;
  }

  Future<void> savePreferences(GuestIdentity identity) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      _prefsKey,
      jsonEncode({
        'username': identity.username,
        'avatarId': identity.avatarId,
      }),
    );
  }
}
