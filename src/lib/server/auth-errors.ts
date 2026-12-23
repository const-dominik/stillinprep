import { CredentialsSignin } from "next-auth";

// The codes are turned into messages by getErrorMessage in auth-forms/utils
export class InvalidCredentials extends CredentialsSignin {
    code = "invalidCredentials";
}

export class SomethingWentWrong extends CredentialsSignin {
    code = "wrong";
    message = "Sorry. Something went wrong.";
}

export class BadCredentials extends CredentialsSignin {
    code = "400";
    message = "Both password and identifier must be passed.";
}
