import { Model, Types } from 'mongoose';

export enum POST_VISIBILITY {
	PUBLIC = 'PUBLIC',
	PRIVATE = 'PRIVATE',
}

export enum LIKE_TARGET_TYPE {
	POST = 'POST',
	COMMENT = 'COMMENT',
	REPLY = 'REPLY',
}

export type IPost = {
	author: Types.ObjectId;
	text: string;
	images: string[];
	visibility: POST_VISIBILITY;
	likeCount: number;
	commentCount: number;
	createdAt?: Date;
	updatedAt?: Date;
};

export type IComment = {
	post: Types.ObjectId;
	author: Types.ObjectId;
	content: string;
	parentComment?: Types.ObjectId | null;
	likeCount: number;
	replyCount: number;
	createdAt?: Date;
	updatedAt?: Date;
};

export type ILike = {
	user: Types.ObjectId;
	targetType: LIKE_TARGET_TYPE;
	targetId: Types.ObjectId;
	createdAt?: Date;
	updatedAt?: Date;
};

export type PostModel = Model<IPost>;
export type CommentModel = Model<IComment>;
export type LikeModel = Model<ILike>;
