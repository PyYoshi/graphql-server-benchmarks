use std::convert::Infallible;
use async_graphql::{Schema, EmptySubscription, http::GraphiQLSource};
use async_graphql_warp::{GraphQLBadRequest, GraphQLResponse};
use warp::{Filter, Rejection, Reply, http::Response as HttpResponse};

mod data;
mod schema;

use data::DataStore;
use schema::{Query, Mutation, AppSchema};

#[tokio::main]
async fn main() {
    // データストアの初期化
    let store = DataStore::new();
    
    // GraphQLスキーマの作成
    let schema = Schema::build(Query, Mutation, EmptySubscription)
        .data(store)
        .finish();

    // GraphQL エンドポイント
    let graphql_route = async_graphql_warp::graphql(schema)
        .and_then(
            |(schema, request): (AppSchema, async_graphql::Request)| async move {
                let resp = schema.execute(request).await;
                Ok::<_, Infallible>(GraphQLResponse::from(resp))
            },
        );

    // GraphiQL プレイグラウンド
    let graphiql_route = warp::path("graphql")
        .and(warp::get())
        .map(|| {
            HttpResponse::builder()
                .header("content-type", "text/html")
                .body(
                    GraphiQLSource::build()
                        .endpoint("/graphql")
                        .finish(),
                )
        });

    // ヘルスチェック
    let health_route = warp::path("health")
        .and(warp::get())
        .map(|| {
            warp::reply::json(&serde_json::json!({
                "status": "ok",
                "server": "async-graphql"
            }))
        });

    // ルートエンドポイント
    let root_route = warp::path::end()
        .and(warp::get())
        .map(|| {
            warp::reply::json(&serde_json::json!({
                "message": "async-graphql server is running",
                "graphql": "/graphql",
                "playground": "/graphql (GraphiQL)"
            }))
        });

    let routes = graphiql_route
        .or(graphql_route)
        .or(health_route)
        .or(root_route)
        .recover(|err: Rejection| async move {
            if let Some(GraphQLBadRequest(err)) = err.find() {
                return Ok::<_, Infallible>(warp::reply::with_status(
                    err.to_string(),
                    warp::http::StatusCode::BAD_REQUEST,
                ).into_response());
            }

            Ok(warp::reply::with_status(
                "INTERNAL_SERVER_ERROR".to_string(),
                warp::http::StatusCode::INTERNAL_SERVER_ERROR,
            ).into_response())
        });

    let port: u16 = std::env::var("PORT")
        .unwrap_or_else(|_| "8003".to_string())
        .parse()
        .expect("PORT must be a valid number");

    println!("🚀 async-graphql server ready at http://localhost:{}/graphql", port);
    println!("📊 GraphiQL available at http://localhost:{}/graphql", port);

    warp::serve(routes)
        .run(([127, 0, 0, 1], port))
        .await;
}