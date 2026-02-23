# Working Time Manager (WTM)

個人プロジェクトの稼働時間と月別予算を管理するWebアプリケーションです。

## 本番環境（Google Cloud Run）で必要な環境変数一覧

本番環境（Cloud Run）にデプロイする際は、フロントエンドとバックエンドのそれぞれのコンテナ（サービス）に対して、以下の環境変数を設定してください。Cloud Secret Managerを利用してセキュアに管理することを推奨します。

### 1. フロントエンド (Next.js)

フロントエンドのCloud Runサービスには、ユーザー認証とバックエンド連携のための設定が必要です。

| 環境変数名 | 必須 | 説明 | 設定例 |
| :--- | :---: | :--- | :--- |
| `INTERNAL_API_URL` | ✅ | デプロイしたバックエンド(FastAPI)のCloud Run URL | `https://backend-service-abcde-uc.a.run.app` |
| `API_SHARED_KEY` | ✅ | バックエンドと通信するための共通シークレットキー。バックエンドと同じ文字列を設定。 | `ランダムな文字列 (例: my-super-secret-key-123)` |
| `AUTH_SECRET` | ✅ | NextAuth.js のセッション暗号化用シークレットキー | `openssl rand -base64 32` などで生成した文字列 |
| `AUTH_GOOGLE_ID` | ✅ | Google Cloud Consoleで発行した「OAuth 2.0 クライアント ID」 | `123456789-abcdefg.apps.googleusercontent.com` |
| `AUTH_GOOGLE_SECRET` | ✅ | Google Cloud Consoleで発行した「クライアント シークレット」 | `GOCSPX-xxxxxxxxxxxxxxxxxxxxxx` |
| `ALLOWED_EMAILS` | ✅ | ログインを許可するGoogleアカウントのメールアドレス（カンマ区切りで複数指定可能） | `your-email@gmail.com,another@example.com` |
| `NEXTAUTH_URL` または `AUTH_URL` | ✅ | フロントエンドアプリ自身の本番URL（NextAuthのコールバック用） | `https://frontend-service-abcde-uc.a.run.app` |

### 2. バックエンド (FastAPI)

バックエンドのCloud Runサービスには、データベース接続とフロントエンドからのアクセス検証（APIキー認証）のための設定が必要です。

| 環境変数名 | 必須 | 説明 | 設定例 |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | ✅ | PostgreSQL (Neon 等) への接続URL | `postgresql://user:password@ep-xxx.ap-southeast-1.aws.neon.tech/dbname?sslmode=require` |
| `API_SHARED_KEY` | ✅ | フロントエンドからのアクセスを検証するための共通シークレットキー。 | フロントエンドと同じ文字列を設定 |

---

## 開発環境での起動方法

ローカルのDockerコンテナで起動する場合、`docker-compose`を利用して一括起動できます。

```bash
docker compose up -d
```

- フロントエンド: `http://localhost:3000`
- バックエンド (API): `http://localhost:8000`
- ローカルDB: `PostgreSQL:5432`

※ ローカル開発環境のフロントエンドでは、「Sign in as Test User (Dev Only)」ボタンからテストアカウント（`test@example.com`）でログイン可能です。
