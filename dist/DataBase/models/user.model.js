"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoleType = exports.GenderType = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
var GenderType;
(function (GenderType) {
    GenderType["male"] = "male";
    GenderType["female"] = "female";
})(GenderType || (exports.GenderType = GenderType = {}));
var RoleType;
(function (RoleType) {
    RoleType["user"] = "user";
    RoleType["admin"] = "admin";
})(RoleType || (exports.RoleType = RoleType = {}));
const userSchema = new mongoose_1.default.Schema({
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
    },
    role: {
        type: String,
        enum: Object.values(RoleType),
        default: RoleType.user,
    },
}, {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
});
userSchema
    .virtual("FullName")
    .set(function (value) {
    const [fName, lName] = value.split(" ");
    this.set({ fName, lName });
})
    .get(function () {
    return this.fName + " " + this.lName;
});
const userModel = mongoose_1.default.models.User || mongoose_1.default.model("User", userSchema);
exports.default = userModel;
