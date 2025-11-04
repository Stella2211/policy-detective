# コーディング規約

このプロジェクトでは、一貫性のあるコードベースを維持するために、以下のコーディング規約を採用しています。

## 命名規則

### 1. コンポーネント（React）
- **PascalCase**を使用
- 例: `GamePlay.tsx`、`RoleSelectionDialog.tsx`、`AuthGate.tsx`

### 2. 関数・変数
- **camelCase**を使用
- 例: `getUserId()`、`createCard()`、`isConnected`

### 3. 定数
- **UPPER_SNAKE_CASE**を使用
- 例: `MAX_PLAYERS`、`API_BASE_URL`、`JWT_SECRET`

### 4. ファイル名
- **kebab-case**（コンポーネント以外）
- 例: `game-status.ts`、`websocket-message-handlers.ts`、`auth-code.ts`

### 5. 型・インターフェース
- **PascalCase**を使用
- 例: `GameState`、`PlayerSession`、`ClientMessage`

## フォーマット

### 自動フォーマット
```bash
bun run format  # Biomeで自動フォーマット
```

### 設定
- **インデント**: スペース2つ
- **セミコロン**: なし（Biome設定に従う）
- **クォート**: ダブルクォート（`"`）
- **行の最大長**: 100文字（推奨）

### Biome設定ファイル
- `biome.json` - ルートディレクトリに配置

## TypeScript

### 型安全性の原則
1. **`any`型を避ける**
   - `any`は型チェックを無効化するため使用禁止
   - 不明な型の場合は`unknown`を使用

2. **型アサーション（`as`）を避ける**
   - 型推論を最大限活用
   - 型アサーションが必要な場合は、型ガード関数を定義

3. **`ts-ignore`による抑制を避ける**
   - エラーの根本原因を解決する
   - やむを得ない場合はコメントで理由を説明

4. **明示的な型定義を優先**
   - 関数の引数と戻り値に型を明示
   - 複雑な型はインターフェースや型エイリアスで定義

### strict モード
- `tsconfig.json`で`strict: true`を維持
- すべてのワークスペースで厳格な型チェックを有効化

### 型定義の共有
- バックエンドの`AppType`をフロントエンドで使用（Hono RPC）
- WebSocketメッセージ型は共通ファイルで定義（`backend/src/types/websocket.ts`、`frontend/src/types/websocket.ts`）

## ファイルサイズ制限

### 原則
- **各ファイルが単一の責任を持つ**（Single Responsibility Principle）
- **ファイルサイズは200行以下を目標**

### リファクタリングの目安
- 200行を超えた場合は、以下の方法でリファクタリングを検討:
  1. カスタムフックへの抽出
  2. ユーティリティ関数への分離
  3. コンポーネントの分割
  4. 共通ライブラリへの移動

### 実例
- **リファクタリング前**: `frontend/src/routes/rooms.$id.tsx` (451行)
- **リファクタリング後**: `frontend/src/routes/rooms.$id.tsx` (244行) + 7個のサポートファイル

## DRY原則（Don't Repeat Yourself）

### 重複コードの排除
- 同じロジックが2回以上出現する場合は共通化
- 共通ロジックは`lib/`ディレクトリに配置
- 共通コンポーネントは`components/`ディレクトリに配置

### 例
- **バックエンド**: `backend/src/lib/factory.ts` - 共通ファクトリー設定
- **バックエンド**: `backend/src/lib/database.ts` - DB接続ヘルパー
- **フロントエンド**: `frontend/src/lib/game-status.ts` - ステータスユーティリティ

## コメント

### JSDocコメント
- 公開関数には必ずJSDocコメントを記述
- 引数、戻り値、例外を明示

```typescript
/**
 * カード一覧を取得
 * @returns カードの配列
 */
export const getCards = factory.createHandlers(async (c) => {
  // 実装
})
```

### インラインコメント
- 複雑なロジックには簡潔なコメントを追加
- 「なぜ」そうしたのかを説明（「何を」しているかは明白な場合は不要）

```typescript
// Fisher-Yatesシャッフルでランダムに11枚選択
const selectedCards = shuffle(activeCards).slice(0, 11)
```

### TODOコメント
- 一時的なメモとして使用
- 形式: `// TODO: 説明`
- 実装前にすべてのTODOを解決

## ディレクトリ構造

### バックエンド
```
backend/src/
├── lib/                 # 共通ライブラリ（Single Source of Truth）
├── routes/              # エンドポイント（1ファイル1関数）
├── schemas/             # Zodバリデーションスキーマ
├── middleware/          # ミドルウェア
├── durable-objects/     # Durable Objects実装
├── types/               # 型定義
├── utils/               # ユーティリティ
└── db/                  # データベーススキーマ
```

### フロントエンド/管理画面
```
src/
├── routes/              # ページコンポーネント（TanStack Router）
├── components/          # 再利用可能なコンポーネント
│   ├── ui/              # shadcn/uiコンポーネント（直接編集しない）
│   └── [feature]/       # 機能別コンポーネント
├── hooks/               # カスタムフック
├── lib/                 # ユーティリティ関数
└── types/               # 型定義
```

## Git

### コミットメッセージ
- **形式**: `<type>: <subject>`
- **type**:
  - `feat`: 新機能
  - `fix`: バグ修正
  - `refactor`: リファクタリング
  - `docs`: ドキュメント
  - `test`: テスト
  - `chore`: その他（依存関係更新など）

**例**:
```
feat: AI対戦機能を追加
fix: WebSocket再接続時のバグを修正
refactor: GamePlayコンポーネントを分割
```

### ブランチ名
- **形式**: `<type>/<description>`
- **例**: `feat/ai-battle-mode`、`fix/websocket-reconnect`、`refactor/game-play`

## セキュリティ

### 環境変数
- **シークレットは`.env`ファイルに保存**（gitignoreに追加済み）
- **本番環境**: Wrangler secretsを使用
- **必須のシークレット**:
  - `JWT_SECRET` - JWT署名用
  - `DISCORD_WEBHOOK_URL` - Discord通知用
  - `GEMINI_API_KEY` - AI対戦機能用

### CORS
- **本番環境**: 適切なオリジンを設定
- **開発環境**: `*`を許可（開発のみ）

### バリデーション
- **フロントエンドとバックエンド両方**でバリデーション
- Zodスキーマを共有して一貫性を保つ
- すべての外部入力を検証（`@hono/zod-validator`を使用）

## テスト

### テストファイルの配置
- **実装ファイルと同じディレクトリ**に配置
- **命名規則**: `*.test.ts` または `*.test.tsx`
- **例**: `src/routes/cards.ts` → `src/routes/cards.test.ts`

### テスト哲学
- **副作用の少ないテストのみを作成**
- 詳細は [テスト哲学](../testing/philosophy.md) を参照

## ドキュメント

### ドキュメントの配置
- **docs/**: 詳細なドキュメント
- **README.md**: プロジェクト概要、クイックスタート
- **CLAUDE.md**: AI開発アシスタント向けガイド
- **各サービスのREADME.md**: セットアップ、主要機能

### コード例の記載
- **ファイルパスを記載する**（コード例全体は避ける）
- **例**: `backend/src/routes/cards/get-cards.ts` を参照

### ドキュメント更新の方針
- 詳細は `.claude/commands/update-docs.md` を参照

## 参考リンク

- [開発ワークフロー](./workflow.md)
- [実装パターン集](./implementation-patterns.md)
- [トラブルシューティング](./troubleshooting.md)
