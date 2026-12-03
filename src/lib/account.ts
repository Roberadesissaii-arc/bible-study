// Accounts: everyone starts as a guest (Supabase anonymous sign-in), so their data is saved to the cloud from the
// first visit. Creating an account (email and password) or signing in keeps what they saved on this device: the sync
// engine merges it into the account. The AI guide, voices and pictures need an account, so usage can be tracked.
import { useSyncExternalStore } from "react";
import type { Session } from "@supabase/supabase-js";
import { cloudEnabled, openedAt, supabase } from "./supabase";

export interface Account { status: "local" | "loading" | "guest" | "signed-in"; uid: string | null; name: string | null; email: string | null; photo: string | null }
let state: Account = { status: cloudEnabled ? "loading" : "local", uid: null, name: null, email: null, photo: null };
let token: string | null = null;
const subs = new Set<() => void>();
const set = (s: Session | null) => {
  token = s?.access_token ?? null;
  const u = s?.user;
  const meta = (u?.user_metadata ?? {}) as { full_name?: string; name?: string; avatar_url?: string; picture?: string };
  state = !cloudEnabled ? state : !u ? { status: "loading", uid: null, name: null, email: null, photo: null }
    : { status: u.is_anonymous ? "guest" : "signed-in", uid: u.id, name: meta.full_name ?? meta.name ?? null, email: u.email || null, photo: meta.avatar_url ?? meta.picture ?? null };
  subs.forEach((f) => f());
};
export const getAccount = () => state;
export const subscribeAccount = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useAccount = () => useSyncExternalStore(subscribeAccount, getAccount, getAccount);

/** Start listening; signs in as a guest when nobody is signed in. Called once at app start. */
export function startAccount() {
  if (!supabase) return;
  supabase.auth.onAuthStateChange((event, s) => {
    set(s);
    // after signing out, carry on as a fresh guest
    if (event === "SIGNED_OUT") void supabase!.auth.signInAnonymously().then(({ data }) => set(data.session));
    if (event === "PASSWORD_RECOVERY") { recovering = true; window.dispatchEvent(new CustomEvent("bible:need-account", { detail: "recover" })); }
  });
  const link = readEmailLink();
  void supabase.auth.getSession().then(async ({ data }) => {
    if (link?.kind === "token") {
      // a confirmation or reset link from an email: it works in whichever browser opens it (no stored code needed)
      const { data: v, error } = await supabase!.auth.verifyOtp({ token_hash: link.hash, type: link.type });
      if (!error && v.session) return set(v.session); // a reset also fires PASSWORD_RECOVERY above
      linkProblem("link-expired");
    } else if (link?.kind === "error") linkProblem("link-expired");
    else if (link?.kind === "code" && (!data.session || data.session.user.is_anonymous)) linkProblem("link-elsewhere");
    if (data.session) return set(data.session);
    const { data: guest } = await supabase!.auth.signInAnonymously(); // offline: the app keeps working locally and retries next load
    set(guest.session);
  });
}

/* ── links in sign-up and password emails ── */
type EmailLink = { kind: "token"; hash: string; type: "email" | "recovery" } | { kind: "error" } | { kind: "code" };
/** What the address bar brought, with the one-time parts taken out of it at once (they must not stay in history). */
function readEmailLink(): EmailLink | null {
  const opened = new URL(openedAt || window.location.href);
  const hash = new URLSearchParams(opened.hash.slice(1));
  const q = opened.searchParams;
  let link: EmailLink | null = null;
  const t = q.get("type");
  if (q.get("token_hash") && (t === "email" || t === "signup" || t === "recovery")) link = { kind: "token", hash: q.get("token_hash")!, type: t === "recovery" ? "recovery" : "email" };
  else if (q.get("error_code") || hash.get("error_code")) link = { kind: "error" };
  else if (q.get("code")) link = { kind: "code" }; // the older kind of link: supabase-js exchanges it, in the browser that asked
  if (!link) return null;
  const now = new URL(window.location.href), p = now.searchParams; // tidy the address as it is now
  for (const k of ["token_hash", "type", "error", "error_code", "error_description", "sb"]) p.delete(k);
  if (link.kind !== "code") window.history.replaceState(window.history.state, "", now.pathname + (p.toString() ? `?${p}` : ""));
  return link;
}
/** Tell the person why the link didn't sign them in (the account dialog explains and offers what to do next). */
function linkProblem(reason: "link-expired" | "link-elsewhere") {
  if (reason === "link-elsewhere") {
    const url = new URL(window.location.href); url.searchParams.delete("code");
    window.history.replaceState(window.history.state, "", url.pathname + (url.searchParams.toString() ? `?${url.searchParams}` : ""));
  }
  pendingAsk = reason; // the dialog may not be listening yet on a fresh page load; it takes this when it mounts
  setTimeout(() => window.dispatchEvent(new CustomEvent("bible:need-account", { detail: reason })), 0);
}
let pendingAsk: "link-expired" | "link-elsewhere" | null = null;
/** A link problem the account dialog hasn't shown yet (it calls this when it mounts, and whenever it opens). */
export function takePendingAsk() { const p = pendingAsk; pendingAsk = null; return p; }

/* ── email accounts ── */
const back = () => window.location.origin + "/";
/** Create an account. Supabase emails a confirmation link; once confirmed, the person is signed in and whatever they
 *  saved as a guest on this device is merged into the new account by the sync engine. */
export async function signUpWithEmail(email: string, password: string, name: { first: string; last: string }): Promise<{ ok: boolean; confirm: boolean; error?: string }> {
  if (!supabase) return { ok: false, confirm: false, error: "The cloud isn’t set up." };
  const first_name = name.first.trim(), last_name = name.last.trim(), full_name = `${first_name} ${last_name}`.trim();
  const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: back(), data: { first_name, last_name, full_name } } });
  if (error) return { ok: false, confirm: false, error: friendly(error.message) };
  // an email that already has an account comes back with no identities
  if (data.user && !data.user.identities?.length) return { ok: false, confirm: false, error: "That email already has an account — sign in instead." };
  return { ok: true, confirm: !data.session };
}
/** Sign in to an existing account (this device's guest data is merged into it). */
export async function signInWithEmail(email: string, password: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: "The cloud isn’t set up." };
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? { ok: false, error: friendly(error.message) } : { ok: true };
}
/** Send the confirmation email again (allowed once a minute per address). */
export async function resendConfirmation(email: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: "The cloud isn’t set up." };
  const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: back() } });
  return error ? { ok: false, error: friendly(error.message) } : { ok: true };
}
/** Email a link to choose a new password. */
export async function resetPassword(email: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: "The cloud isn’t set up." };
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: back() });
  return error ? { ok: false, error: friendly(error.message) } : { ok: true };
}
/** Set a new password (after following the reset link). */
export async function setNewPassword(password: string): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: "The cloud isn’t set up." };
  const { error } = await supabase.auth.updateUser({ password });
  return error ? { ok: false, error: friendly(error.message) } : { ok: true };
}
const friendly = (m: string) =>
  /invalid login/i.test(m) ? "Wrong email or password." :
  /email not confirmed/i.test(m) ? "Please confirm your email first — check your inbox for the link." :
  /rate limit|too many/i.test(m) ? "Too many attempts — please wait a few minutes and try again." :
  /only request this after/i.test(m) ? "A link was sent less than a minute ago — please wait a moment before asking again." :
  /password should be/i.test(m) ? "Choose a longer password (at least 8 characters)." :
  /invalid.*email|email.*invalid/i.test(m) ? "That doesn’t look like an email address." : m;

/** A reset link was followed: the app should ask for a new password. */
let recovering = false;
export const isRecovering = () => recovering;

/** The AI guide, voices and pictures need an account: ask a guest to create one (the account dialog listens). */
export function needAccount(reason: "guide" | "voice" | "pictures" | "limit" | "together" = "guide") {
  window.dispatchEvent(new CustomEvent("bible:need-account", { detail: reason }));
}
/** true when this person may use the AI guide, voices and pictures (an account, or no cloud at all) */
export const canUsePaid = () => state.status === "local" || state.status === "signed-in";

/** Sign out; the app carries on as a fresh guest. */
export async function signOut() { if (supabase) await supabase.auth.signOut(); }

/** Where the app's /api requests go: this site, unless VITE_API_BASE points to a separate API server. */
const API_BASE = ((import.meta.env.VITE_API_BASE as string | undefined) ?? "").replace(/\/$/, "");

/** fetch for the app's own /api routes: adds the sign-in token so the server knows who is asking */
export async function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  if (supabase && !token) token = (await supabase.auth.getSession()).data.session?.access_token ?? null;
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(API_BASE && url.startsWith("/api/") ? API_BASE + url : url, { ...init, headers });
}
