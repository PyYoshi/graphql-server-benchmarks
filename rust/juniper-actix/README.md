# Juniper + Actix Web Implementation

## セットアップ

```bash
cd rust/juniper-actix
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

- GraphQL API: http://localhost:4007/graphql
- GraphQL Playground: http://localhost:4007/graphql
- ヘルスチェック: http://localhost:4007/health

## 特徴

- Juniper GraphQL クレートを使用
- Actix Web フレームワーク
- 非同期処理対応
- インメモリデータストア
- 共通スキーマとデータを使用
- GraphQL Playground統合

## テストクエリ

```bash
curl -X POST http://localhost:4007/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "query { users(limit: 5) { id name email } }"
  }'
```

## Actix Webの特徴

- 高性能なWebフレームワーク
- Actor システムベース
- 豊富なミドルウェア
- 型安全なハンドラー
- 非同期ファーストな設計