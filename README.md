# Keep awake for Herdr

A coffee cup at the end of the [Herdr](https://herdr.dev) tab bar that keeps your Mac awake, and shows what else is already keeping it awake.

![Keep awake](preview.png)

- **Click** to turn it on or off. On, the cup is filled with your theme's accent color.
- The Mac stays awake; **the display still sleeps** as usual (`caffeinate -imsu`, without `-d`).
- It keeps working after you close the Herdr window: `caffeinate` runs in a hidden herdr-core terminal.
- **A dot** on the cup while it's off means something else is keeping the Mac awake. Hover to see what, for example `claude ×2, Unity`.

macOS only. Built and checked on Herdr 0.1.21 with herdr-core 0.1.23.

## Install

Ask your agent in Herdr:

> Read ~/.config/herdr-app/AGENTS.md, then add this mod: herdr.dev/mods/SelStrom/herdr-keep-awake. Put it at the right end of the tab bar in my layout, as its RECIPE.md says.

By hand:

1. Copy `mods/keep-awake` to `~/.config/herdr-app/mods/`.
2. The button needs a place in a layout, and Herdr's own layouts are read-only, so clone one unless you already use your own: `herdr-app do layout.clone '{"name":"main","as":"my-layout"}'`.
3. In `~/.config/herdr-app/layouts/my-layout.json`, replace the `tabs` block with this row:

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

If your `tabs` block names another mod, keep that name.

To remove it, turn the button off, put the `tabs` block back and delete `mods/keep-awake`.

## What it runs

Only local programs, no network: `/usr/bin/caffeinate` through `hc`, and `/usr/bin/pmset -g assertions` with `/bin/ps` every 10 seconds to find out what else keeps the Mac awake.

## License

[MIT](LICENSE). The cup icon is from [Lucide](https://lucide.dev), under its own [license](THIRD-PARTY-NOTICES).
