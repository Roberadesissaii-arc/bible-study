// Which recordings this server may play (src/content/media-holds.ts, docs/legal/MEDIA_RIGHTS_REVIEW.md).
//   MEDIA_PROFILE=private-personal   the owner-only self-hosted install: also plays the recordings whose licences allow
//                                    personal, non-commercial use. Honoured ONLY when Cloudflare Access is configured
//                                    (ACCESS_TEAM_DOMAIN and ACCESS_AUD valid), so a site open to everyone can never use it.
//   unset (or anything else)          "public": every hold applies (bibleever.com).
import type { MediaProfile } from "../src/content/media-holds";
import { accessConfig } from "./access";

export function profileFrom(env: Record<string, string | undefined>): { profile: MediaProfile; warning?: string } {
  const asked = (env.MEDIA_PROFILE ?? "").trim();
  if (!asked || asked === "public") return { profile: "public" };
  if (asked !== "private-personal") return { profile: "public", warning: `MEDIA_PROFILE=${asked} is not a known profile; every hold applies` };
  const access = accessConfig(env);
  if (!access || access === "invalid") return { profile: "public", warning: "MEDIA_PROFILE=private-personal needs Cloudflare Access (ACCESS_TEAM_DOMAIN and ACCESS_AUD); every hold applies" };
  return { profile: "private-personal" };
}

let current: MediaProfile | null = null;
/** this server's media profile, decided once from its environment */
export function mediaProfile(): MediaProfile {
  if (current) return current;
  const { profile, warning } = profileFrom(process.env);
  if (warning) console.warn(JSON.stringify({ level: "warn", msg: "media_profile", detail: warning }));
  else if (profile !== "public") console.log(JSON.stringify({ level: "info", msg: "media_profile", profile }));
  return (current = profile);
}
