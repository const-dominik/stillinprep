export const validatePassword = (password: string) => {
    const messages = [];
    if (password.length < 8)
        messages.push("Password must be at least 8 characters");
    if (!/[A-Z]/.test(password))
        messages.push("At least one uppercase letter required");
    if (!/[a-z]/.test(password))
        messages.push("At least one lowercase letter required");
    if (!/\d/.test(password)) messages.push("At least one number required");
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password))
        messages.push("At least one special character required");
    if (messages.length) {
        return messages.join("\n");
    }
    return true;
};

export const getErrorMessage = (code: string) => {
    if (code === "invalidCredentials") return "Credentials are invalid.";
    if (code === "400") return "Both password and identifier must be passed.";
    if (code === "OAuthAccountNotLinked")
        return "This account was registered with different method.";
    return "Couldn't log you in. Wait a minute, then try again.";
};
