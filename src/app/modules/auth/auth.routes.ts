import express, { NextFunction, Request, Response } from 'express';
import { USER_ROLES } from '../../../enums/user';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { AuthController } from './auth.controller';
import { AuthValidation } from './auth.validation';
const router = express.Router();

router.post(
    '/email-login',
    
    AuthController.loginUser
);


router.post(
    '/forgot-password',
    validateRequest(AuthValidation.createForgetPasswordZodSchema),
    AuthController.forgetPassword
);

router.post(
    '/refresh-token',
    AuthController.newAccessToken
);


router.post(
    '/reset-password',
    validateRequest(AuthValidation.createResetPasswordZodSchema),
    AuthController.resetPassword
);

router.post(
    '/resend-otp',
    AuthController.resendVerificationEmail
);

router.post(
    '/social-login',
    AuthController.socialLogin
);

router.post(
    '/change-password',
    auth(USER_ROLES.ADMIN, USER_ROLES.PROVIDER, USER_ROLES.GENERAL, USER_ROLES.SUPER_ADMIN),
    validateRequest(AuthValidation.createChangePasswordZodSchema),
    AuthController.changePassword
);

//verify email
router.post(
    '/verify-email',
    AuthController.verifyEmail
);
router.delete(
    '/delete-account',
    auth(USER_ROLES.ADMIN, USER_ROLES.PROVIDER, USER_ROLES.GENERAL, USER_ROLES.SUPER_ADMIN),
    AuthController.deleteUser
);

export const AuthRoutes = router;