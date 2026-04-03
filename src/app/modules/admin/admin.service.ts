import { StatusCodes } from 'http-status-codes';
import ApiError from '../../../errors/ApiError';
import { IUser } from '../user/user.interface';
import { User } from '../user/user.model';
import QueryBuilder from '../../../shared/apiFeature';

const createAdminToDB = async (payload: IUser): Promise<IUser> => {
    const createAdmin: any = await User.create(payload);
    if (!createAdmin) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Failed to create Admin');
    }
    if (createAdmin) {
        await User.findByIdAndUpdate(
            { _id: createAdmin?._id },
            { verified: true },
            { new: true }
        );
    }
    return createAdmin;
};

const deleteAdminFromDB = async (id: any): Promise<IUser | undefined> => {
    const isExistAdmin = await User.findByIdAndDelete(id);
    if (!isExistAdmin) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Failed to delete Admin');
    }
    return;
};

const getAdminFromDB = async (): Promise<IUser[]> => {
    const admins = await User.find({ role: 'ADMIN' })
        .select('name email profile contact location');
    return admins;
};



const userStatisticsFromDB = async () => {
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    // Initialize user statistics array with 0 counts
    const userStatisticsArray = Array.from({ length: 12 }, (_, i) => ({
        month: monthNames[i],
        customers: 0,
        PROVIDERs: 0,
    }));

    const now = new Date();
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const endOfYear = new Date(now.getFullYear() + 1, 0, 1);

    const usersAnalytics = await User.aggregate([
        {
            $match: {
                role: { $in: ["CUSTOMER", "PROVIDER"] },
                createdAt: { $gte: startOfYear, $lt: endOfYear }
            }
        },
        {
            $group: {
                _id: {
                    month: { $month: "$createdAt" },
                    role: "$role",
                },
                total: { $sum: 1 }
            }
        }
    ]);

    // Populate statistics array
    usersAnalytics.forEach(stat => {
        const monthIndex = stat._id.month - 1; // Convert month (1-12) to array index (0-11)
        if (stat._id.role === "CUSTOMER") {
            userStatisticsArray[monthIndex].customers = stat.total;
        } else if (stat._id.role === "PROVIDER") {
            userStatisticsArray[monthIndex].PROVIDERs = stat.total;
        }
    });

    return userStatisticsArray;
};



const userListFromDB = async (query: Record<string, any>) => {
    const result = new QueryBuilder(User.find(), query).paginate().filter().search(['firstName', 'lastName', 'email']);
    const users = await result.queryModel;
    const pagination = result.getPaginationInfo();

    return { users, pagination };
};

const countSummaryFromDB = async () => {
    // Stub: returns placeholder stats
    return {
        totalUsers: 0,
        totalPosts: 0,
        totalReservations: 0,
    };
};

const revenueStatisticsFromDB = async () => {
    // Stub: returns placeholder revenue stats
    return {
        totalRevenue: 0,
        monthlyRevenue: [],
    };
};

const reservationListFromDB = async (query: Record<string, any>) => {
    // Stub: returns placeholder reservation list
    return {
        reservations: [],
        pagination: { page: 1, limit: 10, total: 0, totalPage: 0 },
    };
};

export const AdminService = {
    createAdminToDB,
    deleteAdminFromDB,
    getAdminFromDB,
    userStatisticsFromDB,
    userListFromDB,
    countSummaryFromDB,
    revenueStatisticsFromDB,
    reservationListFromDB,
};
