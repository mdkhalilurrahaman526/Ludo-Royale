import 'package:firebase_app_check/firebase_app_check.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'app_assets.dart';
import 'services/guest_identity_service.dart';
import 'services/update_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  try {
    await Firebase.initializeApp();
    await FirebaseAppCheck.instance.activate(
      androidProvider: AndroidProvider.playIntegrity,
    );
  } catch (_) {
    // Offline modes (COMPUTER & PASS N PLAY) launch without requiring Firebase
  }
  runApp(const LudoRoyaleApp());
}

class LudoRoyaleApp extends StatefulWidget {
  const LudoRoyaleApp({super.key});

  @override
  State<LudoRoyaleApp> createState() => _LudoRoyaleAppState();
}

class _LudoRoyaleAppState extends State<LudoRoyaleApp> {
  final _identityService = GuestIdentityService();
  final _updateService = const UpdateService(githubOwnerRepo: 'ludo-royale/ludo-royale-android');
  GuestIdentity? _guest;
  ReleaseUpdateInfo? _pendingApkUpdate;

  @override
  void initState() {
    super.initState();
    _bootstrap();
  }

  Future<void> _bootstrap() async {
    final guest = await _identityService.loadOrCreate();
    if (mounted) setState(() => _guest = guest);
    await _updateService.checkPlayStoreUpdate();
    final gh = await _updateService.checkGitHubReleaseUpdate();
    if (mounted && gh != null) setState(() => _pendingApkUpdate = gh);
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Ludo Royale',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        scaffoldBackgroundColor: const Color(0xFF07163B),
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFFFACC15),
          brightness: Brightness.dark,
        ),
        useMaterial3: true,
      ),
      home: Scaffold(
        body: Stack(
          fit: StackFit.expand,
          children: [
            Image.asset(AppAssets.mainBackground, fit: BoxFit.cover),
            Container(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    const Color(0xFF040E2A).withValues(alpha: 0.34),
                    const Color(0xFF040E2A).withValues(alpha: 0.50),
                  ],
                ),
              ),
            ),
            SafeArea(
              child: _guest == null
                  ? const Center(child: CircularProgressIndicator(color: Color(0xFFFACC15)))
                  : Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
                      child: Column(
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Row(
                                children: [
                                  Image.asset(AppAssets.playerAvatar, width: 42, height: 42, fit: BoxFit.contain),
                                  const SizedBox(width: 10),
                                  Text(
                                    _guest!.username,
                                    style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
                                  ),
                                ],
                              ),
                              IconButton(
                                onPressed: () {},
                                icon: Image.asset(AppAssets.settingsIcon, width: 34, height: 34, fit: BoxFit.contain),
                              ),
                            ],
                          ),
                          const Spacer(),
                          ClipRRect(
                            borderRadius: BorderRadius.circular(24),
                            child: Image.asset(AppAssets.appLogo, width: 132, height: 152, fit: BoxFit.cover),
                          ),
                          const SizedBox(height: 12),
                          const Text(
                            'LUDO ROYALE',
                            style: TextStyle(
                              fontSize: 34,
                              fontWeight: FontWeight.w900,
                              color: Color(0xFFFACC15),
                              letterSpacing: 1.2,
                            ),
                          ),
                          const SizedBox(height: 24),
                          _ModeButton(
                            label: 'COMPUTER',
                            subtitle: 'Play offline against smart AI opponents',
                            iconAsset: AppAssets.computerIcon,
                            gradientColors: const [Color(0xFF38BDF8), Color(0xFF1D4ED8)],
                            onTap: () {},
                          ),
                          const SizedBox(height: 14),
                          _ModeButton(
                            label: 'PASS N PLAY',
                            subtitle: 'Play together on the same device offline',
                            iconAsset: AppAssets.passNPlayIcon,
                            gradientColors: const [Color(0xFF34D399), Color(0xFF047857)],
                            onTap: () {},
                          ),
                          const SizedBox(height: 14),
                          _ModeButton(
                            label: 'ONLINE ROOM',
                            subtitle: 'Create or join a 6-digit private room',
                            iconAsset: AppAssets.onlineRoomIcon,
                            gradientColors: const [Color(0xFFFCD34D), Color(0xFFD97706)],
                            darkText: true,
                            onTap: () {},
                          ),
                          if (_pendingApkUpdate != null) ...[
                            const SizedBox(height: 16),
                            FilledButton(
                              onPressed: () => _updateService.downloadVerifyAndInstallApk(
                                _pendingApkUpdate!,
                                (_) {},
                              ),
                              child: Text('Update Available: v${_pendingApkUpdate!.version}'),
                            ),
                          ],
                          const Spacer(),
                        ],
                      ),
                    ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ModeButton extends StatelessWidget {
  final String label;
  final String subtitle;
  final String iconAsset;
  final List<Color> gradientColors;
  final bool darkText;
  final VoidCallback onTap;

  const _ModeButton({
    required this.label,
    required this.subtitle,
    required this.iconAsset,
    required this.gradientColors,
    this.darkText = false,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final fgColor = darkText ? const Color(0xFF020617) : Colors.white;
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(22),
        child: Ink(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(22),
            border: Border.all(color: const Color(0xFFFACC15), width: 2),
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: gradientColors,
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.35),
                blurRadius: 14,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: Row(
            children: [
              Container(
                width: 58,
                height: 58,
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(
                  color: const Color(0xFF07163B).withValues(alpha: 0.65),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0xFFFDE047), width: 1.2),
                ),
                child: Image.asset(iconAsset, fit: BoxFit.contain),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      style: TextStyle(fontSize: 19, fontWeight: FontWeight.w900, color: fgColor),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      subtitle,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: fgColor.withValues(alpha: 0.85),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
