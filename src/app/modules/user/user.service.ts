import { USER_ROLES } from "../../../enums/user";
import { IUser } from "./user.interface";
import { JwtPayload } from 'jsonwebtoken';
import { User } from "./user.model";
import { StatusCodes } from "http-status-codes";
import ApiError from "../../../errors/ApiError";
import generateOTP from "../../../util/generateOTP";
import { emailTemplate } from "../../../shared/emailTemplate";
import { emailHelper } from "../../../helpers/emailHelper";
import unlinkFile from "../../../shared/unlinkFile";
import { sendTwilioOTP } from "../../../helpers/twillo";
import { formatPhoneNumber } from "../../../helpers/formatedPhoneNumber";
import { AppError } from "../../../errors/error.app";

const createAdminToDB = async (payload: any): Promise<IUser> => {

  // check admin is exist or not;
  const isExistAdmin = await User.findOne({ email: payload.email })
  if (isExistAdmin) {
    throw new ApiError(StatusCodes.CONFLICT, "This Email already taken");
  }

  // create admin to db
  const createAdmin = await User.create(payload);
  if (!createAdmin) {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Failed to create Admin');
  } else {
    await User.findByIdAndUpdate({ _id: createAdmin?._id }, { verified: true }, { new: true });
  }

  return createAdmin;
}

const createUserToDB = async (payload: Partial<IUser>): Promise<IUser> => {
  const createUser = await User.create(payload);
  if (!createUser) {
    throw new ApiError(StatusCodes.BAD_REQUEST, 'Failed to create user');
  }

  console.log(createUser);

  const otp = generateOTP(); 
  const values = {
    name: createUser.firstName || 'User',
    otp: otp,
    email: createUser.email!
  };
  console.log('Generated OTP:', otp); 
  const createAccountTemplate = emailTemplate.createAccount(values);
  await emailHelper.sendEmail(createAccountTemplate);

  const authentication = {
    oneTimeCode: otp,
    expireAt: new Date(Date.now() + 3 * 60000), 
  };
  console.log('Saving OTP to database:', authentication);  
  await User.findOneAndUpdate(
    { _id: createUser._id },
    { $set: { authentication } }
  );

  return createUser;
};



const updateProfileToDB = async (
  user: JwtPayload,
  payload: Partial<IUser>
): Promise<Partial<IUser | null>> => {
  const { id } = user;

  const existingUser = await User.isExistUserById(id);
  if (!existingUser) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "User doesn't exist!");
  }

  const fileFields = ['profile', 'tradeLicences', 'sallonPhoto', 'proofOwnerId'];

  for (const field of fileFields) {
    if (payload[field as keyof IUser] && existingUser[field as keyof IUser]) {
      try {
        unlinkFile(existingUser[field as keyof IUser] as string);
      } catch (error) {
        console.error(`Failed to unlink old ${field}:`, error);
      }
    }
  }

  const userToUpdate = await User.findById(id);
  if (!userToUpdate) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "User not found for update!");
  }

  Object.assign(userToUpdate, payload);

  const updatedUser = await userToUpdate.save();

  const { password, ...userWithoutPassword } = updatedUser.toObject();

  return userWithoutPassword;
};

const updateLocationToDB = async (user: JwtPayload, payload: { longitude: number; latitude: number }): Promise<IUser | null> => {

  const result = await User.findByIdAndUpdate(
    user.id,
    {
      $set: {
        "location.type": "Point",
        "location.coordinates": [payload.longitude, payload.latitude]
      }
    },
    { new: true }
  );

  if (!result) {
    throw new ApiError(StatusCodes.NOT_FOUND, "Failed to update user location");
  }

  return result;
};

const getProfileFromDB = async (user: JwtPayload): Promise<Partial<IUser | null>> => {
  const { id } = user;
  const existingUser = await User.isExistUserById(id);
  if (!existingUser) {
    throw new ApiError(StatusCodes.BAD_REQUEST, "User doesn't exist!");
  }

  const { password, ...userWithoutPassword } = existingUser.toObject();

  return userWithoutPassword;
};

export const UserService = {
  createUserToDB,
  updateProfileToDB,
  createAdminToDB,
  updateLocationToDB,
  getProfileFromDB
};