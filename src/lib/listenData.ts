// The Scripture Audio chapters (content/dramas.ts) and the Bible Cinema scripts (content/cinema) are large — about
// 3.7 MB of the app's script in Dec 2026 — and only the Reader's listen area needs them. They load on demand, in their
// own files, the first time the Reader opens (and stay loaded), so every other page starts without them.
import { useEffect, useState } from "react";
import type { Drama } from "@/content/dramas";
import type { Episode } from "@/content/cinema/types";

export interface ListenData {
  dramaFor: (book: string, ch: number) => Drama | undefined;
  episodeFor: (book: string, ch: number) => Episode | undefined;
  trailerFor: (book: string) => Episode | undefined;
}

let loading: Promise<ListenData> | null = null;
let loaded: ListenData | null = null;
export function loadListenData(): Promise<ListenData> {
  loading ??= Promise.all([import("@/content/dramas"), import("@/content/cinema")]).then(([d, c]) =>
    (loaded = { dramaFor: d.dramaFor, episodeFor: c.episodeFor, trailerFor: c.trailerFor }));
  // a failed download (offline) may be tried again on the next visit
  loading.catch(() => { loading = null; });
  return loading;
}

/** the listen data, or null while it loads */
export function useListenData(): ListenData | null {
  const [data, setData] = useState<ListenData | null>(loaded);
  useEffect(() => {
    if (data) return;
    let on = true;
    loadListenData().then((d) => { if (on) setData(d); }).catch(() => {});
    return () => { on = false; };
  }, [data]);
  return data;
}
