// The account dialog. Two looks: "Create account" (a pink welcome panel, first and last name, email, password and
// confirmation) and "Sign in" (a dark welcome-back panel, email and password); the forgotten-password, new-password and
// "check your email" screens share the sign-in look. It opens from the account menu, and by itself when a guest tries
// the AI guide, voices or pictures (which need an account so usage can be tracked and limited).
import { useEffect, useState } from "react";
import { Check, Eye, EyeOff, Headphones, ImageIcon, Link2Off, Lock, Mail, RefreshCw, Sparkles, Users, X } from "lucide-react";
import { Dialog } from "./Dialog";
import { toast } from "./Toast";
import { Wordmark } from "./Wordmark";
import { resendConfirmation, resetPassword, setNewPassword, signInWithEmail, signUpWithEmail, takePendingAsk, useAccount } from "@/lib/account";

type Mode = "signup" | "signin" | "forgot" | "recover" | "sent";
type Reason = "guide" | "voice" | "pictures" | "limit" | "menu" | "recover" | "together" | "link-expired" | "link-elsewhere";

const WHY: Partial<Record<Reason, { title: string; text: string; icon: React.ReactNode }>> = {
  guide: { title: "Ask the Study Guide", text: "A free account lets you chat with the AI guide.", icon: <Sparkles size={16} /> },
  voice: { title: "Hear it read aloud", text: "A free account lets you listen to narrations and people’s voices.", icon: <Headphones size={16} /> },
  pictures: { title: "Paint a picture", text: "A free account lets you paint pictures for your plans and studies.", icon: <ImageIcon size={16} /> },
  together: { title: "Study together", text: "A free account lets you share a study and work on it live with your group.", icon: <Users size={16} /> },
};
/** shown above the sign-in form when an email link couldn't sign the person in */
const LINK_NOTICE: Partial<Record<Reason, { title: string; text: string }>> = {
  "link-expired": { title: "That link has expired or was already used", text: "Sign in below. Forgot your password, or still need to confirm your email? You can ask for a new link here." },
  "link-elsewhere": { title: "Almost there — please sign in", text: "This link was opened in a different browser from the one you used. Sign in with your email and password." },
};
const PERKS = [
  { icon: <Sparkles size={15} />, text: "Chat with the Study Guide every day" },
  { icon: <Headphones size={15} />, text: "Listen to stories in their own voices" },
  { icon: <ImageIcon size={15} />, text: "Paint covers for your plans" },
  { icon: <RefreshCw size={15} />, text: "Notes and studies on every device" },
];

/** 0–4: length, mixed case, a number, a symbol */
const strength = (p: string) => (p.length >= 8 ? 1 : 0) + (/[a-z]/.test(p) && /[A-Z]/.test(p) ? 1 : 0) + (/\d/.test(p) ? 1 : 0) + (/[^A-Za-z0-9]/.test(p) ? 1 : 0);
const STRENGTH = ["Too short", "Weak", "Fair", "Good", "Strong"];

export function AuthDialog() {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<Reason>("menu");
  const [mode, setMode] = useState<Mode>("signup");
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<{ email: string; what: "confirm" | "reset" } | null>(null);
  const [unconfirmed, setUnconfirmed] = useState(false); // sign-in refused until the email is confirmed
  const [againAt, setAgainAt] = useState(0); // when "Send it again" may be used (one email a minute per address)
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { if (againAt <= now) return; const t = setTimeout(() => setNow(Date.now()), 1000); return () => clearTimeout(t); }, [againAt, now]);

  useEffect(() => {
    const on = (e: Event) => {
      const r = ((e as CustomEvent).detail ?? "menu") as Reason | "signin";
      if (r === "link-expired" || r === "link-elsewhere") takePendingAsk(); // shown now
      if (r === "recover") { setReason("recover"); setMode("recover"); }
      else if (r === "signin") { setReason("menu"); setMode("signin"); }
      else if (r === "link-expired" || r === "link-elsewhere") { setReason(r); setMode("signin"); }
      else { setReason(r); setMode("signup"); }
      setError(null); setUnconfirmed(false); setPw(""); setPw2(""); setShow(false); setOpen(true);
    };
    window.addEventListener("bible:need-account", on);
    const missed = takePendingAsk(); // an email link noticed before this was listening
    if (missed) on(new CustomEvent("bible:need-account", { detail: missed }));
    return () => window.removeEventListener("bible:need-account", on);
  }, []);
  // close once signed in (after confirming the email in another tab, or signing in here)
  const status = useAccount().status;
  useEffect(() => { if (open && mode !== "recover" && status === "signed-in" && !busy) setOpen(false); }, [open, mode, status, busy]);
  if (!open) return null;

  const go = (m: Mode) => { setMode(m); setError(null); setUnconfirmed(false); setPw(""); setPw2(""); };
  const sent = (to: string, what: "confirm" | "reset") => { setSentTo({ email: to, what }); setMode("sent"); setAgainAt(Date.now() + 60_000); setNow(Date.now()); };
  const again = async (what: "confirm" | "reset", to: string) => {
    setBusy(true); setError(null);
    try {
      const r = what === "confirm" ? await resendConfirmation(to) : await resetPassword(to);
      if (!r.ok) return setError(r.error ?? "Couldn’t send the link.");
      sent(to, what); toast("Sent — check your inbox");
    } finally { setBusy(false); }
  };
  const close = () => setOpen(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null);
    if ((mode === "signup" || mode === "recover") && pw.length < 8) return setError("Choose a password of at least 8 characters.");
    if ((mode === "signup" || mode === "recover") && pw !== pw2) return setError("The two passwords don’t match.");
    if (mode === "signup" && (!first.trim() || !last.trim())) return setError("Please enter your first and last name.");
    setBusy(true);
    try {
      if (mode === "signup") {
        const r = await signUpWithEmail(email.trim(), pw, { first, last });
        if (!r.ok) return setError(r.error ?? "Couldn’t create the account.");
        if (r.confirm) sent(email.trim(), "confirm");
        else { toast(`Welcome, ${first.trim()} — you’re signed in`); close(); }
      } else if (mode === "signin") {
        const r = await signInWithEmail(email.trim(), pw);
        if (!r.ok) { setUnconfirmed(/confirm your email/i.test(r.error ?? "")); return setError(r.error ?? "Couldn’t sign in."); }
        toast("Welcome back — your studies are syncing"); close();
      } else if (mode === "forgot") {
        const r = await resetPassword(email.trim());
        if (!r.ok) return setError(r.error ?? "Couldn’t send the link.");
        sent(email.trim(), "reset");
      } else if (mode === "recover") {
        const r = await setNewPassword(pw);
        if (!r.ok) return setError(r.error ?? "Couldn’t save the new password.");
        toast("Password changed — you’re signed in"); close();
      }
    } finally { setBusy(false); }
  };

  const signup = mode === "signup";
  const why = WHY[reason];
  const notice = LINK_NOTICE[reason];
  const wait = Math.max(0, Math.ceil((againAt - now) / 1000));
  const s = strength(pw);
  const eye = (
    <button type="button" className="auth-eye" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
  );
  const heading = signup ? <>Begin your <span className="serif">study</span></>
    : mode === "signin" ? <>Welcome <span className="serif">back</span></>
    : mode === "sent" ? <>Check your <span className="serif">email</span></>
    : mode === "forgot" ? <>Forgot your <span className="serif">password?</span></>
    : <>A new <span className="serif">password</span></>;
  const sub = signup ? "Create your free account — it takes a minute."
    : mode === "signin" ? "Sign in to pick up where you left off."
    : mode === "forgot" ? "Enter your email and we’ll send you a link to choose a new one."
    : mode === "recover" ? "Choose a new password for your account." : "";

  return (
    // phones: the page opens without putting the cursor in a field, so the keyboard doesn't jump up and cover it
    <Dialog title={signup ? "Create your free account" : mode === "signin" ? "Sign in" : "Account"} center wide hideTitle onClose={close}
      initialFocus={window.matchMedia?.("(max-width: 600px)").matches ? ".auth-close" : undefined}>
      <div className={`auth ${signup ? "is-signup" : "is-signin"}`}>
        <aside className="auth-art" aria-hidden>
          <span className="auth-logo"><Wordmark size={14} /></span>
          <div className="auth-art-copy">
            <h2>{signup ? <>Every word,{" "}<br /><span className="serif">closer.</span></> : <>Good to see{" "}<br /><span className="serif">you again.</span></>}</h2>
            <p>{signup ? "Read, study and listen — with a guide beside you." : "Your plans, notes and studies are right where you left them."}</p>
          </div>
          {signup ? (
            <ul className="auth-perks">{PERKS.map((p) => <li key={p.text}><span>{p.icon}</span>{p.text}</li>)}</ul>
          ) : (
            <blockquote className="auth-verse"><span className="serif">“Thy word is a lamp unto my feet, and a light unto my path.”</span><cite>Psalm 119:105</cite></blockquote>
          )}
        </aside>

        <section className="auth-main">
          <button type="button" className="icon-btn sm auth-close" onClick={close} aria-label="Close"><X size={16} /></button>
          {(mode === "signup" || mode === "signin") && (
            <div className="auth-tabs" role="tablist" aria-label="Account">
              <button type="button" role="tab" aria-selected={signup} className={signup ? "on" : ""} onClick={() => go("signup")}>Create account</button>
              <button type="button" role="tab" aria-selected={mode === "signin"} className={mode === "signin" ? "on" : ""} onClick={() => go("signin")}>Sign in</button>
            </div>
          )}
          <h3 className="auth-h">{heading}</h3>
          {sub && <p className="auth-sub">{sub}</p>}

          {mode === "sent" && sentTo ? (
            <div className="auth-sent">
              <span className="auth-mail"><Mail size={22} /></span>
              <p>We sent a link to <b>{sentTo.email}</b>.</p>
              <p className="tiny">{sentTo.what === "confirm" ? "Open it to confirm your email — you’ll come back here signed in, with everything you saved." : "Open it to choose a new password."} If it doesn’t arrive in a minute, check your spam folder.</p>
              <p className="tiny auth-again">Nothing yet?{" "}
                <button type="button" className="auth-link" disabled={busy || wait > 0} onClick={() => void again(sentTo.what, sentTo.email)}>{wait > 0 ? `Send it again in ${wait} s` : "Send it again"}</button>
              </p>
              {error && <p className="auth-error" role="alert"><Lock size={14} /> {error}</p>}
              <button type="button" className="btn auth-submit dark" onClick={close}>Done</button>
            </div>
          ) : (
            <form id="auth-form" onSubmit={submit} className="auth-form" noValidate={false}>
              {why && signup && <div className="auth-why"><span>{why.icon}</span><div><strong>{why.title}</strong><p>{why.text}</p></div></div>}
              {notice && mode === "signin" && <div className="auth-why" role="status"><span><Link2Off size={16} /></span><div><strong>{notice.title}</strong><p>{notice.text}</p></div></div>}
              {signup && (
                <div className="auth-row">
                  <div className="auth-field"><label htmlFor="auth-first">First name</label><input id="auth-first" data-autofocus className="field" autoComplete="given-name" required value={first} onChange={(e) => setFirst(e.target.value)} placeholder="Ruth" /></div>
                  <div className="auth-field"><label htmlFor="auth-last">Last name</label><input id="auth-last" className="field" autoComplete="family-name" required value={last} onChange={(e) => setLast(e.target.value)} placeholder="Smith" /></div>
                </div>
              )}
              {mode !== "recover" && (
                <div className="auth-field"><label htmlFor="auth-email">Email</label><input id="auth-email" data-autofocus={!signup || undefined} className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></div>
              )}
              {mode !== "forgot" && (
                <div className="auth-field">
                  <div className="auth-label-row">
                    <label htmlFor="auth-pw">{mode === "recover" ? "New password" : "Password"}</label>
                    {mode === "signin" && <button type="button" className="auth-link" onClick={() => go("forgot")}>Forgot password?</button>}
                  </div>
                  <div className="auth-pw">
                    <input id="auth-pw" data-autofocus={mode === "recover" || undefined} className="field" type={show ? "text" : "password"} required minLength={mode === "signin" ? 1 : 8} autoComplete={mode === "signin" ? "current-password" : "new-password"} value={pw} onChange={(e) => setPw(e.target.value)} placeholder={mode === "signin" ? "Your password" : "At least 8 characters"} />
                    {eye}
                  </div>
                  {(signup || mode === "recover") && pw && (
                    <div className={`auth-strength s${s}`} aria-live="polite"><span><i /><i /><i /><i /></span>{STRENGTH[s]}</div>
                  )}
                </div>
              )}
              {(signup || mode === "recover") && (
                <div className="auth-field">
                  <label htmlFor="auth-pw2">Confirm password</label>
                  <div className="auth-pw">
                    <input id="auth-pw2" className={`field${pw2 && pw2 !== pw ? " bad" : ""}`} type={show ? "text" : "password"} required autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} placeholder="Type it again" />
                    {pw2 && pw2 === pw && <span className="auth-match" aria-label="Passwords match"><Check size={15} /></span>}
                  </div>
                </div>
              )}
              {error && <p className="auth-error" role="alert"><Lock size={14} /> {error}</p>}
              {unconfirmed && mode === "signin" && (
                <button type="button" className="auth-link auth-resend" disabled={busy} onClick={() => void again("confirm", email.trim())}>Send the confirmation email again</button>
              )}
              <button className={`btn auth-submit ${signup ? "primary" : "dark"}`} type="submit" disabled={busy}>
                {busy ? "Please wait…" : signup ? "Create account" : mode === "signin" ? "Sign in" : mode === "forgot" ? "Send me a link" : "Save new password"}
              </button>
              <p className="auth-switch">
                {signup && <>Already have an account? <button type="button" onClick={() => go("signin")}>Sign in</button></>}
                {mode === "signin" && <>New here? <button type="button" onClick={() => go("signup")}>Create a free account</button></>}
                {mode === "forgot" && <>Remembered it? <button type="button" onClick={() => go("signin")}>Back to sign in</button></>}
              </p>
              {signup && <p className="tiny auth-note">Free accounts include a daily allowance of AI messages, listening and pictures. Everything you saved as a guest comes with you.</p>}
            </form>
          )}
        </section>
      </div>
    </Dialog>
  );
}
