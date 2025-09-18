# Juniper + Rocket Implementation

## セットアップ

```bash
cd rust/juniper-rocket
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

- GraphQL API: http://localhost:4010/graphql
- GraphQL Playground: http://localhost:4010/graphql
- ヘルスチェック: http://localhost:4010/health

## 特徴

- Juniper GraphQL クレートを使用
- Rocket Web フレームワーク
- 型安全なルーティング
- インメモリデータストア
- 共通スキーマとデータを使用
- GraphQL Playground統合

## テストクエリ

```bash
curl -X POST http://localhost:4010/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "query { users(limit: 5) { id name email } }"
  }'
```

## Rocketの特徴

- 型安全なWebフレームワーク
- コードジェネレーション
- 宣言的なルーティング
- ガードシステム
- 開発者体験重視