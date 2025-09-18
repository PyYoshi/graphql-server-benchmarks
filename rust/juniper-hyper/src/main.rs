use hyper::service::service_fn;
use hyper::{body::Incoming, Method, Request, Response, StatusCode};
use hyper_util::rt::{TokioIo, TokioExecutor};
use hyper_util::server::conn::auto::Builder as ConnBuilder;
use juniper::{EmptySubscription, RootNode};
use juniper_hyper::{graphql, playground};
use tokio::net::TcpListener;
use std::sync::Arc;
use std::convert::Infallible;

mod data;
mod schema;

use data::DataStore;
use schema::{Query, Mutation, Context};

type Schema = RootNode<Query, Mutation, EmptySubscription<Context>>;

async fn handle_request(
    req: Request<Incoming>,
    schema: Arc<Schema>,
) -> Result<Response<String>, Infallible> {
    let context = Arc::new(Context {
        store: DataStore::new(),
    });

    match (req.method(), req.uri().path()) {
        (&Method::GET, "/") => {
            let body = "Juniper + Hyper GraphQL Server";
            Ok(Response::builder()
                .header("content-type", "text/plain")
                .body(body.to_string())
                .unwrap())
        },
        (&Method::GET, "/graphql") => {
            Ok(playground("/graphql", None).await)
        },
        (&Method::POST, "/graphql") => {
            Ok(graphql(schema, context, req).await)
        },
        (&Method::GET, "/health") => {
            let body = r#"{"status":"ok","server":"juniper-hyper"}"#;
            Ok(Response::builder()
                .header("content-type", "application/json")
                .body(body.to_string())
                .unwrap())
        },
        _ => {
            Ok(Response::builder()
                .status(StatusCode::NOT_FOUND)
                .body("Not Found".to_string())
                .unwrap())
        }
    }
}

#[tokio::main]
async fn main() {
    let schema = Arc::new(Schema::new(
        Query,
        Mutation,
        EmptySubscription::<Context>::new(),
    ));

    let port: u16 = std::env::var("PORT")
        .unwrap_or_else(|_| "8009".to_string())
        .parse()
        .expect("PORT must be a valid number");
    let addr = std::net::SocketAddr::from(([127, 0, 0, 1], port));

    let listener = TcpListener::bind(&addr).await.unwrap();
    println!("🚀 Juniper + Hyper server ready at http://localhost:{}/graphql", port);
    println!("📊 GraphQL interface available at http://localhost:{}/graphql", port);

    loop {
        let (stream, _) = listener.accept().await.unwrap();
        let schema = schema.clone();

        tokio::task::spawn(async move {
            let io = TokioIo::new(stream);
            let service = service_fn(move |req| {
                handle_request(req, schema.clone())
            });

            if let Err(err) = ConnBuilder::new(TokioExecutor::new())
                .serve_connection(io, service)
                .await
            {
                eprintln!("Error serving connection: {:?}", err);
            }
        });
    }
}