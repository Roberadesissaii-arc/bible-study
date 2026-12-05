// The owner's usage dashboard (/admin): accounts, guests, daily use of the AI guide, voices and pictures, the most used
// parts of the app, every account with its plan and use, and the plans' daily limits. Admins only: the database
// functions behind it refuse anyone whose profile role is not 'admin'.
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, Bookmark, Headphones, Image as ImageIcon, MessageSquare, RefreshCw, Users } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAccount } from "@/lib/account";
import { toast } from "@/components/Toast";
import { Select } from "@/components/Select";

interface Person { id: string; email: string | null; plan: string; role: string; guest: boolean; created_at: string; last_seen: string; guide: number; voice_chars: number; pictures: number; items: number }
interface Totals { days: { day: string; people: number; guide: number; voice_chars: number; pictures: number }[]; accounts: number; guests: number; events: { name: string; n: number }[]; pages: { page: string; n: number }[] }
interface PlanRow { id: string; name: string; guide_daily: number; voice_chars_daily: number; pictures_daily: number; guide_per_minute: number; voice_per_minute: number; pictures_per_minute: number; sort: number }

const fmt = (n: number) => Number(n ?? 0).toLocaleString();
const mins = (c: number) => `${Math.round(Number(c ?? 0) / 1000)} min`;
const when = (s: string) => new Date(s).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

/** "Fri 5 Dec" for a UTC day (YYYY-MM-DD); with `long`, "Friday 5 December" */
const dayName = (day: string, long = false) => new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, { weekday: long ? "long" : "short", day: "numeric", month: long ? "long" : "short", timeZone: "UTC" });
/** "just now", "5 min ago", "3 h ago", "2 d ago", then the date */
function ago(s: string) {
  const m = Math.round((Date.now() - new Date(s).getTime()) / 60000);
  return m < 2 ? "just now" : m < 60 ? `${m} min ago` : m < 48 * 60 ? `${Math.round(m / 60)} h ago` : m < 14 * 1440 ? `${Math.round(m / 1440)} d ago` : when(s);
}

function Stat({ icon, label, value, sub }: { icon: ReactNode; label: string; value: string; sub: string }) {
  return <div className="adm-stat"><span className="adm-stat-ic" aria-hidden>{icon}</span><span className="adm-stat-l">{label}</span><b>{value}</b><small>{sub}</small></div>;
}

/** a ranked list with a bar behind each row, scaled to the largest */
function Rank({ rows, max, empty, events }: { rows: { k: string; label: string; n: number }[]; max: number; empty: string; events?: boolean }) {
  if (!rows.length) return <p className="adm-empty">{empty}</p>;
  return (
    <ol className={`adm-rank${events ? " is-events" : ""}`}>{rows.map((r, i) => (
      <li key={r.k}><span className="adm-rank-bar" style={{ width: `${(r.n / max) * 100}%` }} aria-hidden /><span className="adm-rank-i">{i + 1}</span><span className="adm-rank-l">{r.label}</span><b>{fmt(r.n)}</b></li>
    ))}</ol>
  );
}

export default function Admin() {
  const acc = useAccount();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [showGuests, setShowGuests] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    setBusy(true);
    const { data: ok } = await supabase.rpc("is_admin");
    setAllowed(!!ok);
    if (ok) {
      const [p, t, pl] = await Promise.all([supabase.rpc("admin_people", { p_days: 7 }), supabase.rpc("admin_totals", { p_days: 14 }), supabase.from("plans").select("*").order("sort")]);
      setPeople((p.data ?? []) as Person[]); setTotals(t.data as Totals); setPlans((pl.data ?? []) as PlanRow[]);
    }
    setBusy(false);
  }, []);
  useEffect(() => { if (acc.uid) void load(); }, [acc.uid, load]);

  if (!supabase) return <div className="page"><div className="empty"><h3>The cloud isn’t set up</h3><p>Add the Supabase keys to see usage.</p></div></div>;
  if (allowed === false) return <div className="page"><div className="empty" style={{ maxWidth: 520, margin: "40px auto" }}><h3>Admins only</h3><p>This dashboard is for the site’s owner. Sign in with an admin account.</p><Link className="btn primary" to="/" style={{ marginTop: 12 }}>Home</Link></div></div>;
  if (allowed === null || !totals) return <div className="page"><p className="muted">Loading…</p></div>;

  const today = totals.days[0];
  const setPlan = async (id: string, plan: string) => {
    const { error } = await supabase!.rpc("admin_set_plan", { p_user: id, p_plan: plan });
    toast(error ? "Couldn’t change the plan" : "Plan changed — it applies within a minute");
    void load();
  };
  const savePlan = async (p: PlanRow) => {
    const { error } = await supabase!.rpc("admin_update_plan", { p_plan: p.id, p_guide: p.guide_daily, p_voice: p.voice_chars_daily, p_pictures: p.pictures_daily });
    toast(error ? "Couldn’t save the limits" : `Saved the ${p.name} plan’s limits`);
  };
  const shown = people.filter((p) => showGuests || !p.guest);
  const maxDay = Math.max(1, ...totals.days.map((d) => Number(d.guide)));

  const byDay = new Map(totals.days.map((d) => [d.day, d]));
  const last14 = Array.from({ length: 14 }, (_, i) => { const day = new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10); return { day, d: byDay.get(day) }; });
  const maxEvent = Math.max(1, ...totals.events.map((e) => Number(e.n)));
  const maxPage = Math.max(1, ...totals.pages.map((e) => Number(e.n)));
  const accountsN = people.filter((p) => !p.guest).length;

  return (
    <div className="page admin">
      <header className="page-title adm-head">
        <div><h1>Usage <span className="serif">who uses what</span></h1><p className="sub">Accounts, limits and the AI, voice and picture use behind your bills.</p></div>
        <div className="adm-head-act">
          <Link className="btn" to="/check"><Activity size={15} /> System check</Link>
          <button className="btn" onClick={() => void load()} disabled={busy}><RefreshCw size={15} className={busy ? "nr-spin" : ""} /> Refresh</button>
        </div>
      </header>

      <section className="adm-hero" aria-label="Today">
        <div className="adm-hero-top">
          <span className="adm-eyebrow">Today · {dayName(today?.day ?? new Date().toISOString().slice(0, 10), true)}</span>
          <span className="adm-live"><i aria-hidden /> {fmt(today?.people ?? 0)} {Number(today?.people ?? 0) === 1 ? "person" : "people"} used the AI, voices or pictures</span>
        </div>
        <div className="adm-stats">
          <Stat icon={<Users size={18} />} label="Accounts" value={fmt(totals.accounts)} sub={`${fmt(totals.guests)} guests`} />
          <Stat icon={<MessageSquare size={18} />} label="Study Guide" value={fmt(today?.guide ?? 0)} sub="messages today" />
          <Stat icon={<Headphones size={18} />} label="Listening" value={mins(today?.voice_chars ?? 0)} sub={`${fmt(today?.voice_chars ?? 0)} characters`} />
          <Stat icon={<ImageIcon size={18} />} label="Pictures" value={fmt(today?.pictures ?? 0)} sub="painted today" />
        </div>
      </section>

      <div className="adm-grid">
        <section className="adm-card">
          <header className="adm-card-h"><h2>Last 14 <span className="serif">days</span></h2><small>Study Guide messages a day</small></header>
          <div className="adm-chart" role="img" aria-label={`Study Guide messages over the last 14 days: ${last14.map((x) => Number(x.d?.guide ?? 0)).join(", ")}`}>
            {last14.map(({ day, d }, i) => (
              <div key={day} className={`adm-col${i === 13 ? " is-today" : ""}`} title={`${dayName(day)} · ${fmt(d?.guide ?? 0)} messages`}>
                <span className="adm-col-bar"><i style={{ height: `${(Number(d?.guide ?? 0) / maxDay) * 100}%` }} /></span>
                <span className="adm-col-d">{Number(day.slice(8))}</span>
              </div>
            ))}
          </div>
          {totals.days.length === 0 ? <p className="adm-empty">No AI, voice or picture use yet.</p> : (
            <ul className="adm-days">{totals.days.map((d) => (
              <li key={d.day}>
                <span className="adm-date"><b>{dayName(d.day)}</b><small>{fmt(d.people)} {Number(d.people) === 1 ? "person" : "people"}</small></span>
                <span className="adm-mini">
                  <span title="Study Guide messages"><MessageSquare size={13} aria-label="Study Guide" /> {fmt(d.guide)}</span>
                  <span title="Listening"><Headphones size={13} aria-label="Listening" /> {mins(d.voice_chars)}</span>
                  <span title="Pictures"><ImageIcon size={13} aria-label="Pictures" /> {fmt(d.pictures)}</span>
                </span>
              </li>
            ))}</ul>
          )}
        </section>

        <section className="adm-card">
          <header className="adm-card-h"><h2>What people <span className="serif">use</span></h2><small>Last 14 days</small></header>
          <Rank rows={totals.events.map((e) => ({ k: e.name, label: e.name.replace(/_/g, " "), n: Number(e.n) }))} max={maxEvent} empty="Nothing recorded yet." events />
          <header className="adm-card-h adm-card-h2"><h2>Most visited <span className="serif">pages</span></h2></header>
          <Rank rows={totals.pages.map((e) => ({ k: e.page, label: e.page, n: Number(e.n) }))} max={maxPage} empty="No page views yet." />
        </section>
      </div>

      <section className="adm-card">
        <header className="adm-card-h adm-card-hrow">
          <div><h2>People <span className="serif">this week</span></h2><small>Use in the last 7 days · change a plan from the menu</small></div>
          <div className="pl-seg adm-seg" role="radiogroup" aria-label="Who to show">
            <button role="radio" aria-checked={!showGuests} onClick={() => setShowGuests(false)}>Accounts <b>{accountsN}</b></button>
            <button role="radio" aria-checked={showGuests} onClick={() => setShowGuests(true)}>Everyone <b>{people.length}</b></button>
          </div>
        </header>
        {shown.length === 0 ? <p className="adm-empty">No one yet.</p> : (
          <ul className="adm-people">{shown.map((p) => (
            <li key={p.id} className="adm-person">
              <span className={`adm-avatar${p.role === "admin" ? " is-admin" : ""}${p.guest ? " is-guest" : ""}`} aria-hidden>{p.guest ? "G" : (p.email ?? "?").charAt(0).toUpperCase()}</span>
              <span className="adm-who">
                <b>{p.guest ? `Guest ${p.id.slice(0, 6)}` : p.email}</b>
                <small>{p.role === "admin" && <span className="adm-badge">Admin</span>}Last seen {ago(p.last_seen)}</small>
              </span>
              <span className="adm-chips">
                <span title="Study Guide messages"><MessageSquare size={13} aria-hidden /> {fmt(p.guide)}<em> guide</em></span>
                <span title="Listening"><Headphones size={13} aria-hidden /> {mins(p.voice_chars)}</span>
                <span title="Pictures"><ImageIcon size={13} aria-hidden /> {fmt(p.pictures)}<em> pictures</em></span>
                <span title="Saved notes, highlights, bookmarks and studies"><Bookmark size={13} aria-hidden /> {fmt(p.items)}<em> saved</em></span>
              </span>
              <span className="adm-plan">{p.guest ? <span className="adm-guest">Guest</span> : <Select label="Plan" size="sm" value={p.plan} onChange={(v) => void setPlan(p.id, v)} options={plans.filter((x) => x.id !== "guest").map((x) => ({ value: x.id, label: x.name }))} align="end" />}</span>
            </li>
          ))}</ul>
        )}
      </section>

      <section className="adm-card">
        <header className="adm-card-h"><h2>Plans · <span className="serif">daily limits</span></h2><small>Change a number and save; everyone on that plan gets the new limit within a minute.</small></header>
        <div className="adm-plans">{plans.filter((p) => p.id !== "guest").map((p) => (
          <div key={p.id} className="adm-plan-card">
            <div className="adm-plan-h"><b>{p.name}</b><small title="Most per minute: guide / voice / pictures">{p.guide_per_minute}/{p.voice_per_minute}/{p.pictures_per_minute} a minute</small></div>
            {([["guide_daily", "Study Guide messages"], ["voice_chars_daily", "Listening (characters)"], ["pictures_daily", "Pictures"]] as const).map(([k, label]) => (
              <label key={k} className="adm-field"><span>{label}</span>
                <input className="field adm-num" type="number" min={0} inputMode="numeric" value={p[k]} onChange={(e) => setPlans((all) => all.map((x) => (x.id === p.id ? { ...x, [k]: Number(e.target.value) } : x)))} /></label>
            ))}
            <button className="btn primary adm-save" onClick={() => void savePlan(plans.find((x) => x.id === p.id) ?? p)}>Save {p.name}</button>
          </div>
        ))}</div>
      </section>
    </div>
  );
}
