package data

import (
	"encoding/json"
	"os"
	"path/filepath"
)

type User struct {
	ID        string  `json:"id"`
	Email     string  `json:"email"`
	Username  string  `json:"username"`
	Name      string  `json:"name"`
	Bio       *string `json:"bio"`
	Avatar    *string `json:"avatar"`
	CreatedAt string  `json:"createdAt"`
	UpdatedAt string  `json:"updatedAt"`
}

type Post struct {
	ID        string `json:"id"`
	Title     string `json:"title"`
	Content   string `json:"content"`
	Published bool   `json:"published"`
	AuthorID  string `json:"authorId"`
	CreatedAt string `json:"createdAt"`
	UpdatedAt string `json:"updatedAt"`
}

type Comment struct {
	ID        string `json:"id"`
	Content   string `json:"content"`
	AuthorID  string `json:"authorId"`
	PostID    string `json:"postId"`
	CreatedAt string `json:"createdAt"`
	UpdatedAt string `json:"updatedAt"`
}

type DataStore struct {
	Users    map[string]*User
	Posts    map[string]*Post
	Comments map[string]*Comment
}

func NewDataStore() *DataStore {
	store := &DataStore{
		Users:    make(map[string]*User),
		Posts:    make(map[string]*Post),
		Comments: make(map[string]*Comment),
	}

	// データファイルのパス
	dataDir := "../../data"
	
	// ユーザーデータの読み込み
	usersData, err := os.ReadFile(filepath.Join(dataDir, "users.json"))
	if err != nil {
		panic(err)
	}
	var users []User
	if err := json.Unmarshal(usersData, &users); err != nil {
		panic(err)
	}
	for _, user := range users {
		u := user // ループ変数のコピーを作成
		store.Users[u.ID] = &u
	}

	// 投稿データの読み込み
	postsData, err := os.ReadFile(filepath.Join(dataDir, "posts.json"))
	if err != nil {
		panic(err)
	}
	var posts []Post
	if err := json.Unmarshal(postsData, &posts); err != nil {
		panic(err)
	}
	for _, post := range posts {
		p := post // ループ変数のコピーを作成
		store.Posts[p.ID] = &p
	}

	// コメントデータの読み込み
	commentsData, err := os.ReadFile(filepath.Join(dataDir, "comments.json"))
	if err != nil {
		panic(err)
	}
	var comments []Comment
	if err := json.Unmarshal(commentsData, &comments); err != nil {
		panic(err)
	}
	for _, comment := range comments {
		c := comment // ループ変数のコピーを作成
		store.Comments[c.ID] = &c
	}

	return store
}

func (s *DataStore) GetUser(id string) *User {
	return s.Users[id]
}

func (s *DataStore) GetUsers(limit, offset int) []*User {
	var users []*User
	count := 0
	skipped := 0
	
	for _, user := range s.Users {
		if skipped < offset {
			skipped++
			continue
		}
		if count >= limit {
			break
		}
		users = append(users, user)
		count++
	}
	return users
}

func (s *DataStore) GetPost(id string) *Post {
	return s.Posts[id]
}

func (s *DataStore) GetPosts(limit, offset int) []*Post {
	var posts []*Post
	count := 0
	skipped := 0
	
	for _, post := range s.Posts {
		if skipped < offset {
			skipped++
			continue
		}
		if count >= limit {
			break
		}
		posts = append(posts, post)
		count++
	}
	return posts
}

func (s *DataStore) GetPostsByUser(userID string, limit, offset int) []*Post {
	var posts []*Post
	count := 0
	skipped := 0
	
	for _, post := range s.Posts {
		if post.AuthorID != userID {
			continue
		}
		if skipped < offset {
			skipped++
			continue
		}
		if count >= limit {
			break
		}
		posts = append(posts, post)
		count++
	}
	return posts
}

func (s *DataStore) GetComment(id string) *Comment {
	return s.Comments[id]
}

func (s *DataStore) GetComments(limit, offset int) []*Comment {
	var comments []*Comment
	count := 0
	skipped := 0
	
	for _, comment := range s.Comments {
		if skipped < offset {
			skipped++
			continue
		}
		if count >= limit {
			break
		}
		comments = append(comments, comment)
		count++
	}
	return comments
}

func (s *DataStore) GetCommentsByPost(postID string, limit, offset int) []*Comment {
	var comments []*Comment
	count := 0
	skipped := 0
	
	for _, comment := range s.Comments {
		if comment.PostID != postID {
			continue
		}
		if skipped < offset {
			skipped++
			continue
		}
		if count >= limit {
			break
		}
		comments = append(comments, comment)
		count++
	}
	return comments
}

func (s *DataStore) GetCommentsByUser(userID string, limit, offset int) []*Comment {
	var comments []*Comment
	count := 0
	skipped := 0
	
	for _, comment := range s.Comments {
		if comment.AuthorID != userID {
			continue
		}
		if skipped < offset {
			skipped++
			continue
		}
		if count >= limit {
			break
		}
		comments = append(comments, comment)
		count++
	}
	return comments
}

func (s *DataStore) CountPostsByUser(userID string) int {
	count := 0
	for _, post := range s.Posts {
		if post.AuthorID == userID {
			count++
		}
	}
	return count
}

func (s *DataStore) CountCommentsByUser(userID string) int {
	count := 0
	for _, comment := range s.Comments {
		if comment.AuthorID == userID {
			count++
		}
	}
	return count
}

func (s *DataStore) CountCommentsByPost(postID string) int {
	count := 0
	for _, comment := range s.Comments {
		if comment.PostID == postID {
			count++
		}
	}
	return count
}