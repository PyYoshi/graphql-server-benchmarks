package main

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"

	"graphql-go-benchmark/schema"
	"github.com/graphql-go/graphql"
)

func executeQuery(query string, schema graphql.Schema) *graphql.Result {
	result := graphql.Do(graphql.Params{
		Schema:        schema,
		RequestString: query,
	})
	return result
}

func main() {
	http.HandleFunc("/graphql", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == "GET" {
			// GraphiQL interface
			w.Header().Set("Content-Type", "text/html")
			w.Write([]byte(`
<!DOCTYPE html>
<html>
<head>
    <title>GraphQL Playground</title>
    <style>
        body { margin: 0; font-family: Arial, sans-serif; }
        .container { padding: 20px; }
        .info { background: #f5f5f5; padding: 15px; border-radius: 5px; margin-bottom: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="info">
            <h2>GraphQL-Go Server</h2>
            <p>Server is running at <code>/graphql</code></p>
            <p>Send POST requests with GraphQL queries to this endpoint.</p>
        </div>
        <h3>Example Query:</h3>
        <pre>
curl -X POST http://localhost/graphql \
  -H "Content-Type: application/json" \
  -d '{"query": "query { users(limit: 5) { id name email } }"}'
        </pre>
    </div>
</body>
</html>
			`))
			return
		}

		if r.Method != "POST" {
			http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
			return
		}

		var requestBody struct {
			Query string `json:"query"`
		}

		if err := json.NewDecoder(r.Body).Decode(&requestBody); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		result := executeQuery(requestBody.Query, schema.Schema)
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(result)
	})

	http.HandleFunc("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{
			"status": "ok",
			"server": "graphql-go",
		})
	})

	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]interface{}{
			"message": "graphql-go server is running",
			"graphql": "/graphql",
			"health":  "/health",
		})
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8006"
	}
	
	fmt.Printf("🚀 graphql-go server ready at http://localhost:%s/graphql\n", port)
	fmt.Printf("📊 GraphQL interface available at http://localhost:%s/graphql\n", port)
	log.Fatal(http.ListenAndServe(":"+port, nil))
}