// Profile → Delete account (audit F04). Asks for a typed confirmation, then the server deletes the account and every
// row linked to it (server/account.ts). Afterwards this device's copy is cleared and the app starts again as a new guest.
import { useId, useState } from "react";
import { Trash2 } from "lucide-react";
import { apiFetch, signOut } from "@/lib/account";
import { resetAllStores } from "@/lib/store";
import { toast } from "@/components/Toast";

export function DeleteAccount({ guest }: { guest: boolean }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ids = useId();
  const what = guest ? "your guest data" : "your account";

  const run = async () => {
    setBusy(true); setError("");
    try {
      const r = await apiFetch("/api/account/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ confirm: "DELETE" }) });
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) throw new Error(j.error === "not_configured" ? "Deleting isn’t available on this server." : j.error === "too_fast" ? "Please wait a minute and try again." : "Couldn’t delete. Nothing was removed; please try again.");
      resetAllStores();
      await signOut().catch(() => {});
      toast(guest ? "Your guest data was deleted" : "Your account and its data were deleted");
      location.assign("/");
    } catch (e) { setError((e as Error).message); setBusy(false); }
  };

  if (!open) {
    return (
      <button type="button" className="rs-row me-row me-danger" onClick={() => setOpen(true)} aria-expanded={false}>
        <span className="me-ic" aria-hidden><Trash2 size={18} /></span>
        <span className="rs-tx"><strong>{guest ? "Delete my guest data" : "Delete account"}</strong><span>Permanently remove {what} and everything saved with it</span></span>
      </button>
    );
  }
  return (
    <div className="me-delete" id={`${ids}-panel`} role="region" aria-labelledby={`${ids}-h`}>
      <h3 id={`${ids}-h`}>Delete {what}?</h3>
      <p id={`${ids}-d`}>This permanently removes your notes, highlights, bookmarks, studies, plans, progress, notification devices, Huddle games you host, shared studies you own (for everyone in them) and pictures you had painted. It can’t be undone.</p>
      <label htmlFor={`${ids}-in`}>Type <strong>DELETE</strong> to confirm</label>
      <input id={`${ids}-in`} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" aria-describedby={`${ids}-d`} disabled={busy} />
      {error && <p role="alert" className="me-delete-error">{error}</p>}
      <div className="me-delete-actions">
        <button className="btn danger" disabled={typed.trim() !== "DELETE" || busy} onClick={() => void run()}>{busy ? "Deleting…" : `Delete ${guest ? "guest data" : "account"}`}</button>
        <button className="btn" disabled={busy} onClick={() => { setOpen(false); setTyped(""); setError(""); }}>Cancel</button>
      </div>
    </div>
  );
}
