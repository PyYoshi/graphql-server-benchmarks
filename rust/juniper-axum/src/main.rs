use axum::{
    extract::Extension,
    response::Json,
    routing::{get, post},
    Router,
};
use juniper::{EmptySubscription, RootNode};
use juniper_axum::{graphql, playground};
use std::sync::Arc;
use std::net::SocketAddr;
use tokio::net::TcpListener;

mod data;
mod schema;

use schema::{Query, Mutation, Context};

type Schema = RootNode<Query, Mutation, EmptySubscription<Context>>;

#[tokio::main]
async fn main() {
    let schema = Arc::new(RootNode::new(
        Query,
        Mutation,
        EmptySubscription::<Context>::new(),
    ));

    let port: u16 = std::env::var("PORT")
        .unwrap_or_else(|_| "8008".to_string())
        .parse()
        .expect("PORT must be a valid number");
    let addr = SocketAddr::from(([127, 0, 0, 1], port));

    let app = Router::new()
        .route(
            "/graphql",
            post(graphql::<Arc<Schema>>).get(playground("/graphql", None)),
        )
        .route("/", get(|| async { "Juniper + Axum GraphQL Server" }))
        .route("/health", get(|| async { 
            Json(serde_json::json!({
                "status": "ok",
                "server": "juniper-axum"
            }))
        }))
        .layer(Extension(schema));

    println!("🚀 Juniper + Axum server ready at http://{}/graphql", addr);
    println!("📊 GraphQL playground available at http://{}/graphql", addr);

    let listener = TcpListener::bind(&addr).await.unwrap();
    axum::serve(listener, app)
        .await
        .unwrap();
}