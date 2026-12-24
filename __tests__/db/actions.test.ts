import { playUciLine } from "@/components/utils/uci";
import { completeProfile } from "@/lib/actions/completeProfile";
import { changeDrawing } from "@/lib/actions/drawings";
import { addMove, manageLeaves } from "@/lib/actions/move";
import { changePassword, resetPassword } from "@/lib/actions/passwordRecovery";
import {
    getSpacedRepetitionData,
    saveSpacedRepetitionData,
} from "@/lib/actions/puzzles";
import { registerUser, verifyEmail } from "@/lib/actions/register";
import {
    changeRepertoireSettings,
    createRepertoire,
    deleteRepertoire,
    getGlobalRepertoire,
    getRepertoire,
    getRepertoires,
    updateRepertoireField,
} from "@/lib/actions/repertoire";
import {
    deleteGameStats,
    getGameStats,
    saveGameStats,
} from "@/lib/actions/yourGames";
import { auth, getActiveUser } from "@/lib/auth";
import { getPositionKey } from "@/lib/chess";
import { readQuery, writeQuery } from "@/lib/neo4j";
import { authAdapter } from "@/lib/server/auth-adapter";
import { sendMail } from "@/lib/server/mail";
import { getRepertoirePreviews } from "@/lib/server/previews";
import { findSessionUser, verifyCredentials } from "@/lib/server/users";
import { GameStats } from "@/lib/types/types";
import neo4j from "neo4j-driver";

// The tests wipe the database, so they never use the app's own settings
process.env.NEO4J_URI = "bolt://localhost:7687";
process.env.NEO4J_USERNAME = "neo4j";
process.env.NEO4J_PASSWORD = "testpassword";
delete process.env.NEO4J_DATABASE;

jest.mock("@/lib/server/mail", () => ({ sendMail: jest.fn() }));
jest.mock("@/lib/auth", () => ({
    auth: jest.fn(),
    getActiveUser: jest.fn(),
    isTestMode: () => false,
}));

const PASSWORD = "Str0ng!pass";

const signInAs = (id: string | null) => {
    const user = id && { id };
    (getActiveUser as jest.Mock).mockResolvedValue(user);
    (auth as jest.Mock).mockResolvedValue(user && { user });
};

const lastEmailToken = () =>
    (sendMail as jest.Mock).mock.lastCall![2].split("/").at(-1);

const register = (nickname: string, email = `${nickname}@example.com`) =>
    registerUser({
        nickname,
        email,
        password: PASSWORD,
        confirmPassword: PASSWORD,
    });

const createUser = async (nickname: string) => {
    await register(nickname);
    await verifyEmail(lastEmailToken());
    const user = await verifyCredentials(nickname, PASSWORD);
    signInAs(user!.id);
    return user!.id;
};

const newRepertoire = async (color: "white" | "black" = "white") => {
    const response = await createRepertoire("Test", color);
    if (!response.success) throw new Error(response.error);
    return response.value!.id;
};

const load = async (id: string) => {
    const response = await getRepertoire(id);
    if (!response.success) throw new Error(response.error);
    return response.value!;
};

const hashOf = (...line: string[]) => playUciLine(line)!.getMoveHash();

beforeEach(async () => {
    jest.clearAllMocks();
    signInAs(null);
    await writeQuery("MATCH (n) DETACH DELETE n");
});

afterAll(async () => {
    const { neo4jDriver } = globalThis as unknown as {
        neo4jDriver: ReturnType<typeof neo4j.driver>;
    };
    await neo4jDriver.close();
});

describe("accounts", () => {
    it("registers, verifies and logs in with a nickname or any-case email", async () => {
        expect((await register("dana", "Dana@Example.com")).success).toBe(true);

        const { id } = (await verifyCredentials("dana", PASSWORD))!;
        expect((await findSessionUser(id))!.isVerified).toBe(false);

        const token = lastEmailToken();
        expect((await verifyEmail(token)).success).toBe(true);
        expect((await findSessionUser(id))!.isVerified).toBe(true);
        expect((await verifyEmail(token)).success).toBe(false);

        expect(await verifyCredentials("DANA@example.com", PASSWORD)).toEqual({
            id,
            email: "dana@example.com",
        });
        expect(await verifyCredentials("dana", "Wr0ng!pass")).toBeNull();
        expect(await verifyCredentials("nobody", PASSWORD)).toBeNull();
    });

    it("sends a new link when the old one has expired", async () => {
        await register("dana");
        const token = lastEmailToken();
        await writeQuery(
            `MATCH (t:VerificationToken)
            SET t.expires = datetime() - duration({ days: 1 }),
                t.createdAt = datetime() - duration({ days: 2 })`
        );

        expect(await verifyEmail(token)).toMatchObject({
            success: false,
            error: expect.stringContaining("expired"),
        });
        expect(sendMail).toHaveBeenCalledTimes(2);
        expect((await verifyEmail(lastEmailToken())).success).toBe(true);
    });

    it("rejects weak passwords and taken nicknames", async () => {
        const weak = "weakpassword";
        expect(
            await registerUser({
                nickname: "dana",
                email: "dana@example.com",
                password: weak,
                confirmPassword: weak,
            })
        ).toMatchObject({ success: false });

        await register("dana");
        expect(await register("dana", "other@example.com")).toEqual({
            success: false,
            error: "Nickname already exists.",
        });
    });

    it("doesn't let a registration replace a Google or verified account", async () => {
        const google = await authAdapter.createUser!({
            id: "",
            email: "Dana@Example.com",
            emailVerified: null,
        });
        await register("attacker", "dana@example.com");

        const users = await readQuery("MATCH (u:User) RETURN u.id AS id");
        expect(users).toEqual([{ id: google.id }]);
        expect(sendMail).not.toHaveBeenCalled();
    });

    it("lets an unverified account register again", async () => {
        await register("dana");
        await register("dana2", "dana@example.com");

        const users = await readQuery("MATCH (u:User) RETURN u.nickname AS n");
        expect(users).toEqual([{ n: "dana2" }]);
    });

    it("resets a password once and ends existing sessions", async () => {
        const id = await createUser("dana");
        const before = (await findSessionUser(id))!.sessionVersion;

        await resetPassword("dana");
        const token = lastEmailToken();
        expect(await changePassword(token, "N3w!password")).toMatchObject({
            success: true,
        });
        expect(await changePassword(token, "N3w!password2")).toMatchObject({
            success: false,
        });

        expect(await verifyCredentials("dana", PASSWORD)).toBeNull();
        expect(await verifyCredentials("dana", "N3w!password")).not.toBeNull();
        expect((await findSessionUser(id))!.sessionVersion).toBe(before + 1);
    });

    it("links Google accounts and completes only the signed-in profile", async () => {
        const user = await authAdapter.createUser!({
            id: "",
            email: "g@example.com",
            emailVerified: null,
        });
        const account = { provider: "google", providerAccountId: "123" };
        await authAdapter.linkAccount!({
            ...account,
            userId: user.id,
            type: "oidc",
        });
        expect(await authAdapter.getUserByAccount!(account)).toMatchObject({
            id: user.id,
        });

        expect((await completeProfile("gina")).success).toBe(false);
        signInAs(user.id);
        expect((await completeProfile("gina")).success).toBe(true);
        expect(await findSessionUser(user.id)).toMatchObject({
            nickname: "gina",
            isVerified: true,
            hasPassword: false,
        });
    });
});

describe("repertoires", () => {
    it("saves lines and reads them back", async () => {
        await createUser("dana");
        const id = await newRepertoire();

        await addMove(id, ["e2e4"]);
        await addMove(id, ["e2e4", "e7e5"]);
        await addMove(id, ["e2e4", "e7e5", "g1f3"]);
        await addMove(id, ["e2e4", "c7c5"]);

        const { paths, canEdit, isOwner, name } = await load(id);
        expect(canEdit).toBe(true);
        expect(isOwner).toBe(true);
        expect(name).toBe("Test");
        expect(paths.map((line) => line.length).toSorted()).toEqual([2, 3]);
        expect(paths.find((line) => line.length === 2)).toEqual([
            { from: [6, 4], to: [4, 4], promotion: "x" },
            { from: [1, 2], to: [3, 2], promotion: "x" },
        ]);

        const global = await getGlobalRepertoire();
        expect(global.success && global.value!.white).toHaveLength(2);
        expect(global.success && global.value!.black).toEqual([]);
    });

    it("cleans up after a move that wasn't saved", async () => {
        await createUser("dana");
        const id = await newRepertoire();

        // e7e5 failed, and was saved together with the move after it
        await addMove(id, ["e2e4"]);
        await addMove(id, ["e2e4", "e7e5", "g1f3"]);
        expect((await load(id)).paths).toHaveLength(1);

        await manageLeaves(id, [hashOf("e2e4", "e7e5", "g1f3")], hashOf());
        expect((await load(id)).paths).toEqual([]);
    });

    it("rejects illegal moves", async () => {
        await createUser("dana");
        const id = await newRepertoire();

        expect((await addMove(id, ["e2e5"])).success).toBe(false);
        expect((await addMove(id, ["e2e4", "nonsense"])).success).toBe(false);
        expect(await readQuery("MATCH (m:Move) RETURN m")).toEqual([]);
    });

    it("cuts lines, including the last one", async () => {
        await createUser("dana");
        const id = await newRepertoire();
        await addMove(id, ["e2e4"]);
        await addMove(id, ["e2e4", "e7e5"]);

        await manageLeaves(id, [hashOf("e2e4", "e7e5")], hashOf("e2e4"));
        expect((await load(id)).paths).toHaveLength(1);

        await manageLeaves(id, [hashOf("e2e4")], hashOf());
        expect((await load(id)).paths).toEqual([]);
    });

    it("keeps private repertoires private and respects access modes", async () => {
        await createUser("dana");
        const id = await newRepertoire();
        await addMove(id, ["e2e4"]);

        const reader = await createUser("reader");
        const owner = (await verifyCredentials("dana", PASSWORD))!.id;

        expect((await getRepertoire(id)).success).toBe(false);
        expect((await addMove(id, ["d2d4"])).success).toBe(false);

        const share = async (mode: "readonly" | "edit") => {
            signInAs(owner);
            const response = await changeRepertoireSettings(
                {
                    name: "Shared",
                    visibility: "private",
                    color: "white",
                    hasAccess: [{ nickname: "reader", mode }],
                },
                id
            );
            expect(response.success).toBe(true);
            signInAs(reader);
        };

        await share("readonly");
        expect((await load(id)).canEdit).toBe(false);
        expect((await addMove(id, ["d2d4"])).success).toBe(false);

        await share("edit");
        expect(await load(id)).toMatchObject({ canEdit: true, isOwner: false });
        expect((await addMove(id, ["d2d4"])).success).toBe(true);
        expect((await deleteRepertoire(id)).success).toBe(true);
        expect((await load(id)).paths).toHaveLength(2);

        const lists = await getRepertoires();
        expect(lists.success && lists.value).toMatchObject({
            owned: [],
            public: [],
            shared: [{ id, name: "Shared", accessMode: "edit" }],
        });

        signInAs(owner);
        const owned = await getRepertoires();
        expect(owned.success && owned.value!.owned[0].hasAccess).toEqual([
            { nickname: "reader", mode: "edit" },
        ]);
        await deleteRepertoire(id);
        expect((await getRepertoire(id)).success).toBe(false);
    });

    it("keeps drawings with their own repertoire", async () => {
        const positionOf = (...line: string[]) =>
            getPositionKey(playUciLine(line)!.getFEN());
        const [start, e4] = [positionOf(), positionOf("e2e4")];

        const owner = await createUser("dana");
        const [id, other] = [await newRepertoire(), await newRepertoire()];
        await addMove(id, ["e2e4"]);
        await addMove(other, ["e2e4"]);

        expect((await load(id)).drawings).toEqual({});
        const add = (positionKey: string, shape: string) =>
            changeDrawing(id, positionKey, { type: "add", shape });
        await add(start, "e2e4");
        await add(start, "d4");
        // at the same time, as from two tabs, including the first one
        const added = await Promise.all(
            ["g1f3", "f1c4", "f7"].map((shape) => add(e4, shape))
        );
        expect(added.every(({ success }) => success)).toBe(true);
        await add(e4, "f7");

        const { drawings } = await load(id);
        expect(drawings![start]).toEqual(["e2e4", "d4"]);
        expect(drawings![e4].toSorted()).toEqual(["f1c4", "f7", "g1f3"]);
        expect((await load(other)).drawings).toEqual({});
        expect(await readQuery("MATCH (d:Drawing) RETURN d")).toHaveLength(2);

        for (const shape of ["e9", "e4e4", "e2e4q", ""]) {
            expect((await add(e4, shape)).success).toBe(false);
        }
        expect((await add("nonsense", "e4")).success).toBe(false);

        await createUser("stranger");
        expect((await add(e4, "a1")).success).toBe(false);
        expect((await changeDrawing(id, e4, { type: "clear" })).success).toBe(
            false
        );

        signInAs(owner);
        await changeDrawing(id, start, { type: "remove", shape: "d4" });
        await changeDrawing(id, e4, { type: "clear" });
        expect((await load(id)).drawings).toEqual({ [start]: ["e2e4"] });
        await changeDrawing(id, start, { type: "remove", shape: "e2e4" });
        expect((await load(id)).drawings).toEqual({});

        await writeQuery(
            `MATCH (r:Repertoire { id: $id })
            UNWIND range(1, 1000) AS i
            CREATE (r)-[:HAS_DRAWING]->
                (:Drawing { positionKey: toString(i), shapes: ["a1"] })`,
            { id }
        );
        expect(await add(start, "e2e4")).toMatchObject({
            success: false,
            error: expect.stringContaining("1000 positions"),
        });

        await deleteRepertoire(id);
        await deleteRepertoire(other);
        expect(await readQuery("MATCH (d:Drawing) RETURN d")).toEqual([]);
        expect(await getRepertoires()).toMatchObject({ value: { owned: [] } });
    });

    it("previews the first moves of one line per repertoire", async () => {
        await createUser("erin");
        const [long, branched, empty] = [
            await newRepertoire(),
            await newRepertoire("black"),
            await newRepertoire(),
        ];
        const line = "e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3".split(" ");
        for (let i = 1; i <= line.length; i++) {
            await addMove(long, line.slice(0, i));
        }
        await addMove(branched, ["d2d4"]);
        await addMove(branched, ["c2c4"]);

        const previews = await getRepertoirePreviews([long, branched, empty]);

        expect(Object.keys(previews).sort()).toEqual([long, branched].sort());
        expect(previews[long]).toEqual({
            fen: "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2P2N2/PP1P1PPP/RNBQK2R",
            moves: "1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6",
        });
        expect(["1.d4", "1.c4"]).toContain(previews[branched].moves);
    });

    it("only updates known fields with valid values", async () => {
        await createUser("dana");
        const id = await newRepertoire();

        expect((await updateRepertoireField(id, "depth", "20")).success).toBe(
            true
        );
        expect((await load(id)).depth).toBe("20");
        expect((await updateRepertoireField(id, "depth", "999")).success).toBe(
            false
        );
        expect(
            (
                await updateRepertoireField(
                    id,
                    "id = 'x' WITH r MATCH (u:User) SET u.nickname" as "depth",
                    "hacked"
                )
            ).success
        ).toBe(false);
    });
});

describe("puzzle progress", () => {
    it("schedules reviews and doesn't lose simultaneous saves", async () => {
        await createUser("dana");
        const [a, b] = [hashOf("e2e4"), hashOf("d2d4")];

        await Promise.all([
            saveSpacedRepetitionData({ [a]: 0 }),
            saveSpacedRepetitionData({ [b]: 5 }),
        ]);

        const progress = await getSpacedRepetitionData();
        expect(progress.success && progress.value!.puzzles).toMatchObject({
            [a]: { repetition: 1, interval: 1 },
            [b]: { repetition: 0, interval: 1 },
        });
    });
});

describe("game statistics", () => {
    const empty = { games: 0, unreadableGames: 0, moves: [] };
    const stats: GameStats = {
        lichess: "dana",
        chesscom: "",
        speed: "all",
        loadedAt: 1,
        white: {
            games: 9,
            unreadableGames: 1,
            moves: [
                { line: ["e2e4"], games: 9, points: 4.5 },
                { line: ["e2e4", "e7e5"], games: 6, points: 2 },
            ],
        },
        black: {
            games: 7,
            unreadableGames: 0,
            moves: [{ line: ["e2e4"], games: 7, points: 3 }],
        },
    };
    const saved = async () => {
        const response = await getGameStats();
        if (!response.success) return response.error;
        response.value?.white.moves.sort((a, b) => b.games - a.games);
        return response.value;
    };
    const links = () => readQuery("MATCH ()-[r:REACHED]->() RETURN r");

    it("keeps them private, replaces them, and forgets them", async () => {
        const owner = await createUser("dana");
        expect(await saved()).toBeUndefined();

        // at the same time, as from two tabs
        const results = await Promise.all([
            saveGameStats(stats),
            saveGameStats(stats),
        ]);
        expect(results).toEqual([{ success: true }, { success: true }]);
        expect(await saved()).toEqual(stats);
        // one for each move, with the counts of both colors
        expect(await links()).toHaveLength(2);

        const newer = { ...stats, chesscom: "dana2", white: empty };
        await saveGameStats(newer);
        expect(await saved()).toEqual(newer);
        expect(await links()).toHaveLength(1);

        await createUser("stranger");
        expect(await saved()).toBeUndefined();
        await saveGameStats(stats);
        await deleteGameStats();
        expect(await saved()).toBeUndefined();

        signInAs(owner);
        expect(await saved()).toEqual(newer);
        await deleteGameStats();
        expect(await saved()).toBeUndefined();
        expect(await links()).toEqual([]);

        signInAs(null);
        expect((await saveGameStats(stats)).success).toBe(false);
        expect((await getGameStats()).success).toBe(false);
        expect((await deleteGameStats()).success).toBe(false);
    });

    it("leaves repertoires with the same moves alone", async () => {
        await createUser("dana");
        const id = await newRepertoire();
        await addMove(id, ["e2e4"]);
        await saveGameStats(stats);
        await deleteGameStats();
        const response = await getRepertoire(id);
        expect(response.success && response.value?.paths).toHaveLength(1);
    });

    it("keeps orders of moves that lead to a common position", async () => {
        await createUser("dana");
        const line = ["d2d4", "d7d5", "c2c4"];
        const other = ["c2c4", "d7d5", "d2d4"];
        const white = {
            ...empty,
            games: 6,
            moves: [line, other].map((moves) => ({
                line: moves,
                games: 3,
                points: 0,
            })),
        };
        await saveGameStats({ ...stats, white, black: empty });
        const response = await getGameStats();
        const moves = response.success ? response.value!.white.moves : [];
        expect(moves).toHaveLength(2);
        expect(moves).toEqual(expect.arrayContaining(white.moves));
    });

    it("rejects anything that isn't a reasonable count", async () => {
        await createUser("dana");
        const move = { line: ["e2e4"], games: 6, points: 3 };
        const save = (...moves: object[]) =>
            saveGameStats({
                ...stats,
                white: { ...stats.white, moves },
                black: empty,
            } as GameStats);

        const results = await Promise.all([
            save({ ...move, line: ["e2e5"] }),
            save({ ...move, line: ["<b>"] }),
            save({ ...move, line: [] }),
            save({ ...move, line: Array(31).fill("e2e4") }),
            save({ ...move, games: 9999 }),
            save(...Array(1001).fill(move)),
            saveGameStats({ ...stats, lichess: "a/../b" }),
        ]);
        expect(results.map(({ success }) => success)).toEqual(
            Array(7).fill(false)
        );
        expect(await saved()).toBeUndefined();

        // and rare positions aren't added to the shared moves
        await save({ ...move, games: 5 });
        expect(await links()).toEqual([]);
        expect(
            await readQuery("MATCH (m:Move { name: 'e4' }) RETURN m")
        ).toEqual([]);
    });
});
