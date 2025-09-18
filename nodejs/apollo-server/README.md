# Apollo Server Implementation

## セットアップ

```bash
cd nodejs/apollo-server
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

- GraphQL API: http://localhost:4000/
- GraphQL Playground: http://localhost:4000/

## 特徴

- Apollo Server v4を使用
- スタンドアロンサーバー構成
- インメモリデータストア
- 共通スキーマとデータを使用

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