import { model, Schema } from 'mongoose';
import {
	CommentModel,
	IComment,
	ILike,
	IPost,
	LIKE_TARGET_TYPE,
	LikeModel,
	POST_VISIBILITY,
	PostModel,
} from './post.interface';

const postSchema = new Schema<IPost, PostModel>(
	{
		author: {
			type: Schema.Types.ObjectId,
			ref: 'User',
			required: true,
			index: true,
		},
		text: {
			type: String,
			required: true,
			trim: true,
			maxlength: 5000,
		},
		images: {
			type: [String],
			default: [],
		},
		visibility: {
			type: String,
			enum: Object.values(POST_VISIBILITY),
			default: POST_VISIBILITY.PUBLIC,
			index: true,
		},
		likeCount: {
			type: Number,
			default: 0,
			min: 0,
		},
		commentCount: {
			type: Number,
			default: 0,
			min: 0,
		},
	},
	{
		timestamps: true,
	}
);

postSchema.index({ visibility: 1, createdAt: -1 });
postSchema.index({ author: 1, createdAt: -1 });

const commentSchema = new Schema<IComment, CommentModel>(
	{
		post: {
			type: Schema.Types.ObjectId,
			ref: 'Post',
			required: true,
			index: true,
		},
		author: {
			type: Schema.Types.ObjectId,
			ref: 'User',
			required: true,
			index: true,
		},
		content: {
			type: String,
			required: true,
			trim: true,
			maxlength: 2000,
		},
		parentComment: {
			type: Schema.Types.ObjectId,
			ref: 'PostComment',
			default: null,
			index: true,
		},
		likeCount: {
			type: Number,
			default: 0,
			min: 0,
		},
		replyCount: {
			type: Number,
			default: 0,
			min: 0,
		},
	},
	{
		timestamps: true,
	}
);

commentSchema.index({ post: 1, parentComment: 1, createdAt: -1 });

const likeSchema = new Schema<ILike, LikeModel>(
	{
		user: {
			type: Schema.Types.ObjectId,
			ref: 'User',
			required: true,
			index: true,
		},
		targetType: {
			type: String,
			enum: Object.values(LIKE_TARGET_TYPE),
			required: true,
			index: true,
		},
		targetId: {
			type: Schema.Types.ObjectId,
			required: true,
			index: true,
		},
	},
	{
		timestamps: true,
	}
);

likeSchema.index({ user: 1, targetType: 1, targetId: 1 }, { unique: true });
likeSchema.index({ targetType: 1, targetId: 1, createdAt: -1 });

export const Post = model<IPost, PostModel>('Post', postSchema);
export const PostComment = model<IComment, CommentModel>('PostComment', commentSchema);
export const PostLike = model<ILike, LikeModel>('PostLike', likeSchema);
