// Counts devices that added the app to their home screen (installed it as an app), for the owner's System check.
// A device is recorded when it opens as an installed app, and when the browser reports an install (`appinstalled`),
// at most once a day, with a random id it keeps (`record_app_install`, 20261210000000_app_installs.sql). Nothing
// personal is sent: the id, the platform and how it was seen. Without the cloud, or before that migration, nothing
// is recorded.
import { supabase } from "./supabase";
import { whenUid } from "./planViews";

const ID_KEY = "bible-study.device", DAY_KEY = "bible-study.installed-day";
type Source = "launch" | "prompt";

export const isInstalledApp = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export function platformOf(ua = navigator.userAgent, touchMac = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) {
  if (/iPhone|iPad|iPod/.test(ua) || touchMac) return "ios";
  if (/Android/.test(ua)) return "android";
  if (/Windows|Macintosh|Linux|CrOS/.test(ua)) return "desktop";
  return "other";
}

function deviceId() {
  let id = localStorage.getItem(ID_KEY);
  if (!id || !/^[0-9a-f-]{36}$/.test(id)) { id = crypto.randomUUID(); localStorage.setItem(ID_KEY, id); }
  return id;
}

async function record(source: Source) {
  if (!supabase) return;
  try {
    const today = new Date().toISOString().slice(0, 10);
    if (source === "launch" && localStorage.getItem(DAY_KEY) === today) return;
    if (!(await whenUid())) return;
    const { error } = await supabase.rpc("record_app_install", { p_device: deviceId(), p_platform: platformOf(), p_source: source });
    if (!error) localStorage.setItem(DAY_KEY, today);
  } catch { /* storage blocked or offline: try again next time */ }
}

/** Start counting: once now if this is the installed app, and whenever the browser installs it. */
export function trackInstalls() {
  if (!supabase) return;
  if (isInstalledApp()) void record("launch");
  window.addEventListener("appinstalled", () => void record("prompt"));
}

export interface InstallTotals { devices: number; people: number; new_7d: number; active_7d: number; platforms: Record<string, number>; latest: string | null }

/** the totals, for admins only; { error } when they can't be read (not an admin, or the migration isn't applied) */
export async function loadInstallTotals(): Promise<InstallTotals | { error: string }> {
  if (!supabase) return { error: "cloud_off" };
  const { data, error } = await supabase.rpc("admin_app_installs");
  if (error) return { error: error.code === "PGRST202" ? "not_applied" : error.message };
  return data as InstallTotals;
}
