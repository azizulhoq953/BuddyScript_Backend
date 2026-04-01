import express from 'express';
import { UserRoutes } from '../modules/user/user.routes';
import { AuthRoutes } from '../modules/auth/auth.routes';
import { RuleRoutes } from '../modules/rule/rule.route';
import { FaqRoutes } from '../modules/faq/faq.route';
import { AdminRoutes } from '../modules/admin/admin.route';
import { NotificationRoutes } from '../modules/notification/notification.routes';;
import { PostRoutes } from '../modules/post/post.route';
const router = express.Router();

const apiRoutes = [
    { path: "/user", route: UserRoutes },
    { path: "/auth", route: AuthRoutes },
    { path: "/admin", route: AdminRoutes },
    { path: "/rule", route: RuleRoutes },
    { path: "/faq", route: FaqRoutes },
    { path: "/notification", route: NotificationRoutes },
    { path: "/post", route: PostRoutes },
]

apiRoutes.forEach(route => router.use(route.path, route.route));
export default router;