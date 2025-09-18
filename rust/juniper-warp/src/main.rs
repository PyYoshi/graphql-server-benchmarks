use std::sync::Arc;
use warp::{Filter, http::StatusCode};
use juniper::{EmptySubscription, RootNode};
use juniper_warp::{make_graphql_filter_sync, playground_filter};

mod data;
mod schema;

use data::DataStore;
use schema::{Query, Mutation, Context};

type Schema = RootNode<Query, Mutation, EmptySubscription<Context>>;

#[tokio::main]
async fn main() {
    let schema = Arc::new(Schema::new(
        Query,
        Mutation,
        EmptySubscription::<Context>::new(),
    ));

    let port: u16 = std::env::var("PORT")
        .unwrap_or_else(|_| "8004".to_string())
        .parse()
        .expect("PORT must be a valid number");

    let context = Context {
        store: DataStore::new(),
    };

    // GraphQL エンドポイント
    let context_extractor = warp::any().map(move || context.clone());
    let graphql_route = warp::path("graphql")
        .and(make_graphql_filter_sync(schema.clone(), context_extractor));

    // GraphQL Playground
    let playground_route = warp::path("graphql")
        .and(warp::get())
        .and(playground_filter("/graphql", None));

    // ヘルスチェック
    let health_route = warp::path("health")
        .and(warp::get())
        .map(|| {
            warp::reply::json(&serde_json::json!({
                "status": "ok",
                "server": "juniper-warp"
            }))
        });

    // ルートエンドポイント
    let root_route = warp::path::end()
        .and(warp::get())
        .map(|| {
            warp::reply::json(&serde_json::json!({
                "message": "Juniper + Warp server is running",
                "graphql": "/graphql",
                "playground": "/graphql (GraphQL Interface)"
            }))
        });

    let routes = graphql_route
        .or(playground_route)
        .or(health_route)
        .or(root_route);

    println!("🚀 Juniper + Warp server ready at http://localhost:{}/graphql", port);
    println!("📊 GraphQL interface available at http://localhost:{}/graphql", port);

    warp::serve(routes)
        .run(([127, 0, 0, 1], port))
        .await;
}

