use juniper::{Context as JuniperContext, FieldResult, GraphQLObject, GraphQLInputObject, EmptySubscription, RootNode};
use crate::data::{DataStore, User as DataUser, Post as DataPost, Comment as DataComment};

#[derive(Clone)]
pub struct Context {
    pub store: DataStore,
}

impl JuniperContext for Context {}

#[derive(GraphQLObject, Clone)]
pub struct User {
    pub id: String,
    pub email: String,
    pub username: String,
    pub name: String,
    pub bio: Option<String>,
    pub avatar: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

impl From<&DataUser> for User {
    fn from(user: &DataUser) -> Self {
        Self {
            id: user.id.clone(),
            email: user.email.clone(),
            username: user.username.clone(),
            name: user.name.clone(),
            bio: user.bio.clone(),
            avatar: user.avatar.clone(),
            created_at: user.created_at.clone(),
            updated_at: user.updated_at.clone(),
        }
    }
}

#[derive(GraphQLObject, Clone)]
pub struct Post {
    pub id: String,
    pub title: String,
    pub content: String,
    pub published: bool,
    pub created_at: String,
    pub updated_at: String,
}

impl From<&DataPost> for Post {
    fn from(post: &DataPost) -> Self {
        Self {
            id: post.id.clone(),
            title: post.title.clone(),
            content: post.content.clone(),
            published: post.published,
            created_at: post.created_at.clone(),
            updated_at: post.updated_at.clone(),
        }
    }
}

#[derive(GraphQLObject, Clone)]
pub struct Comment {
    pub id: String,
    pub content: String,
    pub created_at: String,
    pub updated_at: String,
}

impl From<&DataComment> for Comment {
    fn from(comment: &DataComment) -> Self {
        Self {
            id: comment.id.clone(),
            content: comment.content.clone(),
            created_at: comment.created_at.clone(),
            updated_at: comment.updated_at.clone(),
        }
    }
}

#[derive(GraphQLObject)]
pub struct Stats {
    pub total_users: i32,
    pub total_posts: i32,
    pub total_comments: i32,
    pub most_active_user: Option<User>,
    pub most_commented_post: Option<Post>,
}

#[derive(GraphQLInputObject)]
pub struct CreateUserInput {
    pub email: String,
    pub username: String,
    pub name: String,
    pub bio: Option<String>,
    pub avatar: Option<String>,
}

#[derive(GraphQLInputObject)]
pub struct UpdateUserInput {
    pub email: Option<String>,
    pub username: Option<String>,
    pub name: Option<String>,
    pub bio: Option<String>,
    pub avatar: Option<String>,
}

#[derive(GraphQLInputObject)]
pub struct CreatePostInput {
    pub title: String,
    pub content: String,
    pub published: Option<bool>,
    pub author_id: String,
}

#[derive(GraphQLInputObject)]
pub struct UpdatePostInput {
    pub title: Option<String>,
    pub content: Option<String>,
    pub published: Option<bool>,
}

#[derive(GraphQLInputObject)]
pub struct CreateCommentInput {
    pub content: String,
    pub author_id: String,
    pub post_id: String,
}

#[derive(GraphQLInputObject)]
pub struct UpdateCommentInput {
    pub content: Option<String>,
}

pub struct Query;

#[juniper::graphql_object(context = Context)]
impl Query {
    fn user(context: &Context, id: String) -> Option<User> {
        context.store.get_user(&id).map(User::from)
    }

    fn users(context: &Context, limit: Option<i32>, offset: Option<i32>) -> Vec<User> {
        let limit = limit.unwrap_or(10) as usize;
        let offset = offset.unwrap_or(0) as usize;
        context.store.get_users(limit, offset).into_iter().map(User::from).collect()
    }

    fn post(context: &Context, id: String) -> Option<Post> {
        context.store.get_post(&id).map(Post::from)
    }

    fn posts(context: &Context, limit: Option<i32>, offset: Option<i32>) -> Vec<Post> {
        let limit = limit.unwrap_or(10) as usize;
        let offset = offset.unwrap_or(0) as usize;
        context.store.get_posts(limit, offset).into_iter().map(Post::from).collect()
    }

    fn posts_by_user(context: &Context, user_id: String, limit: Option<i32>, offset: Option<i32>) -> Vec<Post> {
        let limit = limit.unwrap_or(10) as usize;
        let offset = offset.unwrap_or(0) as usize;
        context.store.get_posts_by_user(&user_id, limit, offset).into_iter().map(Post::from).collect()
    }

    fn comment(context: &Context, id: String) -> Option<Comment> {
        context.store.get_comment(&id).map(Comment::from)
    }

    fn comments(context: &Context, limit: Option<i32>, offset: Option<i32>) -> Vec<Comment> {
        let limit = limit.unwrap_or(10) as usize;
        let offset = offset.unwrap_or(0) as usize;
        context.store.get_comments(limit, offset).into_iter().map(Comment::from).collect()
    }

    fn comments_by_post(context: &Context, post_id: String, limit: Option<i32>, offset: Option<i32>) -> Vec<Comment> {
        let limit = limit.unwrap_or(10) as usize;
        let offset = offset.unwrap_or(0) as usize;
        context.store.get_comments_by_post(&post_id, limit, offset).into_iter().map(Comment::from).collect()
    }

    fn stats(context: &Context) -> Stats {
        let total_users = context.store.users.len() as i32;
        let total_posts = context.store.posts.len() as i32;
        let total_comments = context.store.comments.len() as i32;

        // 最もアクティブなユーザー
        let most_active_user = context.store.users.values()
            .map(|user| {
                let posts_count = context.store.count_posts_by_user(&user.id);
                let comments_count = context.store.count_comments_by_user(&user.id);
                (user, posts_count + comments_count)
            })
            .max_by_key(|(_, activity)| *activity)
            .map(|(user, _)| User::from(user));

        // 最もコメントされた投稿
        let most_commented_post = context.store.posts.values()
            .map(|post| {
                let comment_count = context.store.count_comments_by_post(&post.id);
                (post, comment_count)
            })
            .max_by_key(|(_, count)| *count)
            .map(|(post, _)| Post::from(post));

        Stats {
            total_users,
            total_posts,
            total_comments,
            most_active_user,
            most_commented_post,
        }
    }
}

pub struct Mutation;

#[juniper::graphql_object(context = Context)]
impl Mutation {
    fn create_user(_context: &Context, _input: CreateUserInput) -> FieldResult<User> {
        Err("Mutations not implemented in benchmark version".into())
    }

    fn update_user(_context: &Context, _id: String, _input: UpdateUserInput) -> FieldResult<User> {
        Err("Mutations not implemented in benchmark version".into())
    }

    fn create_post(_context: &Context, _input: CreatePostInput) -> FieldResult<Post> {
        Err("Mutations not implemented in benchmark version".into())
    }

    fn update_post(_context: &Context, _id: String, _input: UpdatePostInput) -> FieldResult<Post> {
        Err("Mutations not implemented in benchmark version".into())
    }

    fn create_comment(_context: &Context, _input: CreateCommentInput) -> FieldResult<Comment> {
        Err("Mutations not implemented in benchmark version".into())
    }

    fn update_comment(_context: &Context, _id: String, _input: UpdateCommentInput) -> FieldResult<Comment> {
        Err("Mutations not implemented in benchmark version".into())
    }
}

pub type Schema = RootNode<Query, Mutation, EmptySubscription<Context>>;