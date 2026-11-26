// The owner's usage dashboard (/admin): accounts, guests, daily use of the AI guide, voices and pictures, the most used
// parts of the app, every account with its plan and use, and the plans' daily limits. Admins only: the database
// functions behind it refuse anyone whose profile role is not 'admin'.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, RefreshCw } from "lucide-react";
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

  return (
    <div className="page admin">
      <div className="page-title">
        <div><Link to="/" className="tiny-link"><ArrowLeft size={13} /> Home</Link><h1>Usage <span className="serif">who uses what</span></h1><p className="muted">Accounts, limits and the AI, voice and picture use behind your bills.</p></div>
        <button className="btn" onClick={() => void load()} disabled={busy}><RefreshCw size={15} className={busy ? "nr-spin" : ""} /> Refresh</button>
      </div>

      <div className="adm-cards">
        <div className="adm-card"><span>Accounts</span><b>{fmt(totals.accounts)}</b><small>{fmt(totals.guests)} guests</small></div>
        <div className="adm-card"><span>Study Guide today</span><b>{fmt(today?.guide ?? 0)}</b><small>messages · {fmt(today?.people ?? 0)} people</small></div>
        <div className="adm-card"><span>Listening today</span><b>{mins(today?.voice_chars ?? 0)}</b><small>{fmt(today?.voice_chars ?? 0)} characters</small></div>
        <div className="adm-card"><span>Pictures today</span><b>{fmt(today?.pictures ?? 0)}</b><small>painted</small></div>
      </div>

      <div className="adm-grid">
        <section className="card pad">
          <h2 className="card-h-sm">Last 14 days</h2>
          {totals.days.length === 0 ? <p className="muted">No AI, voice or picture use yet.</p> : (
            <table className="adm-table">
              <thead><tr><th>Day</th><th>People</th><th>Guide</th><th>Listening</th><th>Pictures</th></tr></thead>
              <tbody>{totals.days.map((d) => (
                <tr key={d.day}><td>{d.day}</td><td>{fmt(d.people)}</td><td><span className="adm-bar"><i style={{ width: `${(Number(d.guide) / maxDay) * 100}%` }} /></span>{fmt(d.guide)}</td><td>{mins(d.voice_chars)}</td><td>{fmt(d.pictures)}</td></tr>
              ))}</tbody>
            </table>
          )}
        </section>
        <section className="card pad">
          <h2 className="card-h-sm">What people use (14 days)</h2>
          <ul className="adm-list">{totals.events.map((e) => <li key={e.name}><span>{e.name.replace(/_/g, " ")}</span><b>{fmt(e.n)}</b></li>)}</ul>
          <h2 className="card-h-sm" style={{ marginTop: 16 }}>Most visited pages</h2>
          <ul className="adm-list">{totals.pages.map((e) => <li key={e.page}><span>{e.page}</span><b>{fmt(e.n)}</b></li>)}</ul>
        </section>
      </div>

      <section className="card pad">
        <div className="row-between"><h2 className="card-h-sm">People (use in the last 7 days)</h2><label className="tiny"><input type="checkbox" checked={showGuests} onChange={(e) => setShowGuests(e.target.checked)} /> Show guests</label></div>
        <div className="adm-scroll">
          <table className="adm-table">
            <thead><tr><th>Account</th><th>Plan</th><th>Guide</th><th>Listening</th><th>Pictures</th><th>Saved items</th><th>Last seen</th></tr></thead>
            <tbody>{shown.map((p) => (
              <tr key={p.id}>
                <td>{p.guest ? <span className="muted">Guest {p.id.slice(0, 6)}</span> : p.email}{p.role === "admin" && <span className="adm-badge">admin</span>}</td>
                <td>{p.guest ? "—" : <Select label="Plan" size="sm" value={p.plan} onChange={(v) => void setPlan(p.id, v)} options={plans.filter((x) => x.id !== "guest").map((x) => ({ value: x.id, label: x.name }))} />}</td>
                <td>{fmt(p.guide)}</td><td>{mins(p.voice_chars)}</td><td>{fmt(p.pictures)}</td><td>{fmt(p.items)}</td><td>{when(p.last_seen)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section className="card pad">
        <h2 className="card-h-sm">Plans · daily limits</h2>
        <p className="tiny" style={{ marginTop: 2 }}>Change a number and save; everyone on that plan gets the new limit within a minute. Per-minute bursts: {plans.filter((p) => p.id !== "guest").map((p) => `${p.name} ${p.guide_per_minute}/${p.voice_per_minute}/${p.pictures_per_minute}`).join(" · ")} (guide/voice/pictures).</p>
        <div className="adm-scroll">
          <table className="adm-table">
            <thead><tr><th>Plan</th><th>Guide messages</th><th>Listening (characters)</th><th>Pictures</th><th /></tr></thead>
            <tbody>{plans.filter((p) => p.id !== "guest").map((p) => (
              <tr key={p.id}>
                <td><b>{p.name}</b></td>
                {(["guide_daily", "voice_chars_daily", "pictures_daily"] as const).map((k) => (
                  <td key={k}><input className="field adm-num" type="number" min={0} value={p[k]} onChange={(e) => setPlans((all) => all.map((x) => (x.id === p.id ? { ...x, [k]: Number(e.target.value) } : x)))} aria-label={`${p.name} ${k}`} /></td>
                ))}
                <td><button className="btn sm" onClick={() => void savePlan(plans.find((x) => x.id === p.id) ?? p)}>Save</button></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
