# GraphQL.js Vanilla Implementation

## セットアップ

```bash
cd nodejs/graphql-js
npm install
```

## 実行

```bash
# 開発モード
npm run dev

# 本番モード
npm start
```

## エンドポイント

- GraphQL API: http://localhost:4001/graphql (POST)
- ヘルスチェック: http://localhost:4001/health

## 特徴

- GraphQL.js（vanilla）を使用
- Express.jsでHTTPサーバー構成
- buildSchemaを使用したスキーマ定義
- インメモリデータストア
- 共通スキーマとデータを使用

## テストクエリ

```bash
curl -X POST http://localhost:4001/graphql \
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
  "query": "query GetPostsWithComments { posts(limit: 5) { id title comments(limit: 3) { content } } }"
}
```

### 統計クエリ
```json
{
  "query": "query GetStats { stats { totalUsers totalPosts totalComments } }"
}
```