# Ludo Royale

Focused Android & Web Ludo game featuring a royal blue and gold visual style, classic four-color Ludo board, and strictly three main gameplay modes:

1. **COMPUTER** — Offline gameplay against Easy, Medium, or Hard AI opponents (2, 3, or 4 players).
2. **PASS N PLAY** — Offline local multiplayer for 2, 3, or 4 human players on the same device with color selection.
3. **ONLINE ROOM** — Real-time multiplayer using 6-digit private room codes without login or registration.

## Building a Release APK via GitHub Push

1. **Push to `main` or `master`** (either the full repository root or `flutter_project/` as a standalone repository):
   - GitHub Actions automatically runs `flutter analyze`, `flutter test`, and `flutter build apk --release`.
   - Download **`ludo-royale-release-apk`** (`.apk` + `SHA256SUMS.txt`) from the workflow run's **Artifacts** section.
2. **Push a version tag (e.g. `git tag v1.0.0 && git push origin v1.0.0`)**:
   - Builds both the release **`.apk`** and Play Store **`.aab`**, generates `SHA256SUMS.txt`, and publishes a GitHub Release with downloadable files.
3. **Optional Production Signing & Firebase Online Sync**:
   - Add GitHub repository secrets `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, and `ANDROID_KEY_PASSWORD` to sign with your own release keystore (otherwise CI generates a valid temporary signing keystore automatically).
   - Place your Firebase `google-services.json` inside `flutter_project/android/app/` if you connect Online Room mode to your Firebase project.
