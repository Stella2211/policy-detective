# デプロイメントガイド

このドキュメントでは、各サービスのデプロイ方法と、GitHub Actionsを使用した自動デプロイの設定方法について説明します。

## 📋 目次

- [前提条件](#前提条件)
- [Cloudflare Secretsの取得と設定](#cloudflare-secretsの取得と設定)
- [GitHub Actionsの設定](#github-actionsの設定)
- [手動デプロイ](#手動デプロイ)
- [自動デプロイ（GitHub Actions）](#自動デプロイgithub-actions)
- [デプロイの確認](#デプロイの確認)
- [トラブルシューティング](#トラブルシューティング)

---

## 前提条件

デプロイを行う前に、以下が準備されていることを確認してください：

- [Cloudflareアカウント](https://dash.cloudflare.com/sign-up)
- [GitHubリポジトリ](https://github.com)
- [Bun](https://bun.sh)がローカルにインストール済み
- Wrangler CLIがインストール済み（`bun add -g wrangler`）

---

## Cloudflare Secretsの取得と設定

GitHub Actionsで自動デプロイを行うには、CloudflareのAPIトークンとアカウントIDが必要です。

### 1. Cloudflare API Tokenの取得

1. [Cloudflareダッシュボード](https://dash.cloudflare.com/)にログイン
2. 右上のプロフィールアイコン → **My Profile** をクリック
3. 左メニューから **API Tokens** を選択
4. **Create Token** ボタンをクリック
5. **Edit Cloudflare Workers** テンプレートを選択
6. 必要に応じて権限を調整：
   - **Permissions**:
     - Account > Cloudflare Workers Scripts > Edit
     - Account > Cloudflare D1 > Edit
     - Account > Cloudflare R2 Storage > Edit
     - Account > Cloudflare Durable Objects > Edit
   - **Account Resources**: 対象のアカウントを選択
7. **Continue to summary** → **Create Token** をクリック
8. 表示されたトークンを**安全な場所にコピー**（再表示できません）

### 2. Cloudflare Account IDの取得

1. [Cloudflareダッシュボード](https://dash.cloudflare.com/)にログイン
2. 左メニューから **Workers & Pages** を選択
3. 右サイドバーに **Account ID** が表示されているのでコピー

---

## GitHub Actionsの設定

### 1. GitHubリポジトリにSecretsを追加

1. GitHubリポジトリのページを開く
2. **Settings** タブをクリック
3. 左メニューから **Secrets and variables** > **Actions** を選択
4. **New repository secret** ボタンをクリック
5. 以下の2つのシークレットを追加：

#### `CLOUDFLARE_API_TOKEN`
- **Name**: `CLOUDFLARE_API_TOKEN`
- **Secret**: 前のステップで取得したAPIトークンを貼り付け
- **Add secret** をクリック

#### `CLOUDFLARE_ACCOUNT_ID`
- **Name**: `CLOUDFLARE_ACCOUNT_ID`
- **Secret**: 前のステップで取得したAccount IDを貼り付け
- **Add secret** をクリック

### 2. ワークフローファイルの確認

このプロジェクトには、以下の4つのGitHub Actionsワークフローがすでに設定されています：

- `.github/workflows/deploy-backend.yml` - バックエンドAPI
- `.github/workflows/deploy-frontend.yml` - フロントエンド
- `.github/workflows/deploy-admin.yml` - 管理画面
- `.github/workflows/deploy-images.yml` - 画像サービス

各ワークフローは、対応するサービスのディレクトリに変更があった場合のみ自動実行されます。

---

## 手動デプロイ

GitHub Actionsを使わずに、ローカル環境から手動でデプロイすることも可能です。

### バックエンド

```bash
cd backend
bun run deploy
```

**初回デプロイ時の追加設定**:

データベース（D1）のマイグレーション:
```bash
cd backend
bun run db:migrate:prod
```

シークレットの設定:
```bash
cd backend
bunx wrangler secret put JWT_SECRET        # JWT秘密鍵を入力
bunx wrangler secret put DISCORD_WEBHOOK_URL  # Discord WebhookのURLを入力
bunx wrangler secret put GEMINI_API_KEY    # Gemini API Keyを入力
```

### フロントエンド

```bash
cd frontend
bun run deploy
```

### 管理画面

```bash
cd admin
bun run deploy
```

### 画像サービス

```bash
cd images
bun run deploy
```

**初回デプロイ時**: R2バケットの作成が必要です。

```bash
cd images
bunx wrangler r2 bucket create policy-detective-images
```

---

## 自動デプロイ（GitHub Actions）

GitHub Actionsによる自動デプロイは、`main`ブランチへのプッシュ時に実行されます。

### トリガー条件

各ワークフローは、対応するサービスのディレクトリに変更があった場合のみ実行されます：

| ワークフロー | トリガーパス |
|-------------|-------------|
| `deploy-backend.yml` | `backend/**` |
| `deploy-frontend.yml` | `frontend/**` |
| `deploy-admin.yml` | `admin/**` |
| `deploy-images.yml` | `images/**` |

### デプロイ手順

1. **ブランチで開発**
   ```bash
   git checkout -b feature/new-feature
   # 変更を加える
   git add .
   git commit -m "feat: add new feature"
   git push origin feature/new-feature
   ```

2. **Pull Requestを作成**
   - GitHubでPull Requestを作成
   - レビューとテストを実施

3. **mainブランチにマージ**
   - Pull Requestをマージ
   - GitHub Actionsが自動的にデプロイを開始

4. **デプロイの進行状況を確認**
   - GitHubリポジトリの **Actions** タブで確認
   - 各ワークフローの実行状況とログを確認可能

### 初回デプロイ時の追加設定

GitHub Actionsでの初回デプロイ時には、以下の追加設定が必要です：

#### 1. データベースマイグレーション（Backend）

ローカル環境から手動で実行：
```bash
cd backend
bun run db:migrate:prod
```

#### 2. シークレットの設定（Backend）

ローカル環境から手動で実行：
```bash
cd backend
bunx wrangler secret put JWT_SECRET        # JWT秘密鍵を入力
bunx wrangler secret put DISCORD_WEBHOOK_URL  # Discord WebhookのURLを入力（管理画面用）
bunx wrangler secret put GEMINI_API_KEY    # Gemini API Key（AI対戦用）
```

#### 3. R2バケットの作成（Images）

ローカル環境から手動で実行：
```bash
cd images
bunx wrangler r2 bucket create policy-detective-images
```

---

## デプロイの確認

### 1. GitHub Actionsの実行結果を確認

1. GitHubリポジトリの **Actions** タブを開く
2. 実行されたワークフローをクリック
3. 各ステップのログを確認
4. ✅ が表示されていればデプロイ成功

### 2. デプロイされたサービスの確認

デプロイ後、以下のURLで各サービスにアクセス可能です：

- **フロントエンド**: `https://[your-project-name].pages.dev`
- **バックエンド**: `https://[your-backend-worker].workers.dev`
- **管理画面**: `https://[your-admin-worker].pages.dev`
- **画像サービス**: `https://[your-images-worker].workers.dev`

URLは`wrangler.jsonc`の設定とCloudflareの設定に基づいて決定されます。

### 3. Cloudflareダッシュボードで確認

1. [Cloudflareダッシュボード](https://dash.cloudflare.com/)にログイン
2. **Workers & Pages** を選択
3. デプロイされたWorkerとPagesの一覧を確認
4. 各サービスのログ、メトリクス、設定を確認可能

---

## トラブルシューティング

### デプロイが失敗する

**症状**: GitHub Actionsでデプロイが失敗する

**原因と解決策**:

1. **APIトークンが正しく設定されていない**
   - GitHubのSecretsが正しく設定されているか確認
   - APIトークンの権限が十分か確認

2. **依存関係のインストールエラー**
   - `bun.lockb`がコミットされているか確認
   - ローカルで`bun install`が成功するか確認

3. **ビルドエラー**
   - ローカルで`bun run check`（型チェック）が成功するか確認
   - エラーメッセージを確認し、該当箇所を修正

### シークレットが反映されない

**症状**: 環境変数（シークレット）が正しく読み込まれない

**解決策**:

1. **シークレットの設定を確認**
   ```bash
   cd backend
   bunx wrangler secret list
   ```

2. **シークレットを再設定**
   ```bash
   bunx wrangler secret put SECRET_NAME
   ```

3. **再デプロイ**
   - シークレットを設定した後、再度デプロイを実行

### データベースマイグレーションエラー

**症状**: デプロイ後にデータベースエラーが発生

**解決策**:

1. **マイグレーションの実行**
   ```bash
   cd backend
   bun run db:migrate:prod
   ```

2. **スキーマの確認**
   - `backend/drizzle/`ディレクトリのマイグレーションファイルを確認
   - 必要に応じて新しいマイグレーションを生成: `bun run db:generate`

### R2バケットへのアクセスエラー

**症状**: 画像のアップロード/取得に失敗

**解決策**:

1. **R2バケットの存在確認**
   ```bash
   bunx wrangler r2 bucket list
   ```

2. **バケットの作成**
   ```bash
   bunx wrangler r2 bucket create policy-detective-images
   ```

3. **wrangler.jsoncのバインディング確認**
   - `images/wrangler.jsonc`の`r2_buckets`設定を確認

---

## 関連ドキュメント

- [開発ワークフロー](./workflow.md) - 開発の進め方
- [トラブルシューティング](./troubleshooting.md) - よくある問題と解決方法
- [Backend README](../../backend/README.md) - バックエンドのセットアップとデプロイ
- [Frontend README](../../frontend/README.md) - フロントエンドのセットアップとデプロイ
- [Admin README](../../admin/README.md) - 管理画面のセットアップとデプロイ
- [Images README](../../images/README.md) - 画像サービスのセットアップとデプロイ
