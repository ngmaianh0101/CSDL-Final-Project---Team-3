import type { Resource } from "./types";
import { truyenThong } from "./truyen-thong";
import { baoChi } from "./bao-chi";
import { doiTac } from "./doi-tac";
import { dungChung } from "./dung-chung";

export const RESOURCES: Resource[] = [...truyenThong, ...baoChi, ...doiTac, ...dungChung];
export const getResource = (key: string) => RESOURCES.find((r) => r.key === key);
