# async-graphql Implementation

## セットアップ

```bash
cd rust/async-graphql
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

- GraphQL API: http://localhost:4003/graphql
- GraphiQL Playground: http://localhost:4003/graphql
- ヘルスチェック: http://localhost:4003/health

## 特徴

- async-graphql クレートを使用
- Warp Web フレームワーク
- 非同期処理対応
- インメモリデータストア
- 共通スキーマとデータを使用
- GraphiQL統合

## テストクエリ

```bash
curl -X POST http://localhost:4003/graphql \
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

## パフォーマンス特徴

- コンパイル時最適化
- ゼロコスト抽象化
- メモリ安全性
- 非同期処理によるスケーラビリティ