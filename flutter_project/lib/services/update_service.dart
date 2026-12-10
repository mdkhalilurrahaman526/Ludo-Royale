import 'dart:convert';
import 'dart:io';
import 'package:crypto/crypto.dart';
import 'package:http/http.dart' as http;
import 'package:in_app_update/in_app_update.dart';
import 'package:open_filex/open_filex.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:path_provider/path_provider.dart';

class ReleaseUpdateInfo {
  final String version;
  final String notes;
  final String apkUrl;
  final String expectedSha256;
  final bool critical;

  const ReleaseUpdateInfo({
    required this.version,
    required this.notes,
    required this.apkUrl,
    required this.expectedSha256,
    required this.critical,
  });
}

class UpdateService {
  final String githubOwnerRepo;

  const UpdateService({required this.githubOwnerRepo});

  /// Checks Google Play In-App Updates API for Play Store installations.
  Future<void> checkPlayStoreUpdate({bool forceImmediate = false}) async {
    try {
      final info = await InAppUpdate.checkForUpdate();
      if (info.updateAvailability != UpdateAvailability.updateAvailable) return;

      if (forceImmediate && info.immediateUpdateAllowed) {
        await InAppUpdate.performImmediateUpdate();
      } else if (info.flexibleUpdateAllowed) {
        await InAppUpdate.startFlexibleUpdate();
        await InAppUpdate.completeFlexibleUpdate();
      }
    } catch (_) {
      // Device may be direct APK sideload without Play Services
    }
  }

  /// Checks GitHub Releases API for direct APK installations.
  Future<ReleaseUpdateInfo?> checkGitHubReleaseUpdate() async {
    final pkg = await PackageInfo.fromPlatform();
    final res = await http.get(
      Uri.parse('https://api.github.com/repos/$githubOwnerRepo/releases/latest'),
      headers: {'Accept': 'application/vnd.github+json'},
    );
    if (res.statusCode != 200) return null;

    final json = jsonDecode(res.body) as Map<String, dynamic>;
    final tag = ((json['tag_name'] as String?) ?? '').replaceFirst('v', '');
    if (tag.isEmpty || _compareVersions(tag, pkg.version) <= 0) return null;

    final assets = (json['assets'] as List<dynamic>? ?? []);
    String? apkUrl;
    String? shaUrl;
    for (final a in assets) {
      final map = a as Map<String, dynamic>;
      final name = (map['name'] as String?) ?? '';
      if (name.endsWith('.apk')) apkUrl = map['browser_download_url'] as String?;
      if (name.endsWith('SHA256SUMS.txt')) shaUrl = map['browser_download_url'] as String?;
    }
    if (apkUrl == null) return null;

    String expectedSha = '';
    if (shaUrl != null) {
      final shaRes = await http.get(Uri.parse(shaUrl));
      if (shaRes.statusCode == 200) {
        final line = shaRes.body
            .split('\n')
            .firstWhere((l) => l.contains('.apk'), orElse: () => '');
        if (line.isNotEmpty) expectedSha = line.trim().split(RegExp(r'\s+')).first;
      }
    }

    final notes = (json['body'] as String?) ?? '';
    return ReleaseUpdateInfo(
      version: tag,
      notes: notes,
      apkUrl: apkUrl,
      expectedSha256: expectedSha,
      critical: notes.toUpperCase().contains('[CRITICAL]'),
    );
  }

  /// Downloads APK, verifies SHA-256 checksum, and launches Android package installer.
  Future<void> downloadVerifyAndInstallApk(
    ReleaseUpdateInfo info,
    void Function(double progress) onProgress,
  ) async {
    final dir = await getTemporaryDirectory();
    final file = File('${dir.path}/ludo_royale_${info.version}.apk');

    final req = http.Request('GET', Uri.parse(info.apkUrl));
    final streamed = await req.send();
    final total = streamed.contentLength ?? 0;
    int received = 0;

    final sink = file.openWrite();
    await for (final chunk in streamed.stream) {
      sink.add(chunk);
      received += chunk.length;
      if (total > 0) onProgress(received / total);
    }
    await sink.close();

    if (info.expectedSha256.isNotEmpty) {
      final bytes = await file.readAsBytes();
      final actual = sha256.convert(bytes).toString().toLowerCase();
      if (actual != info.expectedSha256.toLowerCase()) {
        await file.delete();
        throw StateError('APK checksum verification failed. Installation aborted.');
      }
    }

    await OpenFilex.open(file.path);
  }

  int _compareVersions(String a, String b) {
    final pa = a.split('.').map((s) => int.tryParse(s) ?? 0).toList();
    final pb = b.split('.').map((s) => int.tryParse(s) ?? 0).toList();
    for (int i = 0; i < 3; i++) {
      final va = i < pa.length ? pa[i] : 0;
      final vb = i < pb.length ? pb[i] : 0;
      if (va != vb) return va.compareTo(vb);
    }
    return 0;
  }
}
