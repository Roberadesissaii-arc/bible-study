// All Bible Cinema episodes (scripts in production and the reference reproduction).
import { JOS_2 } from "./jos-2";
import { JOS_2_REFERENCE } from "./jos-2-reference";
import { DAN_1 } from "./dan-1";
import { DAN_2 } from "./dan-2";
import { DAN_3 } from "./dan-3";
import { DAN_4 } from "./dan-4";
import { DAN_5 } from "./dan-5";
import { DAN_6 } from "./dan-6";
import { DAN_7 } from "./dan-7";
import { DAN_8 } from "./dan-8";
import { DAN_9 } from "./dan-9";
import { DAN_10 } from "./dan-10";
import { DAN_11 } from "./dan-11";
import { DAN_12 } from "./dan-12";
import { HOSEA_EPISODES } from "./hosea";
import { JOB_EPISODES } from "./job";
import { JOB_MORE_EPISODES } from "./job-chapters";
import { JOB_TRAILER } from "./job-trailer";
import { DANIEL_TRAILER } from "./daniel-trailer";
import type { Episode } from "./types";

export const EPISODES: Episode[] = [JOS_2, JOS_2_REFERENCE, DAN_1, DAN_2, DAN_3, DAN_4, DAN_5, DAN_6, DAN_7, DAN_8, DAN_9, DAN_10, DAN_11, DAN_12, ...HOSEA_EPISODES, ...JOB_EPISODES, ...JOB_MORE_EPISODES, JOB_TRAILER, DANIEL_TRAILER];
/** the episode for a chapter, if one is in production or published (the reference remix is not a chapter episode) */
export const episodeFor = (book: string, ch: number) => EPISODES.find((e) => !e.id.endsWith("-REF") && e.kind !== "trailer" && e.refs.some((r) => r.startsWith(`${book} ${ch}:`) || r === `${book} ${ch}`));
/** the book's trailer ("The Big Picture"), once it is published (an unpublished one shows no tab) */
export const trailerFor = (book: string) => EPISODES.find((e) => e.kind === "trailer" && e.status === "published" && e.refs.some((r) => r.startsWith(`${book} `)));
