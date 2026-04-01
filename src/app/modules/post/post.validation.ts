import { z } from 'zod';
import { POST_VISIBILITY } from './post.interface';

const createPostZodSchema = z.object({
	body: z.object({
		text: z.string({ required_error: 'Post text is required' }).trim().min(1).max(5000),
		visibility: z
			.nativeEnum(POST_VISIBILITY)
			.optional(),
		images: z.array(z.string()).optional(),
	}),
});

const setLikeStateZodSchema = z.object({
	body: z.object({
		isLiked: z.boolean({ required_error: 'isLiked is required' }),
	}),
});

const createCommentZodSchema = z.object({
	body: z.object({
		content: z.string({ required_error: 'Comment content is required' }).trim().min(1).max(2000),
	}),
});

const createReplyZodSchema = z.object({
	body: z.object({
		content: z.string({ required_error: 'Reply content is required' }).trim().min(1).max(2000),
	}),
});

export const PostValidation = {
	createPostZodSchema,
	setLikeStateZodSchema,
	createCommentZodSchema,
	createReplyZodSchema,
};
