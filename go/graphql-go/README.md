# graphql-go Implementation

## セットアップ

```bash
cd go/graphql-go
go mod tidy
go build
```

## 実行

```bash
# 開発モード
go run main.go

# ビルド後実行（ベンチマーク用）
go build -o server main.go
./server
```

## エンドポイント

- GraphQL API: http://localhost:4006/graphql (POST)
- GraphQL Interface: http://localhost:4006/graphql (GET)
- ヘルスチェック: http://localhost:4006/health

## 特徴

- graphql-go ライブラリを使用
- 標準library net/httpサーバー
- プログラマティックなスキーマ定義
- インメモリデータストア
- 共通スキーマとデータを使用
- シンプルなGraphQLインターフェース

## テストクエリ

```bash
curl -X POST http://localhost:4006/graphql \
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
  "query": "query GetPostsWithComments { posts(limit: 5) { id title author { name } } }"
}
```

### 統計クエリ
```json
{
  "query": "query GetStats { stats { totalUsers totalPosts totalComments mostActiveUser { name } } }"
}
```

## graphql-goの特徴

- シンプルで直感的なAPI
- 関数型のリゾルバー定義
- 動的スキーマ構築
- 軽量なライブラリ
- 標準的なGoパターン