import "next-auth";
import "next-auth/jwt";
import type { SessionUser } from "./types";

declare module "next-auth" {
    interface Session {
        user: SessionUser;
    }
}

declare module "next-auth/jwt" {
    interface JWT extends Partial<SessionUser> {
        sessionVersion?: number;
        checkedAt?: number;
    }
}

declare module "@auth/core/jwt" {
    interface JWT extends Partial<SessionUser> {
        sessionVersion?: number;
        checkedAt?: number;
    }
}
