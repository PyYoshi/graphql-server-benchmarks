# GraphQL Server Benchmarks

このディレクトリには、GraphQLサーバーのパフォーマンステストを実行するためのツールが含まれています。

## 構成

```
benchmarks/
├── queries/                 # テスト用GraphQLクエリ
│   ├── simple.graphql      # シンプルなクエリ
│   ├── complex.graphql     # 複雑な関係を含むクエリ
│   ├── stats.graphql       # 重い計算を含むクエリ
│   └── mixed.graphql       # 複数のクエリを組み合わせ
├── scripts/                # ベンチマーク実行スクリプト
│   ├── package.json        # Node.js依存関係
│   ├── config.js           # ベンチマーク設定
│   ├── utils.js            # ユーティリティ関数
│   ├── benchmark.js        # メインベンチマークスクリプト
│   ├── single-benchmark.js # 単一サーバーベンチマーク
│   ├── analyze-results.js  # 結果分析ツール
│   └── run-benchmarks.sh   # 全自動実行スクリプト
└── results/                # ベンチマーク結果（自動生成）
```

## クイックスタート

### 1. 依存関係のインストール

```bash
cd benchmarks/scripts
npm install
```

### 2. 全自動ベンチマーク実行

```bash
# プロジェクトルートから
./benchmarks/scripts/run-benchmarks.sh
```

このスクリプトは以下を自動実行します：
- 全サーバーのビルド
- 全サーバーの起動
- 全クエリタイプでのベンチマーク実行
- サーバーの停止
- 結果の保存

### 3. 結果の分析

```bash
cd benchmarks/scripts
node analyze-results.js
```

## 詳細な使用方法

### 特定のサーバーのみベンチマーク

```bash
# Node.jsサーバーのみ
./benchmarks/scripts/run-benchmarks.sh --nodejs-only

# Rustサーバーのみ
./benchmarks/scripts/run-benchmarks.sh --rust-only

# 特定のサーバー
./benchmarks/scripts/run-benchmarks.sh --servers "apollo-server,async-graphql,gqlgen"
```

### 単一サーバーの詳細テスト

```bash
cd benchmarks/scripts

# Apollo Serverをシンプルクエリでテスト
node single-benchmark.js --server apollo-server --query simple --detailed

# async-graphqlを統計クエリでテスト
node single-benchmark.js --server async-graphql --query stats --duration 60
```

### カスタムベンチマーク設定

```bash
# 60秒間、50接続で実行
./benchmarks/scripts/run-benchmarks.sh --duration 60 --connections 50

# ウォームアップなしで実行
./benchmarks/scripts/run-benchmarks.sh --warmup 0

# 特定のクエリタイプのみ
./benchmarks/scripts/run-benchmarks.sh --queries "simple,complex"
```

## ベンチマーク設定

### サーバー一覧

| サーバー | 言語 | フレームワーク | ポート |
|----------|------|----------------|--------|
| apollo-server | Node.js | Apollo Server | 4000 |
| graphql-js | Node.js | GraphQL.js | 4001 |
| express-graphql | Node.js | Express + GraphQL | 4002 |
| async-graphql | Rust | async-graphql + Warp | 4003 |
| juniper-warp | Rust | juniper + Warp | 4004 |
| gqlgen | Go | gqlgen | 4005 |
| graphql-go | Go | graphql-go | 4006 |
| juniper-actix | Rust | juniper + Actix Web | 4007 |
| juniper-axum | Rust | juniper + Axum | 4008 |
| juniper-hyper | Rust | juniper + Hyper | 4009 |
| juniper-rocket | Rust | juniper + Rocket | 4010 |

### クエリタイプ

1. **Simple**: 基本的なユーザーリストクエリ
2. **Complex**: 投稿とコメントの関係を含む複雑なクエリ
3. **Stats**: CPU集約的な統計計算クエリ
4. **Mixed**: 複数のクエリを組み合わせたもの

### デフォルト設定

- **実行時間**: 30秒
- **接続数**: 10
- **ウォームアップ**: 5秒
- **タイムアウト**: 10秒

## 結果の分析

### 表形式での表示

```bash
node analyze-results.js --format table --sort rps
```

### JSON形式でのエクスポート

```bash
node analyze-results.js --format json > results.json
```

### CSV形式でのエクスポート

```bash
node analyze-results.js --format csv > results.csv
```

### フィルタリング

```bash
# 特定のクエリタイプのみ
node analyze-results.js --query simple

# 特定の言語のみ
node analyze-results.js --language Rust

# 特定の結果ファイルを分析
node analyze-results.js --file ../results/benchmark-2024-01-01T12-00-00.json
```

## 測定指標

各ベンチマークで以下の指標を測定します：

- **RPS (Requests Per Second)**: 1秒あたりのリクエスト数
- **Latency**: レスポンス時間
  - 平均レスポンス時間
  - 50th パーセンタイル (P50)
  - 95th パーセンタイル (P95)
  - 99th パーセンタイル (P99)
- **Throughput**: 1秒あたりのバイト数
- **Error Rate**: エラー率

## トラブルシューティング

### サーバーが起動しない

1. ポートが既に使用されていないか確認
```bash
lsof -i :4000-4010
```

2. 依存関係がインストールされているか確認
```bash
# Node.js
cd nodejs/apollo-server && npm install

# Rust
cd rust/async-graphql && cargo build

# Go
cd go/gqlgen && go build
```

### ベンチマークが失敗する

1. サーバーのヘルスチェック
```bash
curl http://localhost:4000/health
```

2. 手動でのクエリテスト
```bash
curl -X POST http://localhost:4000/graphql \
  -H "Content-Type: application/json" \
  -d '{"query": "query { users(limit: 1) { id name } }"}'
```

## 高度な使用方法

### カスタムクエリの追加

1. `benchmarks/queries/` にGraphQLファイルを追加
2. `config.js` の `QUERIES` オブジェクトに設定を追加
3. ベンチマークを実行

### 新しいサーバーの追加

1. サーバー実装を作成
2. `config.js` の `SERVERS` 配列に設定を追加
3. `run-benchmarks.sh` にビルド・起動ロジックを追加

### 結果の継続的な監視

```bash
# 定期的にベンチマークを実行
watch -n 300 './benchmarks/scripts/run-benchmarks.sh --duration 15'
```