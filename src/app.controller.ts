import path, { resolve } from "path";
import { config } from "dotenv";
config({ path: resolve("./config/.env") });
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import express, { Request, Response, NextFunction } from "express";
import { AppError } from "./utils/classError";
import userRouter from "./moduels/users/user.controller";
import connectionDB from "./DataBase/connectionDB";

const app: express.Application = express();
const port: string | number = process.env.PORT || 5000;

const limiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 10,
  message: {
    error: "GAME OVER.........",
  },
  statusCode: 429,
  legacyHeaders: false,
});

const bootstarp = async () => {
  app.use(express.json());
  app.use(cors());
  app.use(helmet());
  app.use(limiter);
  app.use("/users", userRouter);

  await connectionDB();

  app.get("/", (req: Request, res: Response, next: NextFunction) => {
    return res.status(200).json({ message: "Hello on my app..... " });
  });

  app.use("/*demo", (req: Request, res: Response, next: NextFunction) => {
    throw new AppError(`invaild URL ${req.originalUrl}`, 404);
  });

  app.use((err: AppError, req: Request, res: Response, next: NextFunction) => {
    return res
      .status((err.statusCode as unknown as number) || 500)
      .json({ message: err.message, stack: err.stack });
  });

  app.listen(port, () => {
    console.log(`server is running on ${port}`);
  });
};

export default bootstarp;
