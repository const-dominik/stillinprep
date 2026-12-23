"use client";

import ui from "@/components/ui/ui.module.scss";
import { resendVerificationEmail } from "@/lib/actions/register";
import { useEffect, useState } from "react";
import { FormStatus, LogOut, SmallPage } from "../utils/Utils";

const VerifyEmail = () => {
    const [resendCounter, setResendCounter] = useState(0);
    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (resendCounter === 0) return;

        const timer = setInterval(() => {
            setResendCounter((prev) => {
                if (prev === 0) {
                    clearInterval(timer);
                }

                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [resendCounter]);

    const resendEmail = async () => {
        if (resendCounter > 0) return;

        setResendCounter(60);
        setSuccess("");
        setError("");
        const response = await resendVerificationEmail();

        if (response.success) {
            setSuccess("We sent you a new link.");
        } else {
            setError("The email couldn't be sent. Try again in a minute.");
        }
    };

    return (
        <SmallPage title="Check your email">
            <p>We sent you a link. Open it to finish creating your account.</p>
            <FormStatus error={error} success={success} />
            <button
                type="button"
                className={ui.button}
                disabled={resendCounter > 0}
                onClick={resendEmail}
            >
                {resendCounter > 0
                    ? `Send again in ${resendCounter}s`
                    : "Send the link again"}
            </button>
            <LogOut />
        </SmallPage>
    );
};

export default VerifyEmail;
