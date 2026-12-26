# sauna Base — サウナ探索＆サ活記録PWA

現在地からの周辺サウナ案内、Geminiによる口コミ構造化要約、サ活ログ記録＆Instagram投稿文自動生成、年間サ活ダッシュボードを備えた静的ホスティング対応PWAアプリです。

## ファイル構成

```text
sauna-base/
├── index.html          # アプリ本体（案内・記録・まとめタブ＋設定モーダル）
├── styles.css          # ダークモード・深緑／アンバーUI・Toast/Dialogスタイル
├── app.js              # Geolocation / Places / Gemini / GAS同期 / ダッシュボードロジック
├── manifest.json       # PWAマニフェスト（standalone / テーマカラー #0f221e）
├── sw.js               # Service Worker（アプリシェルキャッシュ・オフライン対応）
├── icons/
│   ├── icon.svg
│   ├── icon-192.png
│   └── icon-512.png
├── gas/
│   └── Code.gs         # Googleスプレッドシート連携用GASコード
└── README.md
```

## ローカル動作確認

Service WorkerとGeolocation APIはHTTPSまたは `localhost` 上で動作します。

```bash
cd sauna-base
python3 -m http.server 8080
```

ブラウザで `http://localhost:8080` を開きます。

## 静的ホスティングへの配置

そのまま以下のサービスにアップロード・連携するだけで公開できます（ビルド不要）。

- **GitHub Pages**: リポジトリの `Settings > Pages` でブランチとフォルダを選択
- **Cloudflare Pages / Netlify**: フォルダをそのままドロップ or Git連携（Build commandは空、Output directoryは `/` または `sauna-base`）

## GAS（Google Apps Script）のセットアップ（APIプロキシ対応）

1. Googleスプレッドシートを新規作成し、**拡張機能 > Apps Script** を開きます。
2. `gas/Code.gs` の内容を貼り付けて保存します。
3. **APIキーを隠蔽するため（推奨）**、左メニューの **プロジェクトの設定（歯車）＞ スクリプト プロパティ** に以下を追加します：
   - `GEMINI_API_KEY`: Google AI Studio で発行した Gemini APIキー
   - `PLACES_API_KEY`: Google Cloud Console で発行した Google Places API (New) キー（任意）
   - `GEMINI_MODEL`: 任意（未設定時は `gemini-2.5-flash`）
4. **デプロイ > 新しいデプロイ** を選び、種類に **ウェブアプリ** を選択します（既存URLのまま更新する場合は **デプロイ > デプロイを管理 > 編集 > 新バージョン** を選択）。
5. 以下を設定してデプロイします：
   - **次のユーザーとして実行**: 自分
   - **アクセスできるユーザー**: 全員
6. 発行されたURL（`https://script.google.com/macros/s/.../exec`）を、アプリの右上 **歯車アイコン（設定）＞ GAS WebアプリURL** に貼り付けて **「接続確認」** を押し、保存します。

## セキュリティについて

- **GASプロキシ構成**: Gemini / Places APIキーはGASのスクリプトプロパティにのみ保存され、ブラウザやGitHubリポジトリには一切露出しません。
- アプリの設定欄にある APIキー入力は、GASプロキシを使わない場合の任意（直接接続用）です。
