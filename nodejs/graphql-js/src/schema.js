const fs = require('fs');
const path = require('path');
const { buildSchema } = require('graphql');
const { users, posts, comments, findById, findByField, paginate } = require('./data');

const schemaPath = path.join(__dirname, '../../../schema/schema.graphql');
const typeDefs = fs.readFileSync(schemaPath, 'utf8');

const schema = buildSchema(typeDefs);

const root = {
  // Query resolvers
  user: ({ id }) => findById(users, id),
  users: ({ limit, offset }) => paginate(users, limit, offset),
  
  post: ({ id }) => findById(posts, id),
  posts: ({ limit, offset }) => paginate(posts, limit, offset),
  postsByUser: ({ userId, limit, offset }) => {
    const userPosts = findByField(posts, 'authorId', userId);
    return paginate(userPosts, limit, offset);
  },
  
  comment: ({ id }) => findById(comments, id),
  comments: ({ limit, offset }) => paginate(comments, limit, offset),
  commentsByPost: ({ postId, limit, offset }) => {
    const postComments = findByField(comments, 'postId', postId);
    return paginate(postComments, limit, offset);
  },
  
  stats: () => {
    const totalUsers = users.length;
    const totalPosts = posts.length;
    const totalComments = comments.length;
    
    // 最もアクティブなユーザー（投稿数 + コメント数）
    const userActivity = users.map(user => {
      const userPosts = findByField(posts, 'authorId', user.id).length;
      const userComments = findByField(comments, 'authorId', user.id).length;
      return { user, activity: userPosts + userComments };
    });
    const mostActiveUser = userActivity.reduce((max, current) => 
      current.activity > max.activity ? current : max
    ).user;
    
    // 最もコメントされた投稿
    const postCommentCounts = posts.map(post => {
      const commentCount = findByField(comments, 'postId', post.id).length;
      return { post, commentCount };
    });
    const mostCommentedPost = postCommentCounts.reduce((max, current) =>
      current.commentCount > max.commentCount ? current : max
    ).post;
    
    return {
      totalUsers,
      totalPosts,
      totalComments,
      mostActiveUser,
      mostCommentedPost
    };
  },
  
  // Mutation resolvers
  createUser: ({ input }) => {
    const newUser = {
      id: String(users.length + 1),
      ...input,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    users.push(newUser);
    return newUser;
  },
  
  updateUser: ({ id, input }) => {
    const userIndex = users.findIndex(user => user.id === id);
    if (userIndex === -1) throw new Error('User not found');
    
    users[userIndex] = {
      ...users[userIndex],
      ...input,
      updatedAt: new Date().toISOString()
    };
    return users[userIndex];
  },
  
  createPost: ({ input }) => {
    const newPost = {
      id: String(posts.length + 1),
      ...input,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    posts.push(newPost);
    return newPost;
  },
  
  updatePost: ({ id, input }) => {
    const postIndex = posts.findIndex(post => post.id === id);
    if (postIndex === -1) throw new Error('Post not found');
    
    posts[postIndex] = {
      ...posts[postIndex],
      ...input,
      updatedAt: new Date().toISOString()
    };
    return posts[postIndex];
  },
  
  createComment: ({ input }) => {
    const newComment = {
      id: String(comments.length + 1),
      ...input,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    comments.push(newComment);
    return newComment;
  },
  
  updateComment: ({ id, input }) => {
    const commentIndex = comments.findIndex(comment => comment.id === id);
    if (commentIndex === -1) throw new Error('Comment not found');
    
    comments[commentIndex] = {
      ...comments[commentIndex],
      ...input,
      updatedAt: new Date().toISOString()
    };
    return comments[commentIndex];
  }
};

module.exports = { schema, root };