// App Timer's tab on Deck's phone app (the `Mobile` export), drawn with Deck's phone kit: the timers running, each
// counting down and cancelled with a tap; the warning before one fires, as a sheet; and a screen to start one: close
// an app running on the PC, or open one installed there (each picked from the PC's own list, or typed), then in so many
// minutes or at a time, repeating on chosen days. The jobs are the PC's own file (useScheduler), so the PC's scheduler
// closes or opens the app. Browsing for a program is the PC's: it is a file dialog there.
import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { AppWindow, Check, Play, Plus, Search, Timer, X, XCircle } from "lucide-react";
import { listApps, listInstalled, type AppProc } from "../../shim/bridge.js";
import { Button, Group, Row, Sheet, Stack, Switch, toast, useNav } from "../../shim/mobile.js";
import { ALL_DAYS, countdown, nextFire, parseHHmm, type Job, type Weekday } from "../scheduler";
import { useScheduler } from "../useScheduler";

type Sched = ReturnType<typeof useScheduler>;
type Act = "close" | "open";
const field = "h-11 w-full rounded-[10px] border border-subtle bg-app px-3 text-[16px] text-text-primary outline-none focus:border-[var(--accent)]";
const errOf = (e: unknown) => String((e as Error)?.message ?? e);

function NewTimer({ sched }: { sched: Sched }) {
  const nav = useNav();
  const [action, setAction] = useState<Act>("close");
  const [apps, setApps] = useState<AppProc[] | null>(null);
  const [q, setQ] = useState("");
  const [target, setTarget] = useState("");
  const [mode, setMode] = useState<"delay" | "atTime">("delay");
  const [minutes, setMinutes] = useState("30");
  const [time, setTime] = useState("18:00");
  const [recurring, setRecurring] = useState(false);
  const [days, setDays] = useState<Weekday[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    setApps(null); setTarget("");
    (action === "close" ? listApps() : listInstalled()).then(setApps, (e) => { setApps([]); setError(errOf(e)); });
  }, [action]);
  const want = q.trim().toLowerCase();
  const shown = (apps ?? []).filter((a) => !want || `${a.name} ${a.title}`.toLowerCase().includes(want)).slice(0, 60);
  const pickOf = (a: AppProc) => (action === "open" ? a.path : a.name);
  const app = (target || q).trim();
  const start = () => {
    setError("");
    if (!app) return setError(action === "open" ? "Pick an app to open." : "Pick or type the app to close.");
    let fireAt: number, delayMin: number | undefined;
    if (mode === "delay") {
      const n = Number(minutes);
      if (!Number.isFinite(n) || n <= 0) return setError("Minutes must be a number above 0.");
      delayMin = n; fireAt = Date.now() + n * 60_000;
    } else {
      try { parseHHmm(time); } catch (e) { return setError(errOf(e)); }
      if (recurring && !days.length) return setError("Pick at least one day to repeat on.");
      const nf = nextFire({ mode, recurring, days, timeOfDay: time, fireAt: 0 }, Date.now());
      if (nf == null) return setError("Could not work out when that is.");
      fireAt = nf;
    }
    const label = action === "open" ? app.split(/[\\/]/).pop() || app : app;
    sched.add({ mode, recurring: mode === "atTime" && recurring, days: mode === "atTime" && recurring ? days : [], timeOfDay: mode === "atTime" ? time : undefined, delayMin, fireAt, label, payload: { action, app } });
    toast(`${action === "open" ? "Opens" : "Closes"} ${label} in ${countdown(fireAt - Date.now())}`);
    nav.back();
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto pb-6">
        <div className="mx-4 mt-3 flex gap-1 rounded-full bg-panel p-1">
          {([["close", "Close an app"], ["open", "Open an app"]] as const).map(([v, l]) => (
            <button key={v} onClick={() => setAction(v)} className={"h-9 flex-1 rounded-full text-[14px] " + (action === v ? "bg-card text-text-primary" : "text-text-muted")}>{l}</button>
          ))}
        </div>
        <div className="mx-4 mt-3 flex h-11 items-center gap-2 rounded-[10px] bg-panel px-3">
          <Search size={16} className="shrink-0 text-text-muted" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setTarget(""); }} placeholder={action === "close" ? "Find a running app, or type its name" : "Find an installed app"}
            autoCapitalize="off" autoCorrect="off" spellCheck={false} className="min-w-0 flex-1 bg-transparent text-[15px] text-text-primary outline-none placeholder:text-text-muted" />
        </div>
        <Group title={action === "close" ? "Running on the PC" : "Installed on the PC"}>
          {apps === null ? <p className="px-4 py-3 text-[14px] text-text-muted">Reading the PC's apps…</p>
            : !shown.length ? <p className="px-4 py-3 text-[14px] text-text-muted">{want ? `None match. "${q.trim()}" is used as typed.` : "None found."}</p>
            : shown.map((a) => <Row key={a.path || a.name} icon={<AppWindow size={19} />} label={a.title || a.name} note={action === "close" ? a.name : undefined} chevron={false}
              onClick={() => setTarget(pickOf(a))} right={target === pickOf(a) ? <Check size={18} style={{ color: "var(--accent)" }} /> : undefined} />)}
        </Group>
        <Group title="When">
          <div className="p-3">
            <div className="flex gap-1 rounded-full bg-app p-1">
              {([["delay", "In minutes"], ["atTime", "At a time"]] as const).map(([v, l]) => (
                <button key={v} onClick={() => setMode(v)} className={"h-9 flex-1 rounded-full text-[14px] " + (mode === v ? "bg-card text-text-primary" : "text-text-muted")}>{l}</button>
              ))}
            </div>
            <div className="mt-3">
              {mode === "delay"
                ? <div className="relative"><input value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/[^\d.]/g, ""))} inputMode="numeric" aria-label="Minutes" className={field + " pr-14"} /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[14px] text-text-muted">min</span></div>
                : <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time" className={field} />}
            </div>
          </div>
          {mode === "atTime" && <Row label="Repeat" right={<Switch on={recurring} set={setRecurring} label="Repeat on chosen days" />} />}
          {mode === "atTime" && recurring && (
            <div className="flex flex-wrap gap-1.5 px-4 pb-3">
              {ALL_DAYS.map((d) => {
                const on = days.includes(d);
                return <button key={d} onClick={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])}
                  className={"h-9 min-w-[44px] rounded-full px-3 text-[13.5px] " + (on ? "text-white" : "bg-card text-text-secondary")} style={on ? { background: "var(--accent)" } : undefined}>{d.slice(0, 3)}</button>;
              })}
            </div>
          )}
        </Group>
        {error && <p className="mx-5 mt-3 text-[13.5px] text-red-400">{error}</p>}
      </div>
      <div className="shrink-0 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-2">
        <Button kind="primary" onClick={start} disabled={!app} className="w-full">
          {app ? `${action === "open" ? "Open" : "Close"} ${action === "open" ? app.split(/[\\/]/).pop() : app} ${mode === "delay" ? `in ${minutes || "?"} min` : `at ${time}`}` : "Pick an app"}
        </Button>
      </div>
    </div>
  );
}

function Home({ sched }: { sched: Sched }) {
  const nav = useNav();
  const w = sched.warning;
  const pay = (j: Job) => (j.payload ?? {}) as { action?: Act; app?: string };
  const when = (j: Job) => (j.recurring ? `Repeats ${j.days.map((d) => d.slice(0, 3)).join(", ")}` : j.mode === "atTime" ? `At ${j.timeOfDay}` : "Once");
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto pb-6">
        {sched.jobs.length === 0
          ? <div className="mx-5 mt-6 flex items-start gap-3 text-[14px] leading-snug text-text-muted"><Timer size={19} className="mt-0.5 shrink-0" />No timers running. Start one: the PC closes or opens the app, even with Deck closed.</div>
          : <Group title="Running">
            {sched.jobs.map((j) => {
              const rem = j.fireAt - sched.now;
              return <Row key={j.id} icon={pay(j).action === "open" ? <Play size={19} /> : <XCircle size={19} />} label={j.label} note={`${pay(j).action === "open" ? "Opens" : "Closes"} · ${when(j)}`}
                value={<span className="font-mono tabular-nums" style={{ color: rem <= 300_000 ? "rgb(var(--tone-amber-400))" : undefined }}>{countdown(rem)}</span>}
                right={<button aria-label={`Cancel ${j.label}`} onClick={() => { sched.remove(j.id); toast(`Cancelled ${j.label}`); }} className="grid h-9 w-9 place-items-center rounded-full text-text-muted active:bg-white/10"><X size={18} /></button>} />;
            })}
          </Group>}
      </div>
      <div className="shrink-0 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-2">
        <Button kind="primary" icon={<Plus size={18} />} onClick={() => nav.push(<NewTimer sched={sched} />, "New timer")} className="w-full">New timer</Button>
      </div>
      <AnimatePresence>
        {w && (
          <Sheet title={`${pay(w).action === "open" ? "Opening" : "Closing"} ${pay(w).app ?? w.label} in ${countdown(w.fireAt - sched.now)}`} onClose={sched.dismissWarning}>
            <p className="px-4 pb-3 text-[14px] leading-[1.5] text-text-secondary">The timer is about to fire on the PC.</p>
            <div className="flex flex-col gap-2 px-4 pb-[max(16px,env(safe-area-inset-bottom))]">
              <Button kind="danger" onClick={() => sched.cancelWarned(w.id)} className="w-full">Cancel it</Button>
              <Button onClick={() => sched.fireNow(w.id)} className="w-full">Do it now</Button>
              <Button onClick={sched.dismissWarning} className="w-full">Let it run</Button>
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Mobile() {
  const sched = useScheduler("app-closer");
  return <div className="flex h-full min-h-0 flex-col bg-app text-text-primary"><Stack root={<Home sched={sched} />} /></div>;
}
