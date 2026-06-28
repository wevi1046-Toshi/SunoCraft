# SunoCraft — Androidビルドガイド

> Suno用画像整理・制作管理アプリ  
> Flutter 3.22+ / Material Design 3 / Android 12-16対応

---

## 必要な環境

| ツール | バージョン |
|---|---|
| Flutter SDK | 3.22.0 以上 |
| Dart SDK | 3.4.0 以上 (Flutter同梱) |
| JDK | 17 以上 |
| Android SDK | API 31-35 |
| Android Studio または VS Code | 最新版 |

---

## セットアップ手順

### 1. Flutter SDK インストール

```bash
# 公式サイトから取得 (Linux/macOS例)
git clone https://github.com/flutter/flutter.git -b stable
export PATH="$PATH:`pwd`/flutter/bin"

# インストール確認
flutter doctor
```

Windows の場合は [flutter.dev](https://flutter.dev/docs/get-started/install/windows) を参照。

### 2. Android SDK セットアップ

- Android Studio をインストール
- SDK Manager で **API 31〜35** をインストール
- `ANDROID_HOME` 環境変数を設定:
  ```bash
  # macOS / Linux
  export ANDROID_HOME="$HOME/Library/Android/sdk"    # macOS
  export ANDROID_HOME="$HOME/Android/Sdk"            # Linux
  export PATH="$PATH:$ANDROID_HOME/platform-tools"
  ```

### 3. プロジェクトをクローン

```bash
git clone <このリポジトリのURL>
cd flutter-mobile
```

### 4. 依存パッケージを取得

```bash
flutter pub get
```

### 5. ローカルプロパティ設定

`android/local.properties` を作成（既にある場合は確認）:

```properties
flutter.sdk=/path/to/your/flutter
sdk.dir=/path/to/your/android/sdk
```

例:
```properties
flutter.sdk=/Users/yourname/flutter
sdk.dir=/Users/yourname/Library/Android/sdk
```

---

## APKビルド

### Debug APK（開発・テスト用）

```bash
flutter build apk --debug
```

出力先: `build/app/outputs/flutter-apk/app-debug.apk`

### Release APK（配布用）

```bash
flutter build apk --release
```

出力先: `build/app/outputs/flutter-apk/app-release.apk`

### arm64のみ（ファイルサイズ最小化）

```bash
flutter build apk --release --target-platform android-arm64
```

---

## Google Play向け App Bundle ビルド

Google Play ストアにアップロードするには APK でなく **AAB (App Bundle)** を使います。

```bash
flutter build appbundle --release
```

出力先: `build/app/outputs/bundle/release/app-release.aab`

---

## 署名（リリース前に必須）

### 1. キーストア作成

```bash
keytool -genkey -v \
  -keystore sunocraft.keystore \
  -alias sunocraft \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000
```

### 2. `android/key.properties` を作成

```properties
storePassword=<キーストアのパスワード>
keyPassword=<キーのパスワード>
keyAlias=sunocraft
storeFile=../../sunocraft.keystore
```

> ⚠️ `key.properties` と `*.keystore` は `.gitignore` に追加してリポジトリに含めないこと。

### 3. `android/app/build.gradle` に署名設定を追加

`android/app/build.gradle` の `signingConfigs` セクションに追加:

```groovy
signingConfigs {
    release {
        def keystorePropertiesFile = rootProject.file("key.properties")
        def keystoreProperties = new Properties()
        keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
        keyAlias keystoreProperties['keyAlias']
        keyPassword keystoreProperties['keyPassword']
        storeFile file(keystoreProperties['storeFile'])
        storePassword keystoreProperties['storePassword']
    }
}
```

---

## GitHub Actions自動ビルド

`.github/workflows/build-apk.yml` が設定されています。

### 設定済み機能:
- `flutter-mobile/` に変更がpushされると自動でAPKビルド
- Debug APK と Release APK の両方を生成
- mainブランチへのpushでAABも生成
- ビルド成果物を GitHub Artifacts に保存 (14〜30日間)
- `workflow_dispatch` で手動でもビルド可能

### ビルド結果の取得:
1. GitHubリポジトリの **Actions** タブを開く
2. 最新のワークフロー実行をクリック
3. **Artifacts** セクションから APK をダウンロード

---

## アプリをデバイスにインストール

### USB経由

```bash
# デバイス確認
adb devices

# インストール
adb install build/app/outputs/flutter-apk/app-debug.apk
```

### 直接ファイル転送

1. APKファイルをAndroidデバイスにコピー
2. ファイルマネージャーからタップしてインストール
3. 「不明なアプリのインストール」を許可

---

## アプリ設定

| 項目 | 値 |
|---|---|
| パッケージ名 | `com.sunocraft.imagemanager` |
| アプリ名 | `SunoCraft` |
| minSdk | 31 (Android 12) |
| targetSdk | 35 (Android 15) |
| compileSdk | 35 |
| Flutter | 3.22+ |

---

## 機能一覧

### 📷 ライブラリタブ
- 端末内画像を自動読み込み（最大3,000枚）
- グリッド表示・拡大ビュー
- タグ付け・お気に入り管理
- 検索（ファイル名）
- 複数選択・一括操作（お気に入り/タグ/プロジェクト追加/削除）
- 重複画像検出
- 画像情報表示（サイズ・解像度）

### 🎵 プロジェクトタブ
- Suno楽曲ごとのプロジェクト管理
- ステータス管理（制作中/公開済み/完了）
- ジャケット画像の紐付け
- 歌詞・曲URL・完成曲メモ
- 再生数・いいね数・コメント数トラッキング
- 統計スパークライングラフ
- Hook動画管理
- 制作日・公開日設定

### 📅 カレンダータブ
- 月カレンダービュー
- プロジェクトの制作日・公開日をドット表示
- 日付タップでプロジェクト一覧
- 直近の予定リスト

### 🐦 X投稿タブ
- 投稿文作成（280文字カウント）
- テンプレート管理（作成/編集/削除）
- ワンタップコピー
- ハッシュタグ保存・再利用
- Xアプリで開く
- 投稿履歴（最大50件）

### ⚙️ 設定タブ
- ダーク/ライト/システムテーマ
- 統計ダッシュボード
- タグ一括管理
- 重複検出
- ライブラリ再読み込み

---

## トラブルシューティング

### `photo_manager` で権限エラー
→ Android 13以上では `READ_MEDIA_IMAGES` が必要。`AndroidManifest.xml` を確認。

### Gradle ビルドエラー
```bash
cd android && ./gradlew clean
cd .. && flutter clean && flutter pub get
flutter build apk --debug
```

### `flutter doctor` でエラー
```bash
flutter doctor -v
```
表示された問題を順番に解決する。

---

## Google Play ストア公開手順

1. [Google Play Console](https://play.google.com/console) にアクセス
2. 新しいアプリを作成（パッケージ名: `com.sunocraft.imagemanager`）
3. リリース署名済みAABをアップロード
4. ストアの掲載情報（スクリーンショット・説明文）を入力
5. コンテンツレーティングを設定
6. **内部テスト** → **クローズドテスト** → **製品版** の順にリリース

---

*SunoCraft v1.0.0 — Flutter/Dart + Material Design 3*
