use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct User {
    pub id: String,
    pub email: String,
    pub username: String,
    pub name: String,
    pub bio: Option<String>,
    pub avatar: Option<String>,
    #[serde(rename = "createdAt")]
    pub created_at: String,
    #[serde(rename = "updatedAt")]
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Post {
    pub id: String,
    pub title: String,
    pub content: String,
    pub published: bool,
    #[serde(rename = "authorId")]
    pub author_id: String,
    #[serde(rename = "createdAt")]
    pub created_at: String,
    #[serde(rename = "updatedAt")]
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Comment {
    pub id: String,
    pub content: String,
    #[serde(rename = "authorId")]
    pub author_id: String,
    #[serde(rename = "postId")]
    pub post_id: String,
    #[serde(rename = "createdAt")]
    pub created_at: String,
    #[serde(rename = "updatedAt")]
    pub updated_at: String,
}

#[derive(Debug, Clone)]
pub struct DataStore {
    pub users: HashMap<String, User>,
    pub posts: HashMap<String, Post>,
    pub comments: HashMap<String, Comment>,
}

impl DataStore {
    pub fn new() -> Self {
        let users_json = include_str!("../../../data/users.json");
        let posts_json = include_str!("../../../data/posts.json");
        let comments_json = include_str!("../../../data/comments.json");

        let users_vec: Vec<User> = serde_json::from_str(users_json).expect("Failed to parse users.json");
        let posts_vec: Vec<Post> = serde_json::from_str(posts_json).expect("Failed to parse posts.json");
        let comments_vec: Vec<Comment> = serde_json::from_str(comments_json).expect("Failed to parse comments.json");

        let users = users_vec.into_iter().map(|u| (u.id.clone(), u)).collect();
        let posts = posts_vec.into_iter().map(|p| (p.id.clone(), p)).collect();
        let comments = comments_vec.into_iter().map(|c| (c.id.clone(), c)).collect();

        Self {
            users,
            posts,
            comments,
        }
    }

    pub fn get_user(&self, id: &str) -> Option<&User> {
        self.users.get(id)
    }

    pub fn get_users(&self, limit: usize, offset: usize) -> Vec<&User> {
        self.users
            .values()
            .skip(offset)
            .take(limit)
            .collect()
    }

    pub fn get_post(&self, id: &str) -> Option<&Post> {
        self.posts.get(id)
    }

    pub fn get_posts(&self, limit: usize, offset: usize) -> Vec<&Post> {
        self.posts
            .values()
            .skip(offset)
            .take(limit)
            .collect()
    }

    pub fn get_posts_by_user(&self, user_id: &str, limit: usize, offset: usize) -> Vec<&Post> {
        self.posts
            .values()
            .filter(|p| p.author_id == user_id)
            .skip(offset)
            .take(limit)
            .collect()
    }

    pub fn get_comment(&self, id: &str) -> Option<&Comment> {
        self.comments.get(id)
    }

    pub fn get_comments(&self, limit: usize, offset: usize) -> Vec<&Comment> {
        self.comments
            .values()
            .skip(offset)
            .take(limit)
            .collect()
    }

    pub fn get_comments_by_post(&self, post_id: &str, limit: usize, offset: usize) -> Vec<&Comment> {
        self.comments
            .values()
            .filter(|c| c.post_id == post_id)
            .skip(offset)
            .take(limit)
            .collect()
    }

    pub fn get_comments_by_user(&self, user_id: &str, limit: usize, offset: usize) -> Vec<&Comment> {
        self.comments
            .values()
            .filter(|c| c.author_id == user_id)
            .skip(offset)
            .take(limit)
            .collect()
    }

    pub fn count_posts_by_user(&self, user_id: &str) -> usize {
        self.posts.values().filter(|p| p.author_id == user_id).count()
    }

    pub fn count_comments_by_user(&self, user_id: &str) -> usize {
        self.comments.values().filter(|c| c.author_id == user_id).count()
    }

    pub fn count_comments_by_post(&self, post_id: &str) -> usize {
        self.comments.values().filter(|c| c.post_id == post_id).count()
    }
}