<p align="center">
  <img src="./assets/demo.gif" alt="nualt-theme-toggle demo" width="820">
</p>

<h1 align="center">nualt-theme-toggle</h1>

<p align="center">
  <strong>A dev-only theme toggle for Next.js.</strong><br>
  Switch light/dark mode with one key while building.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/nualt-theme-toggle"><img alt="npm" src="https://img.shields.io/npm/v/nualt-theme-toggle?label=npm&color=111111"></a>
  <a href="./LICENSE"><img alt="license" src="https://img.shields.io/npm/l/nualt-theme-toggle?color=111111"></a>
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-ready-111111">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-App_Router-111111">
</p>

## Quick Start

Run the initializer from a Next.js App Router project:

```bash
pnpm dlx nualt-theme-toggle init
```

or:

```bash
npx nualt-theme-toggle init
```

Then start your app:

```bash
pnpm dev
```

Press `t` to switch theme. Press `Shift+H` to hide or show the floating button.

## Why

Dark mode work should not require opening Chrome DevTools or changing your OS theme.

`nualt-theme-toggle` gives you a tiny dev-only control that forces `html.light` or `html.dark`, while keeping the system preference as the default state.

## What It Does

- installs `nualt-theme-toggle` if it is missing
- imports `nualt-theme-toggle/styles.css`
- renders `<ThemeToggle />` in `app/layout` or `src/app/layout`
- adds Tailwind v4 class-based dark mode support
- adds `:root.light` and `:root.dark` overrides when the default Next theme variables are present
- stays hidden from production by default

## Shortcuts

| Shortcut | Action |
| --- | --- |
| `t` | Toggle light/dark mode |
| `Shift+H` | Hide/show the floating button |

## Manual Usage

```tsx
import { ThemeToggle } from "nualt-theme-toggle";
import "nualt-theme-toggle/styles.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <ThemeToggle />
      </body>
    </html>
  );
}
```

For Tailwind v4, your global CSS must include:

```css
@custom-variant dark (&:where(.dark, .dark *));
```

If your app uses the default Next variables from `create-next-app`, keep system mode as the default and add forced overrides:

```css
:root.light {
  --background: #ffffff;
  --foreground: #171717;
}

:root.dark {
  --background: #0a0a0a;
  --foreground: #ededed;
}
```

The `init` command handles this for the default Next template.

## API

```tsx
type ThemeToggleProps = {
  buttonClassName?: string;
  className?: string;
  enabledInProduction?: boolean;
  labels?: {
    light?: string;
    dark?: string;
  };
  shortcut?: string | false;
  showFloatingButton?: boolean;
  visibilityShortcut?: string | false;
};
```

Defaults:

- dev-only
- shortcut: `t`
- visibility shortcut: `Shift+H`
- root classes: `html.light` / `html.dark`
- no localStorage persistence
- system preference stays active until you force a mode

## Compatibility

- Next.js App Router
- React 18+
- Tailwind CSS v4
- class-based dark mode through `html.dark`
- CSS variables through `:root.light` and `:root.dark`

## License

MIT
