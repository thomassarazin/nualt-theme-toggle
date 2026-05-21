# nualt-theme-toggle

A dev-only theme toggle for Next.js projects.

It lets you force light or dark mode while building a page, without opening Chrome DevTools or changing the OS theme.

## Quick Start

From a Next.js App Router project:

```bash
pnpm dlx nualt-theme-toggle init
```

or:

```bash
npx nualt-theme-toggle init
```

The initializer:

- installs `nualt-theme-toggle` if it is missing
- imports `nualt-theme-toggle/styles.css`
- renders `<ThemeToggle />` in `app/layout` or `src/app/layout`
- adds the Tailwind v4 class-based dark variant
- adds `:root.light` / `:root.dark` overrides when the default Next theme variables are present

Then run your dev server, press `t` to switch theme, and press `Shift+H` to hide or show the floating button.

## Local Tarball Test

Before publishing to npm:

```bash
cd /Users/thomassarazin/Lab/nualt-theme-toggle
pnpm install
pnpm build
pnpm pack
```

In a fresh Next.js project:

```bash
pnpm add /Users/thomassarazin/Lab/nualt-theme-toggle/nualt-theme-toggle-0.1.0.tgz
pnpm exec nualt-theme-toggle init --no-install
pnpm dev
```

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

The `init` command does this for the default template.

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

## License

MIT
