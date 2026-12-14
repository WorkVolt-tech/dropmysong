# DropMySong Karaoke TV (Fire TV APK)

This is the dedicated **TV display app**, not the DJ dashboard or guest-request app.

## Install
1. Download `DropMySong-TV-v1.0.0.apk` from the GitHub Release for this project.
2. Upload or link that APK to the **Downloader** code service you use for Fire TV.
3. Open Downloader on the Fire Stick, enter your new code, install the APK, and launch **DropMySong Karaoke TV**.

## Pair the TV
1. The TV displays a six-digit code.
2. Open https://dropmysong.pages.dev/dj.html on your phone/computer and sign in.
3. Select the event, open **Karaoke → TV / Projector**, enter that code and choose **Pair TV**.
4. The TV automatically opens the karaoke stage. No password is typed on the TV.
5. The TV session expires after 24 hours; re-pair for the next event.

The APK loads the live DropMySong TV site, so TV UI updates do not require reinstalling the APK.
A stable internet connection is required. Use the on-TV Start button if Fire OS/YouTube blocks a remote autoplay command.

## Build from source
- Android SDK Platform 35 and Android build tools 35
- Java 17, Gradle 8.9
- Generate PNG icon/banner assets first: `python3 -m pip install pillow && python3 android-tv/create_icons.py`
- Run `gradle :app:assembleDebug` from `android-tv/`.
- Debug APK is signed by the Android SDK debug keystore (sideload/test distribution, not Google Play release signing).
