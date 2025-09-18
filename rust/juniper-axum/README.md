# Juniper + Axum Implementation

## セットアップ

```bash
cd rust/juniper-axum
cargo build --release
```

## 実行

```bash
# 開発モード
cargo run

# リリースモード（ベンチマーク用）
cargo run --release
```

## エンドポイント

- GraphQL API: http://localhost:4008/graphql
- GraphQL Interface: http://localhost:4008/graphql
- ヘルスチェック: http://localhost:4008/health

## 特徴

- Juniper GraphQL クレートを使用
- Axum Web フレームワーク
- 非同期処理対応
- インメモリデータストア
- 共通スキーマとデータを使用
- シンプルなGraphQLインターフェース

## テストクエリ

```bash
curl -X POST http://localhost:4008/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "query { users(limit: 5) { id name email } }"
  }'
```

## Axumの特徴

- モダンな非同期Webフレームワーク
- tokio/hyperエコシステム
- 型安全なルーティング
- エクストラクターパターン
- 軽量で高速