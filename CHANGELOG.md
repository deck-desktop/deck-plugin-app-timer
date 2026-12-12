# Changelog

## 1.4.0 (2026-12-12)

- Its MCP tools lost the `deck_` prefix: `add_app_timer`, `cancel_app_timer` (was
  `deck_add_app_timer`, `deck_cancel_app_timer`). An "always allow" rule saved for an old name needs
  adding again. Needs Deck 1.24.0.

## 1.3.0 (2026-11-01)

- Runs on Linux, where a timer closes a program by its process name. Needs Deck 1.15.0.

## 1.2.0 (2026-10-30)

- A licence, this changelog, a README rewritten with a screenshot, and the permissions it uses
  declared. Built from its own lockfile.
- Fired timers are kept in this plugin's own data rather than a history shared with Power Timer, so
  the plugin no longer asks to change Deck itself. Deck moves the existing ones across once.
- The warning before a timer fires is set in Deck's Settings > General > Timers, beside the
  sound, rather than on this plugin's settings page. It needs a Deck that has it there.
- A timer set for a time of day can repeat on chosen days of the week, from the tab as well as
  from an agent.

## 1.1.0 (2026-10-18)

- The first version in Deck's plugin registry.
