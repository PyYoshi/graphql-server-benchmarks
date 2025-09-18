const { users, posts, comments, findById, findByField, paginate } = require('./data');

const resolvers = {
  Query: {
    user: (parent, { id }) => findById(users, id),
    users: (parent, { limit, offset }) => paginate(users, limit, offset),
    
    post: (parent, { id }) => findById(posts, id),
    posts: (parent, { limit, offset }) => paginate(posts, limit, offset),
    postsByUser: (parent, { userId, limit, offset }) => {
      const userPosts = findByField(posts, 'authorId', userId);
      return paginate(userPosts, limit, offset);
    },
    
    comment: (parent, { id }) => findById(comments, id),
    comments: (parent, { limit, offset }) => paginate(comments, limit, offset),
    commentsByPost: (parent, { postId, limit, offset }) => {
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
    }
  },
  
  Mutation: {
    createUser: (parent, { input }) => {
      const newUser = {
        id: String(users.length + 1),
        ...input,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      users.push(newUser);
      return newUser;
    },
    
    updateUser: (parent, { id, input }) => {
      const userIndex = users.findIndex(user => user.id === id);
      if (userIndex === -1) throw new Error('User not found');
      
      users[userIndex] = {
        ...users[userIndex],
        ...input,
        updatedAt: new Date().toISOString()
      };
      return users[userIndex];
    },
    
    createPost: (parent, { input }) => {
      const newPost = {
        id: String(posts.length + 1),
        ...input,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      posts.push(newPost);
      return newPost;
    },
    
    updatePost: (parent, { id, input }) => {
      const postIndex = posts.findIndex(post => post.id === id);
      if (postIndex === -1) throw new Error('Post not found');
      
      posts[postIndex] = {
        ...posts[postIndex],
        ...input,
        updatedAt: new Date().toISOString()
      };
      return posts[postIndex];
    },
    
    createComment: (parent, { input }) => {
      const newComment = {
        id: String(comments.length + 1),
        ...input,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      comments.push(newComment);
      return newComment;
    },
    
    updateComment: (parent, { id, input }) => {
      const commentIndex = comments.findIndex(comment => comment.id === id);
      if (commentIndex === -1) throw new Error('Comment not found');
      
      comments[commentIndex] = {
        ...comments[commentIndex],
        ...input,
        updatedAt: new Date().toISOString()
      };
      return comments[commentIndex];
    }
  },
  
  User: {
    posts: (parent, { limit, offset }) => {
      const userPosts = findByField(posts, 'authorId', parent.id);
      return paginate(userPosts, limit, offset);
    },
    comments: (parent, { limit, offset }) => {
      const userComments = findByField(comments, 'authorId', parent.id);
      return paginate(userComments, limit, offset);
    },
    postsCount: (parent) => findByField(posts, 'authorId', parent.id).length,
    commentsCount: (parent) => findByField(comments, 'authorId', parent.id).length
  },
  
  Post: {
    author: (parent) => findById(users, parent.authorId),
    comments: (parent, { limit, offset }) => {
      const postComments = findByField(comments, 'postId', parent.id);
      return paginate(postComments, limit, offset);
    },
    commentsCount: (parent) => findByField(comments, 'postId', parent.id).length
  },
  
  Comment: {
    author: (parent) => findById(users, parent.authorId),
    post: (parent) => findById(posts, parent.postId)
  }
};

module.exports = resolvers;