# Juniper + Warp Implementation

## セットアップ

```bash
cd rust/juniper-warp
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

- GraphQL API: http://localhost:4004/graphql
- GraphQL Playground: http://localhost:4004/graphql
- ヘルスチェック: http://localhost:4004/health

## 特徴

- Juniper GraphQL クレートを使用
- Warp Web フレームワーク
- プロシージャマクロベースのスキーマ定義
- インメモリデータストア
- 共通スキーマとデータを使用
- GraphQL Playground統合

## テストクエリ

```bash
curl -X POST http://localhost:4004/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "query { users(limit: 5) { id name email } }"
  }'
```

## ベンチマーク用クエリ例

### シンプルクエリ
```json
{
  "query": "query GetUsers { users(limit: 10) { id name email } }"
}
```

### 複雑なクエリ
```json
{
  "query": "query GetPostsWithComments { posts(limit: 5) { id title } }"
}
```

### 統計クエリ
```json
{
  "query": "query GetStats { stats { totalUsers totalPosts totalComments } }"
}
```

## Juniperの特徴

- マクロベースの型安全なスキーマ定義
- コンパイル時検証
- Rustのエコシステムとの深い統合
- シンプルで直感的なAPI