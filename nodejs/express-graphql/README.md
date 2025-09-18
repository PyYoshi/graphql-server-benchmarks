# Express + express-graphql Implementation

## セットアップ

```bash
cd nodejs/express-graphql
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

- GraphQL API: http://localhost:4002/graphql
- GraphiQL Playground: http://localhost:4002/graphql
- ヘルスチェック: http://localhost:4002/health

## 特徴

- Express.js + express-graphqlを使用
- GraphiQLが組み込まれている
- buildSchemaを使用したスキーマ定義
- インメモリデータストア
- 共通スキーマとデータを使用

## テストクエリ

GraphiQLを使用するか、以下のようにcurlでテスト可能：

```bash
curl -X POST http://localhost:4002/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "query { users(limit: 5) { id name email } }"
  }'
```

## ベンチマーク用クエリ例

### シンプルクエリ
```graphql
query GetUsers {
  users(limit: 10) {
    id
    name
    email
  }
}
```

### 複雑なクエリ（リレーション込み）
```graphql
query GetPostsWithComments {
  posts(limit: 5) {
    id
    title
    author {
      name
    }
    comments(limit: 3) {
      content
      author {
        name
      }
    }
  }
}
```

### 統計クエリ（重い処理）
```graphql
query GetStats {
  stats {
    totalUsers
    totalPosts
    totalComments
    mostActiveUser {
      name
    }
    mostCommentedPost {
      title
    }
  }
}
```