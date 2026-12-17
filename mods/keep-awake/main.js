import { View, div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { checking, exec, hc, notify, terminals, theme } from "herdr";

// A hidden herdr-core terminal: it lives as long as the core, not the window; without herdr.space/tab labels it shows in no tab.
const NAME = "keep-awake";
const RUN = ["run", "--bg", "--no-parent", "--rm", "--name", NAME, "--", "/usr/bin/caffeinate", "-imsu"];
// The height of sheet-tabs' row: the button is centered in it, like Files and Changes.
const TAB_HEIGHT = 35;
const POLL_MS = 10000;
const SLEEP_TYPES = new Set(["PreventUserIdleSystemSleep", "PreventSystemSleep", "NoIdleSleepAssertion"]);

const running = () => terminals().some((t) => t.name === NAME && t.state === "live");
const base = (path) => path.split("/").pop();

// Who else keeps the Mac awake: names from `pmset -g assertions`; a caffeinate counts as the process it works for.
function holders(assertions, psText) {
  const procs = new Map();
  for (const line of psText.split("\n")) {
    const m = line.match(/^\s*(\d+)\s+(\d+)\s+(.+)$/);
    if (m) procs.set(m[1], { ppid: m[2], name: base(m[3].trim()) });
  }
  const names = new Map();
  let current = null;
  for (const line of assertions.split("\n")) {
    const head = line.match(/^\s+pid (\d+)\(([^)]+)\): \S+ \S+ (\w+)/);
    if (head) {
      const [, pid, name, type] = head;
      current = SLEEP_TYPES.has(type) && name !== "powerd" ? { pid, name } : null;
      if (current) names.set(pid, owner(pid, name, procs, null));
      continue;
    }
    const behalf = current && line.match(/on behalf of Process ID (\d+)/);
    if (behalf) names.set(current.pid, owner(current.pid, current.name, procs, behalf[1]));
  }
  const counts = new Map();
  for (const n of names.values()) if (n) counts.set(n, (counts.get(n) ?? 0) + 1);
  return [...counts].map(([n, c]) => (c > 1 ? `${n} ×${c}` : n));
}

function owner(pid, name, procs, behalfPid) {
  if (name !== "caffeinate") return name;
  const parent = procs.get(procs.get(pid)?.ppid ?? "")?.name;
  if (parent === "herdr-core") return null;
  return procs.get(behalfPid ?? "")?.name ?? parent ?? "caffeinate";
}

export default class KeepAwake extends View {
  init(_props, cx) {
    this.busy = false;
    this.others = [];
    if (checking()) return;
    cx.timer.every(POLL_MS, (cx) => this.refresh(cx));
    this.refresh(cx);
  }

  refresh(cx) {
    cx.spawn(async (cx) => {
      const [a, p] = await Promise.all([
        exec("/usr/bin/pmset", ["-g", "assertions"]),
        exec("/bin/ps", ["-axo", "pid=,ppid=,comm="]),
      ]);
      if (a.code === 0 && p.code === 0) this.others = holders(a.stdout, p.stdout);
      cx.notify();
    });
  }

  toggle(cx) {
    if (this.busy) return;
    this.busy = true;
    const wasOn = running();
    cx.notify();
    cx.spawn(async (cx) => {
      const r = await hc(wasOn ? ["kill", NAME] : RUN);
      // kill answers not_found when --rm already removed the terminal, so the live terminal decides.
      if (r.code !== 0 && running() === wasOn) {
        notify({ title: "caffeinate", body: (r.stderr || r.stdout).trim(), level: "error" });
      }
      this.busy = false;
      this.refresh(cx);
    });
  }

  render() {
    const t = theme();
    const on = running();
    const others = this.others.length ? `Also keeping it awake: ${this.others.join(", ")}` : "Nothing else is keeping this Mac awake";
    const tip = `${on ? "Keep awake: on (caffeinate -imsu). Click to turn off" : "Keep awake: off. Click to run caffeinate"}\n${others}`;
    return h_flex().size_full().items_end().child(h_flex().h(TAB_HEIGHT).w_full().items_center().justify_center().child(
      div().id("keep-awake").relative().size(28).rounded(7).flex().items_center().justify_center().cursor_pointer()
        .bg(on ? t.accent : "#00000000")
        .text_color(on ? t.background : t.muted)
        .opacity(this.busy ? 0.5 : 1)
        .hover((s) => s.bg(on ? t.accent : t.hover).text_color(on ? t.background : t.foreground))
        .tooltip(tip)
        .on_click((_e, cx) => this.toggle(cx))
        .child(svg("mods/keep-awake/coffee.svg").size(16).flex_none())
        .when(!on && this.others.length > 0, (el) => el.child(div().absolute().top(3).right(3).size(5).rounded_full().bg(t.accent)))));
  }
}
