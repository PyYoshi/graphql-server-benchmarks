package schema

import (
	"fmt"
	"graphql-go-benchmark/data"
	"github.com/graphql-go/graphql"
)

var store *data.DataStore

func init() {
	store = data.NewDataStore()
}

var userType = graphql.NewObject(graphql.ObjectConfig{
	Name: "User",
	Fields: graphql.Fields{
		"id":        &graphql.Field{Type: graphql.String},
		"email":     &graphql.Field{Type: graphql.String},
		"username":  &graphql.Field{Type: graphql.String},
		"name":      &graphql.Field{Type: graphql.String},
		"bio":       &graphql.Field{Type: graphql.String},
		"avatar":    &graphql.Field{Type: graphql.String},
		"createdAt": &graphql.Field{Type: graphql.String},
		"updatedAt": &graphql.Field{Type: graphql.String},
		"postsCount": &graphql.Field{
			Type: graphql.Int,
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				if user, ok := p.Source.(*data.User); ok {
					return store.CountPostsByUser(user.ID), nil
				}
				return 0, nil
			},
		},
		"commentsCount": &graphql.Field{
			Type: graphql.Int,
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				if user, ok := p.Source.(*data.User); ok {
					return store.CountCommentsByUser(user.ID), nil
				}
				return 0, nil
			},
		},
	},
})

var postType = graphql.NewObject(graphql.ObjectConfig{
	Name: "Post",
	Fields: graphql.Fields{
		"id":        &graphql.Field{Type: graphql.String},
		"title":     &graphql.Field{Type: graphql.String},
		"content":   &graphql.Field{Type: graphql.String},
		"published": &graphql.Field{Type: graphql.Boolean},
		"createdAt": &graphql.Field{Type: graphql.String},
		"updatedAt": &graphql.Field{Type: graphql.String},
		"author": &graphql.Field{
			Type: userType,
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				if post, ok := p.Source.(*data.Post); ok {
					return store.GetUser(post.AuthorID), nil
				}
				return nil, nil
			},
		},
		"commentsCount": &graphql.Field{
			Type: graphql.Int,
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				if post, ok := p.Source.(*data.Post); ok {
					return store.CountCommentsByPost(post.ID), nil
				}
				return 0, nil
			},
		},
	},
})

var commentType = graphql.NewObject(graphql.ObjectConfig{
	Name: "Comment",
	Fields: graphql.Fields{
		"id":        &graphql.Field{Type: graphql.String},
		"content":   &graphql.Field{Type: graphql.String},
		"createdAt": &graphql.Field{Type: graphql.String},
		"updatedAt": &graphql.Field{Type: graphql.String},
		"author": &graphql.Field{
			Type: userType,
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				if comment, ok := p.Source.(*data.Comment); ok {
					return store.GetUser(comment.AuthorID), nil
				}
				return nil, nil
			},
		},
		"post": &graphql.Field{
			Type: postType,
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				if comment, ok := p.Source.(*data.Comment); ok {
					return store.GetPost(comment.PostID), nil
				}
				return nil, nil
			},
		},
	},
})

var statsType = graphql.NewObject(graphql.ObjectConfig{
	Name: "Stats",
	Fields: graphql.Fields{
		"totalUsers":   &graphql.Field{Type: graphql.Int},
		"totalPosts":   &graphql.Field{Type: graphql.Int},
		"totalComments": &graphql.Field{Type: graphql.Int},
		"mostActiveUser": &graphql.Field{Type: userType},
		"mostCommentedPost": &graphql.Field{Type: postType},
	},
})

var queryType = graphql.NewObject(graphql.ObjectConfig{
	Name: "Query",
	Fields: graphql.Fields{
		"user": &graphql.Field{
			Type: userType,
			Args: graphql.FieldConfigArgument{
				"id": &graphql.ArgumentConfig{Type: graphql.NewNonNull(graphql.String)},
			},
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				id := p.Args["id"].(string)
				return store.GetUser(id), nil
			},
		},
		"users": &graphql.Field{
			Type: graphql.NewList(userType),
			Args: graphql.FieldConfigArgument{
				"limit":  &graphql.ArgumentConfig{Type: graphql.Int, DefaultValue: 10},
				"offset": &graphql.ArgumentConfig{Type: graphql.Int, DefaultValue: 0},
			},
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				limit := p.Args["limit"].(int)
				offset := p.Args["offset"].(int)
				return store.GetUsers(limit, offset), nil
			},
		},
		"post": &graphql.Field{
			Type: postType,
			Args: graphql.FieldConfigArgument{
				"id": &graphql.ArgumentConfig{Type: graphql.NewNonNull(graphql.String)},
			},
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				id := p.Args["id"].(string)
				return store.GetPost(id), nil
			},
		},
		"posts": &graphql.Field{
			Type: graphql.NewList(postType),
			Args: graphql.FieldConfigArgument{
				"limit":  &graphql.ArgumentConfig{Type: graphql.Int, DefaultValue: 10},
				"offset": &graphql.ArgumentConfig{Type: graphql.Int, DefaultValue: 0},
			},
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				limit := p.Args["limit"].(int)
				offset := p.Args["offset"].(int)
				return store.GetPosts(limit, offset), nil
			},
		},
		"postsByUser": &graphql.Field{
			Type: graphql.NewList(postType),
			Args: graphql.FieldConfigArgument{
				"userId": &graphql.ArgumentConfig{Type: graphql.NewNonNull(graphql.String)},
				"limit":  &graphql.ArgumentConfig{Type: graphql.Int, DefaultValue: 10},
				"offset": &graphql.ArgumentConfig{Type: graphql.Int, DefaultValue: 0},
			},
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				userID := p.Args["userId"].(string)
				limit := p.Args["limit"].(int)
				offset := p.Args["offset"].(int)
				return store.GetPostsByUser(userID, limit, offset), nil
			},
		},
		"comment": &graphql.Field{
			Type: commentType,
			Args: graphql.FieldConfigArgument{
				"id": &graphql.ArgumentConfig{Type: graphql.NewNonNull(graphql.String)},
			},
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				id := p.Args["id"].(string)
				return store.GetComment(id), nil
			},
		},
		"comments": &graphql.Field{
			Type: graphql.NewList(commentType),
			Args: graphql.FieldConfigArgument{
				"limit":  &graphql.ArgumentConfig{Type: graphql.Int, DefaultValue: 10},
				"offset": &graphql.ArgumentConfig{Type: graphql.Int, DefaultValue: 0},
			},
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				limit := p.Args["limit"].(int)
				offset := p.Args["offset"].(int)
				return store.GetComments(limit, offset), nil
			},
		},
		"commentsByPost": &graphql.Field{
			Type: graphql.NewList(commentType),
			Args: graphql.FieldConfigArgument{
				"postId": &graphql.ArgumentConfig{Type: graphql.NewNonNull(graphql.String)},
				"limit":   &graphql.ArgumentConfig{Type: graphql.Int, DefaultValue: 10},
				"offset":  &graphql.ArgumentConfig{Type: graphql.Int, DefaultValue: 0},
			},
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				postID := p.Args["postId"].(string)
				limit := p.Args["limit"].(int)
				offset := p.Args["offset"].(int)
				return store.GetCommentsByPost(postID, limit, offset), nil
			},
		},
		"stats": &graphql.Field{
			Type: statsType,
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				totalUsers := len(store.Users)
				totalPosts := len(store.Posts)
				totalComments := len(store.Comments)

				// 最もアクティブなユーザー
				var mostActiveUser *data.User
				maxActivity := 0
				for _, user := range store.Users {
					postsCount := store.CountPostsByUser(user.ID)
					commentsCount := store.CountCommentsByUser(user.ID)
					activity := postsCount + commentsCount
					if activity > maxActivity {
						maxActivity = activity
						mostActiveUser = user
					}
				}

				// 最もコメントされた投稿
				var mostCommentedPost *data.Post
				maxComments := 0
				for _, post := range store.Posts {
					commentsCount := store.CountCommentsByPost(post.ID)
					if commentsCount > maxComments {
						maxComments = commentsCount
						mostCommentedPost = post
					}
				}

				return map[string]interface{}{
					"totalUsers":        totalUsers,
					"totalPosts":        totalPosts,
					"totalComments":     totalComments,
					"mostActiveUser":    mostActiveUser,
					"mostCommentedPost": mostCommentedPost,
				}, nil
			},
		},
	},
})

var mutationType = graphql.NewObject(graphql.ObjectConfig{
	Name: "Mutation",
	Fields: graphql.Fields{
		"createUser": &graphql.Field{
			Type: userType,
			Resolve: func(p graphql.ResolveParams) (interface{}, error) {
				return nil, fmt.Errorf("mutations not implemented in benchmark version")
			},
		},
	},
})

var Schema, _ = graphql.NewSchema(graphql.SchemaConfig{
	Query:    queryType,
	Mutation: mutationType,
})