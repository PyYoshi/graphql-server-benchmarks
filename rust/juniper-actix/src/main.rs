use actix_web::{web, App, HttpServer, Result as ActixResult, HttpResponse, middleware::Logger};
use juniper::{EmptySubscription, RootNode};
use juniper_actix::{graphql_handler, playground_handler};

mod data;
mod schema;

use data::DataStore;
use schema::{Query, Mutation, Context, Schema};

async fn playground() -> ActixResult<HttpResponse> {
    playground_handler("/graphql", Some("/subscriptions")).await
}

async fn graphql(
    req: actix_web::HttpRequest,
    payload: actix_web::web::Payload,
    schema: web::Data<Schema>,
) -> ActixResult<HttpResponse> {
    let context = Context {
        store: DataStore::new(),
    };
    graphql_handler(&schema, &context, req, payload).await
}

async fn health() -> ActixResult<HttpResponse> {
    Ok(HttpResponse::Ok().json(serde_json::json!({
        "status": "ok",
        "server": "juniper-actix"
    })))
}

async fn root() -> ActixResult<HttpResponse> {
    Ok(HttpResponse::Ok().json(serde_json::json!({
        "message": "Juniper + Actix Web server is running",
        "graphql": "/graphql",
        "playground": "/graphql (GraphQL Playground)"
    })))
}

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    env_logger::init();

    let schema = web::Data::new(Schema::new(
        Query,
        Mutation,
        EmptySubscription::<Context>::new(),
    ));

    let port: u16 = std::env::var("PORT")
        .unwrap_or_else(|_| "8007".to_string())
        .parse()
        .expect("PORT must be a valid number");
    let addr = format!("127.0.0.1:{}", port);

    println!("🚀 Juniper + Actix Web server ready at http://localhost:{}/graphql", port);
    println!("📊 GraphQL Playground available at http://localhost:{}/graphql", port);

    HttpServer::new(move || {
        App::new()
            .app_data(schema.clone())
            .service(web::resource("/graphql").route(web::post().to(graphql)).route(web::get().to(playground)))
            .service(web::resource("/health").route(web::get().to(health)))
            .service(web::resource("/").route(web::get().to(root)))
            .wrap(Logger::default())
    })
    .bind(addr)?
    .run()
    .await
}