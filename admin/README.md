# 政策探偵 - 管理画面

政策探偵ゲームの管理画面です。カード管理、統計情報の確認、アクセスログの閲覧などが行えます。

## 主な機能

### 1. 認証システム
- Discord Webhook経由の簡易認証
- 8桁の英数字コード（15分有効期限）
- JWT トークンによる認証状態管理（7日間有効）

### 2. カード管理
#### 個別カード管理
- カードの追加、編集、削除
- 画像のドラッグ&ドロップアップロード
- アクティブ/非アクティブの切り替え

#### 一括アップロード機能
ZIPファイルをアップロードして、複数のカードを一度に追加できます。

**ZIPファイルの構造:**
```
cards.zip
├── cards.json (または cards.csv)
└── images/
    ├── card1.jpg
    ├── card2.jpg
    └── ...
```

**cards.json の例:**
```json
[
  {
    "title": "ベーシックインカム",
    "description": "すべての国民に無条件で一定額の現金を支給する政策",
    "imagePath": "images/card1.jpg"
  },
  {
    "title": "炭素税",
    "description": "二酸化炭素排出量に応じて税金を課す政策",
    "imagePath": "images/card2.jpg"
  }
]
```

**cards.csv の例:**
```csv
title,description,imagePath
ベーシックインカム,すべての国民に無条件で一定額の現金を支給する政策,images/card1.jpg
炭素税,二酸化炭素排出量に応じて税金を課す政策,images/card2.jpg
```

**機能詳細:**
- JSON/CSV形式のカードデータに対応
- ドラッグ&ドロップでZIPファイルをアップロード
- 進捗状況をリアルタイム表示
- 各カードの成功/失敗を個別に表示
- エラーが発生してもスキップして処理を継続

### 3. 統計情報
- アクティブなルーム数
- 総ゲーム数
- 総カード数
- 総アクセスログ数

### 4. ゲーム管理
- 過去のゲーム記録の確認
- ゲーム詳細情報の閲覧（質問・回答履歴など）

### 5. アクセスログ
- 管理画面の操作ログを記録
- IPアドレス、User-Agent、操作内容などを保存

## 開発環境のセットアップ

### 前提条件
- Bun がインストールされていること
- バックエンド（backend）が起動していること
- 画像サービス（images）が起動していること

### インストール

```bash
cd admin
bun install
```

### 環境変数の設定

管理画面は環境変数の設定が不要です。バックエンド側で以下の環境変数を設定してください：

```bash
# backend/.dev.vars
JWT_SECRET=your_jwt_secret_key_at_least_64_characters_long
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/your_webhook_url
```

### 開発サーバーの起動

```bash
bun run dev
```

管理画面は http://localhost:30000 でアクセスできます。

### 型チェック

```bash
bun run check
```

### ビルド

```bash
bun run build
```

## 技術スタック

- **TanStack Start**: ファイルベースの型安全なルーティング
- **React 19**: 最新のReactフレームワーク
- **Tailwind CSS v4 + shadcn/ui**: スタイリングとUIコンポーネント
- **TanStack Query**: サーバーステート管理
- **Hono RPC Client**: 型安全なバックエンド通信
- **JSZip**: ブラウザ上でのZIPファイル解析

## ディレクトリ構造

```
admin/
├── src/
│   ├── routes/          # TanStack Routerのルート定義
│   │   ├── __root.tsx   # ルートレイアウト
│   │   ├── index.tsx    # ダッシュボード
│   │   ├── cards.tsx    # カード管理
│   │   ├── games.tsx    # ゲーム一覧
│   │   └── logs.tsx     # アクセスログ
│   ├── components/      # 再利用可能なコンポーネント
│   │   ├── ui/          # shadcn/uiコンポーネント
│   │   ├── AuthGate.tsx # 認証ゲート
│   │   ├── ImageUpload.tsx  # 画像アップロード
│   │   └── BulkCardUpload.tsx  # ZIP一括アップロード
│   └── lib/             # ユーティリティ関数
│       └── client.ts    # API クライアント（自動JWT付与）
└── package.json
```

## API通信

管理画面のAPIクライアント（`src/lib/client.ts`）は、`/admin/`で始まるエンドポイントへのリクエストに自動的にJWTトークンを付与します。

```typescript
import { client } from "../lib/client"

// 自動的に Authorization: Bearer <token> ヘッダーが付与される
const response = await client.admin.cards.$post({
  json: {
    title: "新しいカード",
    description: "説明",
    imageKey: "cards/abc123.jpg"
  }
})
```

## 認証フロー

1. ユーザーが管理画面にアクセス
2. AuthGateコンポーネントが認証状態を確認
3. 未認証の場合、Discord Webhookで8桁の認証コードを送信
4. ユーザーがコードを入力
5. バックエンドがJWTトークン（7日間有効）を発行
6. 以降のAPI呼び出しにJWTトークンを使用

## Learn More

プロジェクト全体のドキュメントは [CLAUDE.md](../CLAUDE.md) を参照してください。
