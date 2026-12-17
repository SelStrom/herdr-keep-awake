# Keep awake

A coffee cup at the right end of the tab bar, after Files and Changes. Click it and the Mac stays awake until you click again, even with the Herdr window closed; the display still sleeps as usual. While it's off, a small dot says something else is keeping the Mac awake, and hovering tells what.

![Keep awake](preview.png)

## What you see

- A 40px wide block at the right end of the 46px tab row. The button is a 28px square with 7px corners, centered in the row's lower 35px so it lines up with Files and Changes.
- The icon is a 16px outlined coffee cup, `coffee.svg`.
- **Off:** no background, the cup in the theme's `muted` color. Hover: `hover` background, `foreground` cup.
- **On:** `accent` background, the cup in the theme's `background` color. Hover doesn't change it.
- **Dot:** a 5px `accent` circle, 3px from the button's top right corner. Only while the button is off and something else keeps the Mac awake.
- **Tooltip,** two lines: `Keep awake: on (caffeinate -imsu). Click to turn off` or `Keep awake: off. Click to run caffeinate`, then `Also keeping it awake: claude ×2, Unity` or `Nothing else is keeping this Mac awake`.

## How it behaves

- Agent statuses don't change it: it is a plain switch, not tied to agents working.
- Click starts or stops `caffeinate`. The button is at half opacity and ignores clicks until that finishes.
- If starting or stopping fails, an error notification titled `caffeinate` shows what `hc` said.
- On or off is read from the live terminals, so every window shows the same, and a `keep-awake` terminal started by hand counts too.
- What else keeps the Mac awake is read every 10 seconds and after each click.
- Nothing moves. It has no keyboard shortcut.

## Built from

- `mods/keep-awake/`: `main.js`, `mod.json` (`"place": "none"`, so a layout has to place it) and `coffee.svg`. No `props`.
- In the layout, the `tabs` block becomes a row of the same 46px height:

```json
{
  "id": "tabs-row",
  "type": "row",
  "size": { "px": 46 },
  "children": [
    { "id": "tabs", "type": "block", "size": { "weight": 1 }, "window_drag": true, "content": { "mod": "sheet-tabs" } },
    { "id": "keep-awake", "type": "block", "size": { "px": 40 }, "window_drag": true, "content": { "mod": "keep-awake" } }
  ]
}
```

- From `herdr`: `terminals`, `hc`, `exec`, `notify`, `theme`, `checking`.
- On: `hc run --bg --no-parent --rm --name keep-awake -- /usr/bin/caffeinate -imsu`. Off: `hc kill keep-awake`. The terminal has no `herdr.space` or `herdr.tab` label, so it shows in no tab.
- What else: `/usr/bin/pmset -g assertions`, the types `PreventUserIdleSystemSleep`, `PreventSystemSleep` and `NoIdleSleepAssertion`. `/bin/ps -axo pid=,ppid=,comm=` turns a `caffeinate` into the process it works for: its `on behalf of Process ID`, or else its parent. `powerd` and caffeinates started by herdr-core are left out.

## Watch out

- macOS only: `caffeinate` and `pmset` don't exist elsewhere.
- Herdr's own layouts are restored at every start, so the block goes into a clone or the person's own layout. If their `tabs` block names another mod, keep it.
- `hc kill` can answer `not_found` because `--rm` already removed the terminal. Trust the live terminal, not the exit code.
- `caffeinate` lives as long as herdr-core, not the window. Closing Herdr doesn't turn it off.
- Any caffeinate whose parent is herdr-core is taken for this mod's own, so one you run as a terminal's own program isn't listed.
- The button assumes the 46px tab row of `sheet-tabs`. In a bar of another height, change `TAB_HEIGHT`.
- During `herdr-app check`, start no timer and run no program (`checking()`).

## Done when

- `herdr-app check` passes for `mods/keep-awake`, and `herdr-app status` shows no errors with the layout on.
- A click fills the cup, `pgrep -fl "caffeinate -imsu"` finds one process, and `pmset -g assertions` lists `PreventSystemSleep` for it.
- A second click empties the cup and the process is gone.
- No tab or pane appears when it's turned on.
- With the button off, running `caffeinate -i` in any shell shows the dot within 10 seconds.
