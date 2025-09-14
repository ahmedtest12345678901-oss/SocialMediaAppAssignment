import mongoose, { Document, Types } from "mongoose";

export enum GenderType {
  male = "male",
  female = "female",
}
export enum RoleType {
  user = "user",
  admin = "admin",
}

export interface IUser extends Document {
  _id: Types.ObjectId;
  fName: string;
  lName: string;
  userName: string;
  email: string;
  password: string;
  age: number;
  phone?: string;
  address?: string;
  gender: GenderType;
  role?: RoleType;
  confirmed?: boolean;
  otp: string;
  changeCredentials?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new mongoose.Schema<IUser>(
  {
    fName: { type: String, minLength: 2, maxLength: 10, trim: true },
    lName: { type: String, minLength: 2, maxLength: 10, trim: true },
    userName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    age: { type: Number, min: 20, max: 70, required: true },
    phone: { type: String, required: true },
    otp: { type: String },
    confirmed: { type: Boolean },
    changeCredentials: { type: Date },
    address: { type: String, required: true },
    gender: {
      type: String,
      enum: Object.values(GenderType),
      required: true,
    } as const,
    role: {
      type: String,
      enum: Object.values(RoleType),
      default: RoleType.user,
    },
  },
  {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
  }
);

userSchema
  .virtual("FullName")
  .set(function (value: string) {
    const [fName, lName] = value.split(" ");
    this.set({ fName, lName });
  })
  .get(function () {
    return this.fName + " " + this.lName;
  });

const userModel =
  mongoose.models.User || mongoose.model<IUser>("User", userSchema);

export default userModel;
