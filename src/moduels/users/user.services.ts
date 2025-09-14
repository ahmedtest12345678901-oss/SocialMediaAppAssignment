import { NextFunction, Request, Response } from "express";
import userModel, {
  GenderType,
  IUser,
  RoleType,
} from "../../DataBase/models/user.model";
import { AppError } from "../../utils/classError";
import { UserRepository } from "../../repositories/user.repositories";
import { Hash } from "../../utils/hash";
import { generateOTP, sendEmail } from "../../services/sendEmail";
import { eventEmitter } from "../../utils/event";
import {
  confirmEmailSchemaType,
  FlagType,
  logOutSchema,
  signUpSchemaType,
} from "./user.validation";
import { compare } from "bcrypt";
import { GenerateToken, VerifyToken } from "../../utils/token";
import { RequestWithUser } from "../../middleware/authentication";
import { v4 as uuidv4 } from "uuid";
import revokeTokenModel from "../../DataBase/models/revokeToken.model";
import { RevokeTokenRepository } from "../../repositories/revokeToken.repositories";
import { Types } from "mongoose";
import jwt from "jsonwebtoken";

interface signUpuser {
  FullName: string;
  userName: string;
  email: string;
  password: string;
  cPassword: string;
  phone: string;
  age: number;
  address: string;
  gender: string;
}

class UserServices {
  private _userModel = new UserRepository(userModel);
  private _revoketoken = new RevokeTokenRepository(revokeTokenModel);

  constructor() {
    this._userModel.create;
  }
  //>>>>>>>>>>>>>>>>>>>>>>signUp>>>>>>>>>>>>>>>>>>>>>>
  signUp = async (req: Request, res: Response, next: NextFunction) => {
    let {
      FullName,
      userName,
      email,
      password,
      cPassword,
      phone,
      age,
      address,
      gender,
    }: signUpuser = req.body;

    if (await this._userModel.findOne({ email })) {
      throw new AppError("email already exist", 409);
    }

    const [fName = "", lName = ""] = FullName.split(" ");

    const hash = await Hash(password);
    const otp = await generateOTP();
    const hashedOtp = await Hash(String(otp));

    const user = await this._userModel.createOneUser({
      fName,
      lName,
      userName,
      email,
      password: hash,
      phone,
      otp: hashedOtp,
      age,
      address,
      gender: gender as GenderType,
    });

    eventEmitter.emit("confrimEmail", { email, otp });
    return res.status(201).json({ message: "success", user });
  };

  //---------------------confirmEmail--------------
  confirmEmail = async (req: Request, res: Response, next: NextFunction) => {
    const { email, otp }: confirmEmailSchemaType = req.body;
    const user = await this._userModel.findOne({
      email,
      confirmed: { $exists: false },
    });
    if (!user) {
      throw new AppError("email not exist or confirmed", 404);
    }
    if (!(await compare(otp, user?.otp!))) {
      throw new AppError("invalid otp", 400);
    }
    await this._userModel.updateOne(
      { email: user?.email },
      { confirmed: true, $unset: { otp: "" } }
    );
    return res.status(201).json({ message: "Confirmed...." });
  };

  // =============signIn========
  signIn = async (req: Request, res: Response, next: NextFunction) => {
    const { email, password }: signUpSchemaType = req.body;

    const user = await this._userModel.findOne({
      email,
      confirmed: true,
    });

    if (!user) {
      throw new AppError("email not found or Not Confirmed", 404);
    }

    if (!(await compare(password, user?.password!))) {
      throw new AppError("invalid password", 400);
    }

    const jwtid = uuidv4();

    const token = await GenerateToken({
      payload: { id: user._id, email: user.email, role: user.role },
      SIGNATURE:
        user?.role == RoleType.user
          ? process.env.ACCESS_TOKEN_USER!
          : process.env.ACCESS_TOKEN_ADMIN!,
      options: { expiresIn: "10h", jwtid },
    });

    const refreshToken = await GenerateToken({
      payload: { id: user._id, email: user.email, role: user.role },
      SIGNATURE:
        user?.role == RoleType.user
          ? process.env.REFRESH_TOKEN_USER!
          : process.env.REFRESH_TOKEN_ADMIN!,
      options: { expiresIn: "7d", jwtid },
    });

    return res.status(201).json({ message: "success", token, refreshToken });
  };
  //>>>>>>>>>>>>>>>>>>>>>>getProfile>>>>>>>>>>>>>>>>>>>>>>

  getProfile = async (
    req: RequestWithUser,
    res: Response,
    next: NextFunction
  ) => {
    if (!req.user) {
      throw new AppError("User not found in request", 404);
    }

    return res.status(200).json({
      message: "success",
      user: req.user,
    });
  };
  //>>>>>>>>>>>>>>>>>>>>>>logOut>>>>>>>>>>>>>>>>>>>>>>

  logOut = async (req: Request, res: Response, next: NextFunction) => {
    const { flag }: logOutSchema = req.body;

    if (flag === FlagType.all) {
      await this._userModel.updateOne(
        { _id: req.user?._id },
        { changeCredentials: new Date() }
      );
      return res
        .status(200)
        .json({ message: "Success, logged out from all devices" });
    }

    if (!req.decoded?.jti || !req.decoded?.exp) {
      return next(new AppError("Invalid token payload", 400));
    }

    await this._revoketoken.create({
      tokenId: req.decoded.jti,
      userId: req.user?._id as Types.ObjectId,
      expireAt: new Date(req.decoded.exp * 1000),
    });

    return res.status(200).json({ message: "Success, logged out" });
  };
  //>>>>>>>>>>>>>>>>>>>>>>refreshToken>>>>>>>>>>>>>>>>>>>>>>

  refreshToken = async (req: Request, res: Response, next: NextFunction) => {
    const { authorization } = req.headers;
    if (!authorization) throw new AppError("No token provided", 401);

    const [prefix, token] = authorization.split(" ");
    if (prefix !== "Bearer" || !token) {
      throw new AppError("Invalid token format", 401);
    }

    const decodedUnsafe: any = jwt.decode(token);
    if (!decodedUnsafe?.role || !decodedUnsafe?.id) {
      throw new AppError("Invalid refresh token payload", 400);
    }

    const decoded: any = await VerifyToken({
      token,
      signature:
        decodedUnsafe.role === RoleType.user
          ? process.env.REFRESH_TOKEN_USER!
          : process.env.REFRESH_TOKEN_ADMIN!,
    });

    if (!decoded?.jti || !decoded?.id) {
      throw new AppError("Invalid refresh token payload", 400);
    }

    const jwtid = uuidv4();

    const newAccessToken = await GenerateToken({
      payload: { id: decoded.id, email: decoded.email, role: decoded.role },
      SIGNATURE:
        decoded.role === RoleType.user
          ? process.env.ACCESS_TOKEN_USER!
          : process.env.ACCESS_TOKEN_ADMIN!,
      options: { expiresIn: "10h", jwtid },
    });

    const newRefreshToken = await GenerateToken({
      payload: { id: decoded.id, email: decoded.email, role: decoded.role },
      SIGNATURE:
        decoded.role === RoleType.user
          ? process.env.REFRESH_TOKEN_USER!
          : process.env.REFRESH_TOKEN_ADMIN!,
      options: { expiresIn: "7d", jwtid },
    });

    await this._revoketoken.create({
      tokenId: decoded.jti,
      userId: decoded.id as Types.ObjectId,
      expireAt: new Date(decoded?.exp! * 1000),
    });

    return res.status(200).json({
      message: "success",
      token: newAccessToken,
      refreshToken: newRefreshToken,
    });
  };
}
export default new UserServices();
