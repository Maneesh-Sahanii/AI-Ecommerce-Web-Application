import jwt from 'jsonwebtoken';

// message is now a real parameter (it was referenced but never passed before)
export const sendToken = (user, statusCode, message, res) => {
    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET_KEY, {
        expiresIn: process.env.JWT_EXPIRES_IN, // matches config.env (was JWT_EXPIRES_TIME, which didn't exist)
    });

    const cookieExpireDays = Number(process.env.COOKIE_EXPIRES_IN) || 30;

    // Never send the password hash back to the client
    const { password, ...safeUser } = user;

    res
        .status(statusCode)
        .cookie("token", token, {
            expires: new Date(Date.now() + cookieExpireDays * 24 * 60 * 60 * 1000), // was `new DataTransfer(...)`
            httpOnly: true,
        })
        .json({
            success: true,
            user: safeUser,
            message,
            token,
        });
};