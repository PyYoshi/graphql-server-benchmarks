use async_graphql::{Context, Object, Schema, SimpleObject, InputObject, Result};
use crate::data::{DataStore, User as DataUser, Post as DataPost, Comment as DataComment};

#[derive(SimpleObject, Clone)]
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

#[derive(SimpleObject, Clone)]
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

#[derive(SimpleObject, Clone)]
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

#[derive(SimpleObject)]
pub struct Stats {
    pub total_users: i32,
    pub total_posts: i32,
    pub total_comments: i32,
    pub most_active_user: Option<User>,
    pub most_commented_post: Option<Post>,
}

#[derive(InputObject)]
pub struct CreateUserInput {
    pub email: String,
    pub username: String,
    pub name: String,
    pub bio: Option<String>,
    pub avatar: Option<String>,
}

#[derive(InputObject)]
pub struct UpdateUserInput {
    pub email: Option<String>,
    pub username: Option<String>,
    pub name: Option<String>,
    pub bio: Option<String>,
    pub avatar: Option<String>,
}

#[derive(InputObject)]
pub struct CreatePostInput {
    pub title: String,
    pub content: String,
    pub published: Option<bool>,
    pub author_id: String,
}

#[derive(InputObject)]
pub struct UpdatePostInput {
    pub title: Option<String>,
    pub content: Option<String>,
    pub published: Option<bool>,
}

#[derive(InputObject)]
pub struct CreateCommentInput {
    pub content: String,
    pub author_id: String,
    pub post_id: String,
}

#[derive(InputObject)]
pub struct UpdateCommentInput {
    pub content: Option<String>,
}

pub struct Query;

#[Object]
impl Query {
    async fn user(&self, ctx: &Context<'_>, id: String) -> Option<User> {
        let store = ctx.data::<DataStore>().unwrap();
        store.get_user(&id).map(User::from)
    }

    async fn users(&self, ctx: &Context<'_>, limit: Option<i32>, offset: Option<i32>) -> Vec<User> {
        let store = ctx.data::<DataStore>().unwrap();
        let limit = limit.unwrap_or(10) as usize;
        let offset = offset.unwrap_or(0) as usize;
        store.get_users(limit, offset).into_iter().map(User::from).collect()
    }

    async fn post(&self, ctx: &Context<'_>, id: String) -> Option<Post> {
        let store = ctx.data::<DataStore>().unwrap();
        store.get_post(&id).map(Post::from)
    }

    async fn posts(&self, ctx: &Context<'_>, limit: Option<i32>, offset: Option<i32>) -> Vec<Post> {
        let store = ctx.data::<DataStore>().unwrap();
        let limit = limit.unwrap_or(10) as usize;
        let offset = offset.unwrap_or(0) as usize;
        store.get_posts(limit, offset).into_iter().map(Post::from).collect()
    }

    async fn posts_by_user(&self, ctx: &Context<'_>, user_id: String, limit: Option<i32>, offset: Option<i32>) -> Vec<Post> {
        let store = ctx.data::<DataStore>().unwrap();
        let limit = limit.unwrap_or(10) as usize;
        let offset = offset.unwrap_or(0) as usize;
        store.get_posts_by_user(&user_id, limit, offset).into_iter().map(Post::from).collect()
    }

    async fn comment(&self, ctx: &Context<'_>, id: String) -> Option<Comment> {
        let store = ctx.data::<DataStore>().unwrap();
        store.get_comment(&id).map(Comment::from)
    }

    async fn comments(&self, ctx: &Context<'_>, limit: Option<i32>, offset: Option<i32>) -> Vec<Comment> {
        let store = ctx.data::<DataStore>().unwrap();
        let limit = limit.unwrap_or(10) as usize;
        let offset = offset.unwrap_or(0) as usize;
        store.get_comments(limit, offset).into_iter().map(Comment::from).collect()
    }

    async fn comments_by_post(&self, ctx: &Context<'_>, post_id: String, limit: Option<i32>, offset: Option<i32>) -> Vec<Comment> {
        let store = ctx.data::<DataStore>().unwrap();
        let limit = limit.unwrap_or(10) as usize;
        let offset = offset.unwrap_or(0) as usize;
        store.get_comments_by_post(&post_id, limit, offset).into_iter().map(Comment::from).collect()
    }

    async fn stats(&self, ctx: &Context<'_>) -> Stats {
        let store = ctx.data::<DataStore>().unwrap();
        
        let total_users = store.users.len() as i32;
        let total_posts = store.posts.len() as i32;
        let total_comments = store.comments.len() as i32;

        // 最もアクティブなユーザー
        let most_active_user = store.users.values()
            .map(|user| {
                let posts_count = store.count_posts_by_user(&user.id);
                let comments_count = store.count_comments_by_user(&user.id);
                (user, posts_count + comments_count)
            })
            .max_by_key(|(_, activity)| *activity)
            .map(|(user, _)| User::from(user));

        // 最もコメントされた投稿
        let most_commented_post = store.posts.values()
            .map(|post| {
                let comment_count = store.count_comments_by_post(&post.id);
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

#[Object]
impl Mutation {
    async fn create_user(&self, _ctx: &Context<'_>, _input: CreateUserInput) -> Result<User> {
        // 簡易実装：実際のデータ変更は行わない
        Err("Mutations not implemented in benchmark version".into())
    }

    async fn update_user(&self, _ctx: &Context<'_>, _id: String, _input: UpdateUserInput) -> Result<User> {
        Err("Mutations not implemented in benchmark version".into())
    }

    async fn create_post(&self, _ctx: &Context<'_>, _input: CreatePostInput) -> Result<Post> {
        Err("Mutations not implemented in benchmark version".into())
    }

    async fn update_post(&self, _ctx: &Context<'_>, _id: String, _input: UpdatePostInput) -> Result<Post> {
        Err("Mutations not implemented in benchmark version".into())
    }

    async fn create_comment(&self, _ctx: &Context<'_>, _input: CreateCommentInput) -> Result<Comment> {
        Err("Mutations not implemented in benchmark version".into())
    }

    async fn update_comment(&self, _ctx: &Context<'_>, _id: String, _input: UpdateCommentInput) -> Result<Comment> {
        Err("Mutations not implemented in benchmark version".into())
    }
}

pub type AppSchema = Schema<Query, Mutation, async_graphql::EmptySubscription>;