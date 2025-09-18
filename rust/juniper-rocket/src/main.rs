#[macro_use]
extern crate rocket;

use juniper::{EmptySubscription, RootNode};
use juniper_rocket::{GraphQLRequest, GraphQLResponse};
use rocket::response::content::RawHtml;
use rocket::{State, serde::json::Json};

mod data;
mod schema;

use data::DataStore;
use schema::{Query, Mutation, Context};

type SchemaState = RootNode<Query, Mutation, EmptySubscription<Context>>;

#[get("/")]
fn index() -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "message": "Juniper + Rocket server is running",
        "graphql": "/graphql",
        "playground": "/graphql (GraphQL Playground)"
    }))
}

#[get("/health")]
fn health() -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "status": "ok",
        "server": "juniper-rocket"
    }))
}

#[get("/graphql")]
fn get_graphql_handler() -> RawHtml<String> {
    RawHtml(r#"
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
            <h2>Juniper + Rocket GraphQL Server</h2>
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
    "#.to_string())
}

#[post("/graphql", data = "<request>")]
fn post_graphql_handler(
    request: GraphQLRequest,
    schema: &State<SchemaState>,
) -> GraphQLResponse {
    let context = Context {
        store: DataStore::new(),
    };
    request.execute_sync(schema, &context)
}

#[launch]
fn rocket() -> _ {
    let schema = SchemaState::new(
        Query,
        Mutation,
        EmptySubscription::<Context>::new(),
    );

    let port: u16 = std::env::var("PORT")
        .unwrap_or_else(|_| "8010".to_string())
        .parse()
        .expect("PORT must be a valid number");

    println!("🚀 Juniper + Rocket server ready at http://localhost:{}/graphql", port);
    println!("📊 GraphQL Playground available at http://localhost:{}/graphql", port);

    rocket::build()
        .manage(schema)
        .mount("/", routes![
            index,
            health,
            get_graphql_handler,
            post_graphql_handler
        ])
        .configure(rocket::Config {
            port,
            ..rocket::Config::default()
        })
}