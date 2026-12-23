import { validatePassword } from "@/components/auth-forms/utils";
import { z } from "zod";
import {
    liRatings,
    liRatingsAvgs,
    liTimeControls,
    MAX_DEPTH,
    MIN_DEPTH,
    nicknameRegex,
} from "../utils";

const squareSchema = z.tuple([
    z.number().int().min(0).max(7),
    z.number().int().min(0).max(7),
]);

export const LineMoveSchema = z.object({
    from: squareSchema,
    to: squareSchema,
    promotion: z.string(),
});

/** Lines of a repertoire, each a list of moves from the starting position. */
export const LinesSchema = z.array(z.array(LineMoveSchema));

export const IdSchema = z.string().min(1).max(64);

const uciSchema = z.string().regex(/^[a-h][1-8][a-h][1-8][qrbn]?$/);

export const LineArgs = z.object({
    repertoireId: IdSchema,
    line: z.array(uciSchema).min(1).max(400),
});

/** Address of a position: /repertoire/id?line=e2e4,e7e5&reply=g1f3 */
export const PositionParams = z.object({
    line: z
        .string()
        .max(2000)
        .regex(/^[a-h][1-8][a-h][1-8][qrbn]?(,[a-h][1-8][a-h][1-8][qrbn]?)*$/)
        .optional()
        .catch(undefined),
    reply: uciSchema.optional().catch(undefined),
});

export const DrawingArgs = z.object({
    repertoireId: IdSchema,
    // the first four fields of a FEN
    positionKey: z
        .string()
        .max(90)
        .regex(/^[1-8pnbrqk/]+ [wb] [kq-]+ [a-h1-8-]+$/i),
    change: z.discriminatedUnion("type", [
        z.object({
            type: z.enum(["add", "remove"]),
            // an arrow, but not from a square to itself, or a circle
            shape: z.string().regex(/^([a-h][1-8])(?!\1)([a-h][1-8])?$/),
        }),
        z.object({ type: z.literal("clear") }),
    ]),
});

export const SavedDrawings = z.array(
    z.object({ positionKey: z.string(), shapes: z.array(z.string()) })
);

const moveIdSchema = z.string().regex(/^[0-9a-f]{64}$/);

export const LeavesArgs = z.object({
    repertoireId: IdSchema,
    remove: z.array(moveIdSchema).max(20_000),
    add: moveIdSchema.optional(),
});

export const OpeningExplorer = z.object({
    eco: z.string(),
    name: z.string(),
});

export const PopularMove = z.looseObject({
    uci: z.string(),
    san: z.string(),
    white: z.number().nonnegative(),
    black: z.number().nonnegative(),
    draws: z.number().nonnegative(),
});

export const LichessMovePopularityResponse = z.looseObject({
    opening: z.nullable(OpeningExplorer),
    white: z.number().nonnegative(),
    black: z.number().nonnegative(),
    draws: z.number().nonnegative(),
    moves: z.array(PopularMove),
});

export const nicknameSchema = z.string().min(3).max(20).regex(nicknameRegex);

// Emails are compared in lowercase, so each address has one account
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

// bcrypt ignores everything after 72 bytes
export const passwordSchema = z
    .string()
    .min(8, "Password must be at least 8 characters long.")
    .refine(
        (password) => new TextEncoder().encode(password).length <= 72,
        "Password is too long."
    )
    .refine(
        (password) => validatePassword(password) === true,
        "Password does not meet requirements."
    );

export const identifierSchema = z.union([nicknameSchema, emailSchema]);

export const RegisterSchema = z
    .object({
        nickname: nicknameSchema,
        email: emailSchema,
        password: passwordSchema,
        confirmPassword: passwordSchema,
    })
    .refine((data) => data.password === data.confirmPassword, {
        path: ["confirmPassword"],
        message: "Passwords don't match.",
    });

// login. The password rules only apply to new passwords.
export const LoginArgs = z.object({
    identifier: identifierSchema,
    password: z.string().min(1).max(200),
});

export const TokenSchema = z.string().min(1).max(128);

export const ChangePasswordArgs = z.object({
    token: TokenSchema,
    newPassword: passwordSchema,
});

// edit repertoire
export const RepertoireEditDataSchema = z.object({
    name: z.string().trim().min(1).max(100),
    visibility: z.enum(["public", "private"]),
    color: z.enum(["white", "black"]),

    hasAccess: z.array(
        z.object({
            nickname: z.string().min(3),
            mode: z.enum(["edit", "readonly"]),
        })
    ),
});

export const CreateRepertoireArgs = z.object({
    name: z.string().trim().min(1).max(100),
    color: z.enum(["white", "black"]),
});

export const RepertoireFromLinesArgs = CreateRepertoireArgs.extend({
    lines: z.array(z.array(uciSchema).min(1).max(60)).min(1).max(300),
});

const listOf = <T extends string | number>(allowed: readonly T[]) =>
    z.string().refine((value) => {
        const items = value.split(",");
        const known = allowed.map(String);
        return (
            items.every((item) => known.includes(item)) &&
            new Set(items).size === items.length
        );
    });

export const ExplorerQuerySchema = z.object({
    db: z.enum(["players", "masters"]),
    fen: z
        .string()
        .max(100)
        .regex(/^[pnbrqkPNBRQK1-8/]+ [wb] [KQkq-]+ [a-h1-8-]+ \d+ \d+$/),
    moves: z.coerce.number().int().min(1).max(12),
    speeds: listOf(liTimeControls).optional(),
    ratings: listOf(liRatings).optional(),
});

export const RepertoireFieldArgs = z
    .discriminatedUnion("field", [
        z.object({
            field: z.literal("timeControls"),
            value: listOf(liTimeControls),
        }),
        z.object({ field: z.literal("ratings"), value: listOf(liRatingsAvgs) }),
        z.object({
            field: z.literal("depth"),
            value: z.string().refine((value) => {
                const depth = Number(value);
                return (
                    Number.isInteger(depth) &&
                    depth >= MIN_DEPTH &&
                    depth <= MAX_DEPTH
                );
            }),
        }),
    ])
    .and(z.object({ id: IdSchema }));

export const RepertoireCreatedSchema = z.object({
    id: z.string(),
    name: z.string().min(1),
});

export const OwnedRepertoireData = z.object({
    id: z.string(),
    name: z.string().min(1),
    visibility: z.enum(["public", "private"]),
    color: z.enum(["white", "black"]),
    hasAccess: z.array(
        z.object({
            nickname: z.string().min(3),
            mode: z.enum(["edit", "readonly"]),
        })
    ),
    source: z.literal("owned"),
});

export const RepertoireLinesSchema = z.object({
    id: z.string(),
    name: z.string().min(1),
    color: z.enum(["white", "black"]),
    lines: LinesSchema,
});

export const PublicRepertoireData = z.object({
    id: z.string(),
    name: z.string().min(1),
    visibility: z.literal("public"),
    source: z.literal("public"),
    color: z.enum(["white", "black"]),

    owner: z.object({
        id: z.string(),
        nickname: z.string().min(3),
    }),
});

export const SharedRepertoireData = z.object({
    id: z.string(),
    name: z.string().min(1),
    visibility: z.enum(["public", "private"]),
    source: z.literal("shared"),
    accessMode: z.enum(["edit", "readonly"]),
    color: z.enum(["white", "black"]),

    owner: z.object({
        id: z.string(),
        nickname: z.string().min(3),
    }),
});

const jsonSchema = z.string().transform((value, ctx): unknown => {
    try {
        return JSON.parse(value);
    } catch {
        ctx.addIssue({ code: "custom", message: "Invalid JSON" });
        return z.NEVER;
    }
});

export const SpacedPuzzleSchema = z.object({
    next_attempt: z.string().refine((val) => !isNaN(Date.parse(val)), {
        message: "Invalid date format",
    }),
    ease_factor: z.number().nonnegative(),
    interval: z.number().int().nonnegative(),
    repetition: z.number().int().nonnegative(),
});

export const SpacedPuzzleDataSchema = z.object({
    puzzles: jsonSchema.pipe(z.record(z.string(), SpacedPuzzleSchema)),
});

/** Number of mistakes made in each position. */
export const PuzzleResultSchema = z
    .record(moveIdSchema, z.number().int().min(0).max(1000))
    .refine((result) => Object.keys(result).length <= 500);
