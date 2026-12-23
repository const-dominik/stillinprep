import { z } from "zod";
import {
    OwnedRepertoireData,
    PublicRepertoireData,
    SharedRepertoireData,
} from "../schema";
import { Drawings, Line } from "./types";

export type DbRepertoire = {
    paths: Line[];
    timeControls: string | null;
    ratings: string | null;
    depth: string | null;
    color: "white" | "black";
    name?: string;
    canEdit?: boolean;
    drawings?: Drawings;
};

export type DbGlobalRepertoire = {
    white: Line[];
    black: Line[];
};

export type RepertoireLines = {
    id: string;
    name: string;
    color: "white" | "black";
    lines: Line[];
};

export type ServerActionResponse<T> = Promise<
    | {
          success: false;
          error: string;
      }
    | {
          success: true;
          message?: string;
          value?: T;
      }
>;

export type DbRepertoires = {
    owned: z.infer<typeof OwnedRepertoireData>[];
    public: z.infer<typeof PublicRepertoireData>[];
    shared: z.infer<typeof SharedRepertoireData>[];
};
