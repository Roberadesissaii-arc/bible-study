// Vite plugin: the Reader's per-chapter listening files (src/lib/listenSplit.ts, audit F15).
//   build:      writes listen/index.json and listen/<BOOK>-<ch>.json into the output (dist/, dist-e2e/)
//   dev server: builds them on request from the current src/content files, so a chapter the owner's tools just wrote
//               shows without a restart
// The client asks for /listen/<file>?v=<build>, so a new deploy is never hidden by a cached copy.
import type { Plugin } from "vite";
import type { Drama } from "../src/content/dramas";
import type { Episode } from "../src/content/cinema/types";
import { isHeldDrama, isHeldEpisode, type MediaProfile } from "../src/content/media-holds";

/** The build's media profile: MEDIA_PROFILE=private-personal only for the owner-only self-hosted bundle (selfhost-bundle.yml).
 *  The server checks again for every file (server/media-profile.ts), so a listing here never releases a recording by itself. */
const profile: MediaProfile = process.env.MEDIA_PROFILE === "private-personal" ? "private-personal" : "public";
/** recordings held back until their rights are confirmed don't reach the Reader */
const released = (all: Drama[]) => all.filter((x) => !isHeldDrama(x.id, profile));
const releasedEpisodes = (all: Episode[]) => all.filter((x) => !isHeldEpisode(x.id, profile));

type Builder = (dramas: Drama[], episodes: Episode[], bigPicture: boolean) => Map<string, unknown>;
const NAME = /^[A-Za-z0-9-]{1,40}\.json$/;

export function listenFiles(): Plugin {
  return {
    name: "listen-files",
    configureServer(server) {
      server.middlewares.use("/listen", (req, res, next) => {
        const name = (req.url ?? "").split("?")[0].replace(/^\//, "");
        if (!NAME.test(name)) return next();
        Promise.all([server.ssrLoadModule("/src/content/dramas.ts"), server.ssrLoadModule("/src/content/cinema/index.ts"), server.ssrLoadModule("/src/lib/listenSplit.ts")])
          .then(([d, c, s]) => {
            const files = (s.buildListenFiles as Builder)(released(d.DRAMAS as Drama[]), releasedEpisodes(c.EPISODES as Episode[]), !!c.BIG_PICTURE);
            const file = files.get(name);
            if (file === undefined) { res.statusCode = 404; return res.end(); }
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            res.setHeader("Cache-Control", "no-cache");
            res.end(JSON.stringify(file));
          })
          .catch(next);
      });
    },
    async generateBundle() {
      const [{ DRAMAS }, { EPISODES, BIG_PICTURE }, { buildListenFiles }] = await Promise.all([
        import("../src/content/dramas"), import("../src/content/cinema/index"), import("../src/lib/listenSplit"),
      ]);
      const files = buildListenFiles(released(DRAMAS), releasedEpisodes(EPISODES), BIG_PICTURE);
      for (const [name, value] of files) this.emitFile({ type: "asset", fileName: `listen/${name}`, source: JSON.stringify(value) });
    },
  };
}
