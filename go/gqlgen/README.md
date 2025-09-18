# gqlgen Implementation

## セットアップ

```bash
cd go/gqlgen
go mod tidy
go build
```

## 実行

```bash
# 開発モード
go run server.go

# ビルド後実行（ベンチマーク用）
go build -o server server.go
./server
```

## エンドポイント

- GraphQL API: http://localhost:4005/query
- GraphQL Playground: http://localhost:4005/

## 特徴

- gqlgen ライブラリを使用
- コードジェネレーションによる型安全性
- 標準library net/httpサーバー
- インメモリデータストア
- 共通スキーマとデータを使用
- GraphQL Playground統合

## テストクエリ

```bash
curl -X POST http://localhost:4005/query \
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
  "query": "query GetPostsWithComments { posts(limit: 5) { id title author { name } comments(limit: 3) { content } } }"
}
```

### 統計クエリ
```json
{
  "query": "query GetStats { stats { totalUsers totalPosts totalComments mostActiveUser { name } } }"
}
```

## gqlgenの特徴

- スキーマファーストのアプローチ
- コンパイル時型チェック
- 自動コード生成
- 高いパフォーマンス
- Goの慣用的なコード