import { EventEmitter } from "events";
import { generateOTP, sendEmail } from "../services/sendEmail";
import { emailTemplate } from "../services/email.template";

export const eventEmitter = new EventEmitter();

eventEmitter.on("confrimEmail", async (data) => {
  const { email,otp } = data;


  await sendEmail({
    to: email,
    subject: "Confirm Email ",
    html: emailTemplate(otp as unknown as string, "Email Confirmation"),
  });
});
