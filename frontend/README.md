# 政策探偵 - フロントエンド

政策探偵ゲームのフロントエンドアプリケーションです。TanStack Start、React 19、Tailwind CSS v4を使用しています。

## 🚀 開発環境のセットアップ

```bash
# 依存関係のインストール
bun install

# 開発サーバーの起動
bun run dev

# 本番ビルド
bun run build

# 型チェック
bun run check

# テストの実行
bun run test
```

## 📁 プロジェクト構成

```
frontend/
├── src/
│   ├── routes/                  # TanStack Routerのルート定義
│   │   ├── __root.tsx           # ルートレイアウト
│   │   ├── index.tsx            # ホームページ
│   │   ├── waiting.tsx          # マッチング待機画面
│   │   └── rooms.$id.tsx        # ゲームルーム詳細（244行）
│   │
│   ├── components/              # 再利用可能なコンポーネント
│   │   ├── ui/                  # shadcn/uiコンポーネント
│   │   ├── RoleSelectionDialog.tsx  # 役職選択ダイアログ（154行）
│   │   │
│   │   ├── game/                # ゲームプレイ用コンポーネント
│   │   │   ├── GamePlay.tsx           # メインゲームプレイ（220行）
│   │   │   ├── GameHeader.tsx         # ゲームヘッダー（45行）
│   │   │   ├── CardGrid.tsx           # カード一覧表示（106行）
│   │   │   ├── CardSelectionDialog.tsx # カード選択確認（68行）
│   │   │   ├── GuessDialog.tsx        # 推理確認（74行）
│   │   │   ├── QuestionChat.tsx       # 質問・回答チャット（212行）
│   │   │   ├── QuestionDialog.tsx     # 質問ダイアログ（126行）
│   │   │   ├── PlayerList.tsx         # プレイヤーリスト（121行）
│   │   │   ├── MatchingScreen.tsx     # マッチング画面（148行）
│   │   │   ├── CardSelectionScreen.tsx # カード選択画面（144行）
│   │   │   ├── GameResult.tsx         # ゲーム結果表示（216行）
│   │   │   ├── ConnectionStatus.tsx   # WebSocket接続状態（51行）
│   │   │   └── RoleBadge.tsx          # 役割バッジ（18行）
│   │   │
│   │   ├── role-selection/      # 役職選択関連コンポーネント
│   │   │   ├── PoliticianOptions.tsx  # 政治家オプション（64行）
│   │   │   └── DetectiveOptions.tsx   # 探偵オプション（93行）
│   │   │
│   │   └── room/                # ルーム関連コンポーネント
│   │       ├── PasswordDisplay.tsx    # パスワード表示（82行）
│   │       └── ConnectionScreen.tsx   # 接続中画面（36行）
│   │
│   ├── hooks/                   # カスタムフック
│   │   ├── useGameWebSocket.ts        # WebSocket接続管理（217行）
│   │   ├── useGameDialogs.ts          # ダイアログ状態管理（99行）
│   │   ├── usePoliticianQuestion.ts   # 政治家用質問表示（43行）
│   │   ├── useRoleSelection.ts        # 役職選択フォーム管理（118行）
│   │   └── use-mobile.ts              # モバイル判定（19行）
│   │
│   ├── lib/                     # ユーティリティ関数
│   │   ├── client.ts                  # API クライアント（8行）
│   │   ├── utils.ts                   # ユーティリティ（6行）
│   │   ├── userId.ts                  # ユーザーID管理（46行）
│   │   ├── game-status.ts             # ゲームステータスユーティリティ（83行）
│   │   ├── room-actions.ts            # 部屋作成・参加ロジック（145行）
│   │   └── websocket-message-handlers.ts # WebSocketメッセージハンドリング（229行）
│   │
│   ├── types/                   # 型定義
│   │   └── websocket.ts               # WebSocketメッセージ型（282行）
│   │
│   └── router.tsx               # ルーター設定
│
├── public/                      # 静的ファイル
├── package.json
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

## 🏗️ アーキテクチャの特徴

### コンポーネント設計原則

このプロジェクトは**可読性と保守性**を重視したリファクタリングが施されており、以下の原則に従っています：

1. **Single Responsibility Principle（単一責任の原則）**
   - 各ファイルは1つの明確な責任を持つ
   - コンポーネント、フック、ユーティリティを適切に分離

2. **ファイルサイズの制限**
   - ほぼ全てのファイルが200行以下
   - 最大でも244行（rooms.$id.tsx）に抑制

3. **DRY原則（Don't Repeat Yourself）**
   - 重複コードを排除
   - 共通ロジックをフック・ユーティリティに抽出

4. **完全な型安全性**
   - `any`型や`as`による型アサーションを使用しない
   - 型チェックが常に成功する状態を維持

### リファクタリングの成果

**2025年11月4日実施のリファクタリング**により、以下の改善を達成しました：

| コンポーネント          | Before | After | 削減率 | 新規ファイル |
| ----------------------- | ------ | ----- | ------ | ------------ |
| GamePlay.tsx            | 451行  | 220行 | 51%    | 7個          |
| RoleSelectionDialog.tsx | 422行  | 154行 | 64%    | 3個          |
| useGameWebSocket.ts     | 337行  | 217行 | 36%    | 1個          |
| rooms.$id.tsx           | 316行  | 244行 | 23%    | 2個          |

## 🔧 技術スタック

- **TanStack Start**: ファイルベースの型安全なルーティング
- **React 19**: 最新のReactフレームワーク
- **Tailwind CSS v4**: モダンなスタイリング
- **shadcn/ui**: 高品質なUIコンポーネントライブラリ
- **TanStack Query**: サーバーステート管理
- **Vite**: 高速な開発サーバーとビルドツール
- **Vitest**: 高速なテストランナー
- **TypeScript**: 完全な型安全性

## 🎮 主要機能

### WebSocketによるリアルタイム通信

`useGameWebSocket`フックでWebSocket接続を管理：

```typescript
const {
  isConnected,      // 接続状態
  myPlayerId,       // プレイヤーID
  myRole,           // 役割（politician/detective/spectator）
  players,          // プレイヤーリスト
  gameState,        // ゲーム状態
  selectCard,       // カード選択
  askQuestion,      // 質問送信
  answerQuestion,   // 回答送信
  guessCard,        // 推理実行
  disconnect,       // 切断
} = useGameWebSocket({
  roomId: id,
  displayName: displayName,
  onClose: () => setShowDisconnectDialog(true),
})
```

### 役職選択システム

- **政治家**: 部屋作成（パスワード保護 / AI対戦モード）
- **探偵**: ランダムマッチング / パスワード入力 / AI対戦モード

### ゲームフロー

1. **マッチング** (`MatchingScreen`)
2. **カード選択** (`CardSelectionScreen`)
3. **質問・回答フェーズ** (`GamePlay`)
4. **ゲーム結果** (`GameResult`)

## 🧪 テスト

### テストの実行

```bash
# 全テストを実行
bun run test

# watchモードで実行
bun run test:watch
```

### 実装済みのテスト

- `src/components/game/QuestionDialog.test.tsx` - 質問ダイアログコンポーネント
- `src/lib/utils.test.ts` - ユーティリティ関数（15/15テスト）

## 📝 開発ガイドライン

### コンポーネント作成時の注意点

1. **ファイルサイズ**: 理想的には100行以内、最大でも200行以内に抑える
2. **責任の分離**: 1つのコンポーネントは1つの機能のみを持つ
3. **型安全性**: `any`や`as`を避け、明示的な型定義を行う
4. **再利用性**: 共通ロジックはフックやユーティリティに抽出

### WebSocket接続のベストプラクティス

**重要**: `useGameWebSocket`のコールバック関数（`onOpen`、`onClose`、`onError`）を依存配列に含めると、無限ループが発生します。

正しい実装:

```typescript
// ❌ 悪い例
useEffect(() => {
  // WebSocket接続処理
}, [roomId, onClose])  // onCloseを依存配列に含めると無限ループ

// ✅ 良い例
const onCloseRef = useRef(onClose)
useEffect(() => {
  onCloseRef.current = onClose
}, [onClose])

useEffect(() => {
  // WebSocket接続処理
  ws.onclose = () => {
    onCloseRef.current?.()  // Refから呼び出す
  }
}, [roomId])  // コールバック関数を依存配列から除外
```

## 🌐 デプロイ

### 手動デプロイ

```bash
# Wranglerにログイン（初回のみ）
bunx wrangler login

# production環境にデプロイ
bun run deploy
```

### 自動デプロイ（GitHub Actions）

`main`ブランチへのプッシュ時、`frontend/`ディレクトリに変更があると自動的にデプロイされます。

**必要な設定**:
- GitHubリポジトリのSecretsに`CLOUDFLARE_API_TOKEN`と`CLOUDFLARE_ACCOUNT_ID`を設定

詳細は[デプロイメントガイド](../docs/guides/deployment.md)を参照してください。

### 本番環境

本番環境: `policy-detective.starry-night.dev`

デプロイは以下の設定で実行されます:
- **Workers名**: `policy-detective`
- **カスタムドメイン**: `policy-detective.starry-night.dev`
- **環境変数**: `ENVIRONMENT=production`

## 🔗 関連リンク

- [TanStack Router](https://tanstack.com/router)
- [React 19 Documentation](https://react.dev/)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/)
- [TanStack Query](https://tanstack.com/query)
- [Vitest](https://vitest.dev/)

## 📄 ライセンス

MIT
