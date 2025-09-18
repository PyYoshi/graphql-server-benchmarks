package main

import (
	"log"
	"net/http"
	"os"

	"github.com/99designs/gqlgen/graphql/handler"
	"github.com/99designs/gqlgen/graphql/playground"
	"gqlgen-benchmark/data"
	"gqlgen-benchmark/graph"
)

const defaultPort = "8005"

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = defaultPort
	}

	// データストアの初期化
	store := data.NewDataStore()

	srv := handler.NewDefaultServer(graph.NewExecutableSchema(graph.Config{
		Resolvers: &graph.Resolver{
			DataStore: store,
		},
	}))

	// ヘルスチェックエンドポイント
	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		w.Write([]byte(`{"status":"ok"}`))
	})

	http.Handle("/", playground.Handler("GraphQL playground", "/query"))
	http.Handle("/query", srv)

	log.Printf("🚀 gqlgen server ready at http://localhost:%s/", port)
	log.Printf("📊 GraphQL playground available at http://localhost:%s/", port)
	log.Printf("💚 Health check available at http://localhost:%s/health", port)
	log.Fatal(http.ListenAndServe(":"+port, nil))
}