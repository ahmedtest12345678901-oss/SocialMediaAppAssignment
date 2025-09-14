import { Router } from "express";
import US from "./user.services";
import { Validation } from "../../middleware/validation";
import * as UV from "./user.validation";
import { Authentication } from "../../middleware/authentication";
import { TokenType } from "../../utils/token";
const userRouter = Router();

userRouter.post("/signUp", Validation(UV.signUpSchema), US.signUp);

userRouter.patch(
  "/confirmEmail",
  Validation(UV.confirmEmailSchema),
  US.confirmEmail
);
userRouter.post("/signIn", Validation(UV.signInSchema), US.signIn);
userRouter.get("/getProfile", Authentication(), US.getProfile);
userRouter.post(
  "/logOut",
  Authentication(),
  Validation(UV.logOutSchema),
  US.logOut
);
userRouter.get(
  "/refreshToken",
  Validation(UV.refreshTokenSchema),
  US.refreshToken
);


export default userRouter;
