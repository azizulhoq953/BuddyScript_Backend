import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { PostService } from './post.service';

const createPost = catchAsync(async (req: Request, res: Response) => {
	const result = await PostService.createPostToDB(req.user, req.body);

	sendResponse(res, {
		success: true,
		statusCode: StatusCodes.CREATED,
		message: 'Post created successfully',
		data: result,
	});
});

const getPosts = catchAsync(async (req: Request, res: Response) => {
	const result = await PostService.getPostsFromDB(req.user, req.query as Record<string, unknown>);

	sendResponse(res, {
		success: true,
		statusCode: StatusCodes.OK,
		message: 'Posts retrieved successfully',
		pagination: result.meta,
		data: result.data,
	});
});

const setPostLikeState = catchAsync(async (req: Request, res: Response) => {
	const result = await PostService.setPostLikeStateToDB(
		req.params.postId,
		req.user,
		req.body.isLiked
	);

	sendResponse(res, {
		success: true,
		statusCode: StatusCodes.OK,
		message: req.body.isLiked ? 'Post liked successfully' : 'Post unliked successfully',
		data: result,
	});
});

const getPostLikers = catchAsync(async (req: Request, res: Response) => {
	const result = await PostService.getPostLikersFromDB(
		req.params.postId,
		req.user,
		req.query as Record<string, unknown>
	);

	sendResponse(res, {
		success: true,
		statusCode: StatusCodes.OK,
		message: 'Post likers retrieved successfully',
		pagination: result.meta,
		data: result.data,
	});
});

const createComment = catchAsync(async (req: Request, res: Response) => {
	const result = await PostService.createCommentToDB(req.params.postId, req.user, req.body);

	sendResponse(res, {
		success: true,
		statusCode: StatusCodes.CREATED,
		message: 'Comment added successfully',
		data: result,
	});
});

const getCommentsByPostId = catchAsync(async (req: Request, res: Response) => {
	const result = await PostService.getCommentsByPostIdFromDB(
		req.params.postId,
		req.user,
		req.query as Record<string, unknown>
	);

	sendResponse(res, {
		success: true,
		statusCode: StatusCodes.OK,
		message: 'Comments retrieved successfully',
		pagination: result.meta,
		data: result.data,
	});
});

const setCommentLikeState = catchAsync(async (req: Request, res: Response) => {
	const result = await PostService.setCommentLikeStateToDB(
		req.params.commentId,
		req.user,
		req.body.isLiked
	);

	sendResponse(res, {
		success: true,
		statusCode: StatusCodes.OK,
		message: req.body.isLiked ? 'Comment liked successfully' : 'Comment unliked successfully',
		data: result,
	});
});

const getCommentLikers = catchAsync(async (req: Request, res: Response) => {
	const result = await PostService.getCommentLikersFromDB(
		req.params.commentId,
		req.user,
		req.query as Record<string, unknown>
	);

	sendResponse(res, {
		success: true,
		statusCode: StatusCodes.OK,
		message: 'Comment likers retrieved successfully',
		pagination: result.meta,
		data: result.data,
	});
});

const createReply = catchAsync(async (req: Request, res: Response) => {
	const result = await PostService.createReplyToDB(req.params.commentId, req.user, req.body);

	sendResponse(res, {
		success: true,
		statusCode: StatusCodes.CREATED,
		message: 'Reply added successfully',
		data: result,
	});
});

const getRepliesByCommentId = catchAsync(async (req: Request, res: Response) => {
	const result = await PostService.getRepliesByCommentIdFromDB(
		req.params.commentId,
		req.user,
		req.query as Record<string, unknown>
	);

	sendResponse(res, {
		success: true,
		statusCode: StatusCodes.OK,
		message: 'Replies retrieved successfully',
		pagination: result.meta,
		data: result.data,
	});
});

const setReplyLikeState = catchAsync(async (req: Request, res: Response) => {
	const result = await PostService.setReplyLikeStateToDB(
		req.params.replyId,
		req.user,
		req.body.isLiked
	);

	sendResponse(res, {
		success: true,
		statusCode: StatusCodes.OK,
		message: req.body.isLiked ? 'Reply liked successfully' : 'Reply unliked successfully',
		data: result,
	});
});

const getReplyLikers = catchAsync(async (req: Request, res: Response) => {
	const result = await PostService.getReplyLikersFromDB(
		req.params.replyId,
		req.user,
		req.query as Record<string, unknown>
	);

	sendResponse(res, {
		success: true,
		statusCode: StatusCodes.OK,
		message: 'Reply likers retrieved successfully',
		pagination: result.meta,
		data: result.data,
	});
});

export const PostController = {
	createPost,
	getPosts,
	setPostLikeState,
	getPostLikers,
	createComment,
	getCommentsByPostId,
	setCommentLikeState,
	getCommentLikers,
	createReply,
	getRepliesByCommentId,
	setReplyLikeState,
	getReplyLikers,
};
