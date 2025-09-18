# Juniper + Hyper Implementation

## セットアップ

```bash
cd rust/juniper-hyper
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

- GraphQL API: http://localhost:4009/graphql
- GraphQL Playground: http://localhost:4009/graphql
- ヘルスチェック: http://localhost:4009/health

## 特徴

- Juniper GraphQL クレートを使用
- Hyper HTTP ライブラリ（低レベル）
- 非同期処理対応
- インメモリデータストア
- 共通スキーマとデータを使用
- GraphQL Playground統合

## テストクエリ

```bash
curl -X POST http://localhost:4009/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "query { users(limit: 5) { id name email } }"
  }'
```

## Hyperの特徴

- 低レベルHTTPライブラリ
- 最小限のオーバーヘッド
- 高度なカスタマイズ性
- パフォーマンス重視
- tokioネイティブ