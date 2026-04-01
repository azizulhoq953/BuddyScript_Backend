import { JwtPayload } from 'jsonwebtoken';
import { StatusCodes } from 'http-status-codes';
import { Types } from 'mongoose';
import ApiError from '../../../errors/ApiError';
import { User } from '../user/user.model';
import { LIKE_TARGET_TYPE, POST_VISIBILITY } from './post.interface';
import { Post, PostComment, PostLike } from './post.model';

const ensureValidObjectId = (id: string, fieldName: string) => {
	if (!Types.ObjectId.isValid(id)) {
		throw new ApiError(StatusCodes.BAD_REQUEST, `${fieldName} is invalid`);
	}
};

const getPagination = (query: Record<string, unknown>) => {
	const page = Math.max(Number(query.page) || 1, 1);
	const limit = Math.min(Math.max(Number(query.limit) || 10, 1), 100);
	const skip = (page - 1) * limit;
	return { page, limit, skip };
};

const ensurePostAccess = async (postId: string, userId: string) => {
	ensureValidObjectId(postId, 'Post id');
	const post: any = await Post.findById(postId).lean();
	if (!post) {
		throw new ApiError(StatusCodes.NOT_FOUND, 'Post not found');
	}

	const isAuthor = post.author.toString() === userId;
	if (post.visibility === POST_VISIBILITY.PRIVATE && !isAuthor) {
		throw new ApiError(StatusCodes.FORBIDDEN, 'You are not allowed to access this post');
	}

	return post;
};

const ensureCommentAccess = async (
	commentId: string,
	userId: string,
	targetType: LIKE_TARGET_TYPE.COMMENT | LIKE_TARGET_TYPE.REPLY
) => {
	ensureValidObjectId(commentId, 'Comment id');
	const comment: any = await PostComment.findById(commentId).lean();
	if (!comment) {
		throw new ApiError(StatusCodes.NOT_FOUND, 'Comment not found');
	}

	const isReply = Boolean(comment.parentComment);
	if (targetType === LIKE_TARGET_TYPE.COMMENT && isReply) {
		throw new ApiError(StatusCodes.BAD_REQUEST, 'Target is not a top-level comment');
	}
	if (targetType === LIKE_TARGET_TYPE.REPLY && !isReply) {
		throw new ApiError(StatusCodes.BAD_REQUEST, 'Target is not a reply');
	}

	await ensurePostAccess(comment.post.toString(), userId);
	return comment;
};

const increaseLikeCounter = async (targetType: LIKE_TARGET_TYPE, targetId: string, delta: 1 | -1) => {
	const condition = delta === -1 ? { _id: targetId, likeCount: { $gt: 0 } } : { _id: targetId };

	if (targetType === LIKE_TARGET_TYPE.POST) {
		await Post.updateOne(condition, { $inc: { likeCount: delta } });
		return;
	}

	await PostComment.updateOne(condition, { $inc: { likeCount: delta } });
};

const setLikeState = async (
	userId: string,
	targetType: LIKE_TARGET_TYPE,
	targetId: string,
	isLiked: boolean
) => {
	const existing = await PostLike.findOne({
		user: userId,
		targetType,
		targetId,
	}).lean();

	if (isLiked) {
		if (!existing) {
			await PostLike.create({ user: userId, targetType, targetId });
			await increaseLikeCounter(targetType, targetId, 1);
		}
		return { isLiked: true };
	}

	if (existing) {
		await PostLike.deleteOne({ _id: existing._id });
		await increaseLikeCounter(targetType, targetId, -1);
	}

	return { isLiked: false };
};

const createPostToDB = async (
	user: JwtPayload,
	payload: { text: string; images?: string[]; visibility?: POST_VISIBILITY }
) => {
	const userExists = await User.findById(user.id).select('_id').lean();
	if (!userExists) {
		throw new ApiError(StatusCodes.NOT_FOUND, 'User not found');
	}

	const post = await Post.create({
		author: user.id,
		text: payload.text,
		images: payload.images || [],
		visibility: payload.visibility || POST_VISIBILITY.PUBLIC,
	});

	const result = await Post.findById(post._id)
		.populate('author', 'firstName lastName profile role')
		.lean();

	return {
		...result,
		isLiked: false,
	};
};

const getPostsFromDB = async (user: JwtPayload, query: Record<string, unknown>) => {
	const { page, limit, skip } = getPagination(query);

	const filter = {
		$or: [
			{ visibility: POST_VISIBILITY.PUBLIC },
			{ author: new Types.ObjectId(user.id), visibility: POST_VISIBILITY.PRIVATE },
		],
	};

	const [total, posts]: any = await Promise.all([
		Post.countDocuments(filter),
		Post.find(filter)
			.populate('author', 'firstName lastName profile role')
			.sort({ createdAt: -1 })
			.skip(skip)
			.limit(limit)
			.lean(),
	]);

	const postIds = posts.map((post: any) => post._id);
	const likes = await PostLike.find({
		user: user.id,
		targetType: LIKE_TARGET_TYPE.POST,
		targetId: { $in: postIds },
	})
		.select('targetId')
		.lean();

	const likedIdSet = new Set(likes.map((like: any) => like.targetId.toString()));

	return {
		meta: {
			page,
			limit,
			total,
			totalPage: Math.ceil(total / limit),
		},
		data: posts.map((post: any) => ({
			...post,
			isLiked: likedIdSet.has(post._id.toString()),
		})),
	};
};

const setPostLikeStateToDB = async (postId: string, user: JwtPayload, isLiked: boolean) => {
	await ensurePostAccess(postId, user.id);
	return setLikeState(user.id, LIKE_TARGET_TYPE.POST, postId, isLiked);
};

const getPostLikersFromDB = async (postId: string, user: JwtPayload, query: Record<string, unknown>) => {
	await ensurePostAccess(postId, user.id);
	const { page, limit, skip } = getPagination(query);

	const [total, likes]: any = await Promise.all([
		PostLike.countDocuments({ targetType: LIKE_TARGET_TYPE.POST, targetId: postId }),
		PostLike.find({ targetType: LIKE_TARGET_TYPE.POST, targetId: postId })
			.populate('user', 'firstName lastName profile role')
			.sort({ createdAt: -1 })
			.skip(skip)
			.limit(limit)
			.lean(),
	]);

	return {
		meta: {
			page,
			limit,
			total,
			totalPage: Math.ceil(total / limit),
		},
		data: likes.map((like: any) => like.user).filter(Boolean),
	};
};

const createCommentToDB = async (
	postId: string,
	user: JwtPayload,
	payload: { content: string }
) => {
	await ensurePostAccess(postId, user.id);

	const comment = await PostComment.create({
		post: postId,
		author: user.id,
		content: payload.content,
		parentComment: null,
	});

	await Post.updateOne({ _id: postId }, { $inc: { commentCount: 1 } });

	const result = await PostComment.findById(comment._id)
		.populate('author', 'firstName lastName profile role')
		.lean();

	return {
		...result,
		isLiked: false,
	};
};

const getCommentsByPostIdFromDB = async (
	postId: string,
	user: JwtPayload,
	query: Record<string, unknown>
) => {
	await ensurePostAccess(postId, user.id);
	const { page, limit, skip } = getPagination(query);

	const filter = { post: postId, parentComment: null };

	const [total, comments]: any = await Promise.all([
		PostComment.countDocuments(filter),
		PostComment.find(filter)
			.populate('author', 'firstName lastName profile role')
			.sort({ createdAt: -1 })
			.skip(skip)
			.limit(limit)
			.lean(),
	]);

	const commentIds = comments.map((comment: any) => comment._id);
	const likes = await PostLike.find({
		user: user.id,
		targetType: LIKE_TARGET_TYPE.COMMENT,
		targetId: { $in: commentIds },
	})
		.select('targetId')
		.lean();

	const likedIdSet = new Set(likes.map((like: any) => like.targetId.toString()));

	return {
		meta: {
			page,
			limit,
			total,
			totalPage: Math.ceil(total / limit),
		},
		data: comments.map((comment: any) => ({
			...comment,
			isLiked: likedIdSet.has(comment._id.toString()),
		})),
	};
};

const setCommentLikeStateToDB = async (commentId: string, user: JwtPayload, isLiked: boolean) => {
	await ensureCommentAccess(commentId, user.id, LIKE_TARGET_TYPE.COMMENT);
	return setLikeState(user.id, LIKE_TARGET_TYPE.COMMENT, commentId, isLiked);
};

const getCommentLikersFromDB = async (
	commentId: string,
	user: JwtPayload,
	query: Record<string, unknown>
) => {
	await ensureCommentAccess(commentId, user.id, LIKE_TARGET_TYPE.COMMENT);
	const { page, limit, skip } = getPagination(query);

	const [total, likes]: any = await Promise.all([
		PostLike.countDocuments({ targetType: LIKE_TARGET_TYPE.COMMENT, targetId: commentId }),
		PostLike.find({ targetType: LIKE_TARGET_TYPE.COMMENT, targetId: commentId })
			.populate('user', 'firstName lastName profile role')
			.sort({ createdAt: -1 })
			.skip(skip)
			.limit(limit)
			.lean(),
	]);

	return {
		meta: {
			page,
			limit,
			total,
			totalPage: Math.ceil(total / limit),
		},
		data: likes.map((like: any) => like.user).filter(Boolean),
	};
};

const createReplyToDB = async (
	commentId: string,
	user: JwtPayload,
	payload: { content: string }
) => {
	const parentComment: any = await ensureCommentAccess(commentId, user.id, LIKE_TARGET_TYPE.COMMENT);

	const reply = await PostComment.create({
		post: parentComment.post,
		author: user.id,
		content: payload.content,
		parentComment: parentComment._id,
	});

	await PostComment.updateOne({ _id: commentId }, { $inc: { replyCount: 1 } });
	await Post.updateOne({ _id: parentComment.post }, { $inc: { commentCount: 1 } });

	const result = await PostComment.findById(reply._id)
		.populate('author', 'firstName lastName profile role')
		.lean();

	return {
		...result,
		isLiked: false,
	};
};

const getRepliesByCommentIdFromDB = async (
	commentId: string,
	user: JwtPayload,
	query: Record<string, unknown>
) => {
	await ensureCommentAccess(commentId, user.id, LIKE_TARGET_TYPE.COMMENT);
	const { page, limit, skip } = getPagination(query);
	const filter = { parentComment: commentId };

	const [total, replies]: any = await Promise.all([
		PostComment.countDocuments(filter),
		PostComment.find(filter)
			.populate('author', 'firstName lastName profile role')
			.sort({ createdAt: -1 })
			.skip(skip)
			.limit(limit)
			.lean(),
	]);

	const replyIds = replies.map((reply: any) => reply._id);
	const likes = await PostLike.find({
		user: user.id,
		targetType: LIKE_TARGET_TYPE.REPLY,
		targetId: { $in: replyIds },
	})
		.select('targetId')
		.lean();

	const likedIdSet = new Set(likes.map((like: any) => like.targetId.toString()));

	return {
		meta: {
			page,
			limit,
			total,
			totalPage: Math.ceil(total / limit),
		},
		data: replies.map((reply: any) => ({
			...reply,
			isLiked: likedIdSet.has(reply._id.toString()),
		})),
	};
};

const setReplyLikeStateToDB = async (replyId: string, user: JwtPayload, isLiked: boolean) => {
	await ensureCommentAccess(replyId, user.id, LIKE_TARGET_TYPE.REPLY);
	return setLikeState(user.id, LIKE_TARGET_TYPE.REPLY, replyId, isLiked);
};

const getReplyLikersFromDB = async (
	replyId: string,
	user: JwtPayload,
	query: Record<string, unknown>
) => {
	await ensureCommentAccess(replyId, user.id, LIKE_TARGET_TYPE.REPLY);
	const { page, limit, skip } = getPagination(query);

	const [total, likes]: any = await Promise.all([
		PostLike.countDocuments({ targetType: LIKE_TARGET_TYPE.REPLY, targetId: replyId }),
		PostLike.find({ targetType: LIKE_TARGET_TYPE.REPLY, targetId: replyId })
			.populate('user', 'firstName lastName profile role')
			.sort({ createdAt: -1 })
			.skip(skip)
			.limit(limit)
			.lean(),
	]);

	return {
		meta: {
			page,
			limit,
			total,
			totalPage: Math.ceil(total / limit),
		},
		data: likes.map((like: any) => like.user).filter(Boolean),
	};
};

export const PostService = {
	createPostToDB,
	getPostsFromDB,
	setPostLikeStateToDB,
	getPostLikersFromDB,
	createCommentToDB,
	getCommentsByPostIdFromDB,
	setCommentLikeStateToDB,
	getCommentLikersFromDB,
	createReplyToDB,
	getRepliesByCommentIdFromDB,
	setReplyLikeStateToDB,
	getReplyLikersFromDB,
};
