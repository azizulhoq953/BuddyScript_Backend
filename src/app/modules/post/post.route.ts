import express, { NextFunction, Request, Response } from 'express';
import { USER_ROLES } from '../../../enums/user';
import auth from '../../middlewares/auth';
import fileUploadHandler from '../../middlewares/fileUploaderHandler';
import validateRequest from '../../middlewares/validateRequest';
import { getMultipleFilesPath } from '../../../shared/getFilePath';
import { PostController } from './post.controller';
import { PostValidation } from './post.validation';

const router = express.Router();

router
	.route('/')
	.post(
		auth(USER_ROLES.ADMIN, USER_ROLES.PROVIDER, USER_ROLES.GENERAL, USER_ROLES.SUPER_ADMIN),
		fileUploadHandler(),
		async (req: Request, res: Response, next: NextFunction) => {
			try {
				const images = getMultipleFilesPath(req.files, 'image') || [];
				req.body = {
					...req.body,
					images,
				};
				next();
			} catch (error) {
				return res.status(500).json({ message: 'Invalid image format' });
			}
		},
		validateRequest(PostValidation.createPostZodSchema),
		PostController.createPost
	)
	.get(
		auth(USER_ROLES.ADMIN, USER_ROLES.PROVIDER, USER_ROLES.GENERAL, USER_ROLES.SUPER_ADMIN),
		PostController.getPosts
	);

router
	.route('/:postId/likes')
	.post(
		auth(USER_ROLES.ADMIN, USER_ROLES.PROVIDER, USER_ROLES.GENERAL, USER_ROLES.SUPER_ADMIN),
		validateRequest(PostValidation.setLikeStateZodSchema),
		PostController.setPostLikeState
	)
	.get(
		auth(USER_ROLES.ADMIN, USER_ROLES.PROVIDER, USER_ROLES.GENERAL, USER_ROLES.SUPER_ADMIN),
		PostController.getPostLikers
	);

router
	.route('/:postId/comments')
	.post(
		auth(USER_ROLES.ADMIN, USER_ROLES.PROVIDER, USER_ROLES.GENERAL, USER_ROLES.SUPER_ADMIN),
		validateRequest(PostValidation.createCommentZodSchema),
		PostController.createComment
	)
	.get(
		auth(USER_ROLES.ADMIN, USER_ROLES.PROVIDER, USER_ROLES.GENERAL, USER_ROLES.SUPER_ADMIN),
		PostController.getCommentsByPostId
	);

router
	.route('/comments/:commentId/likes')
	.post(
		auth(USER_ROLES.ADMIN, USER_ROLES.PROVIDER, USER_ROLES.GENERAL, USER_ROLES.SUPER_ADMIN),
		validateRequest(PostValidation.setLikeStateZodSchema),
		PostController.setCommentLikeState
	)
	.get(
		auth(USER_ROLES.ADMIN, USER_ROLES.PROVIDER, USER_ROLES.GENERAL, USER_ROLES.SUPER_ADMIN),
		PostController.getCommentLikers
	);

router
	.route('/comments/:commentId/replies')
	.post(
		auth(USER_ROLES.ADMIN, USER_ROLES.PROVIDER, USER_ROLES.GENERAL, USER_ROLES.SUPER_ADMIN),
		validateRequest(PostValidation.createReplyZodSchema),
		PostController.createReply
	)
	.get(
		auth(USER_ROLES.ADMIN, USER_ROLES.PROVIDER, USER_ROLES.GENERAL, USER_ROLES.SUPER_ADMIN),
		PostController.getRepliesByCommentId
	);

router
	.route('/replies/:replyId/likes')
	.post(
		auth(USER_ROLES.ADMIN, USER_ROLES.PROVIDER, USER_ROLES.GENERAL, USER_ROLES.SUPER_ADMIN),
		validateRequest(PostValidation.setLikeStateZodSchema),
		PostController.setReplyLikeState
	)
	.get(
		auth(USER_ROLES.ADMIN, USER_ROLES.PROVIDER, USER_ROLES.GENERAL, USER_ROLES.SUPER_ADMIN),
		PostController.getReplyLikers
	);

export const PostRoutes = router;
