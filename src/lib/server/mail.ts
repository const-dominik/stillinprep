import "server-only";

import nodemailer from "nodemailer";

export const sendMail = async (to: string, subject: string, text: string) => {
    const { EMAIL_ADDRESS, EMAIL_PASSWORD } = process.env;

    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user: EMAIL_ADDRESS, pass: EMAIL_PASSWORD },
    });

    await transporter.sendMail({
        from: { name: "Still In Prep", address: EMAIL_ADDRESS! },
        to,
        subject,
        text,
    });
};
