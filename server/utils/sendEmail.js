import nodemailer from "nodemailer";

export default async function sendEmail({ email, subject, message }) {
    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT),
        secure: true,
        service: process.env.SMTP_SERVICE,
        auth: {
            user: process.env.SMTP_MAIL,
            pass: process.env.SMTP_PASSWORD,
        },
    });

    return transporter.sendMail({
        from: process.env.SMTP_MAIL,
        to: email,
        subject,
        text: message,
    });
}
