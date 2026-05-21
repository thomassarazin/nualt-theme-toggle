"use client";

import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type ButtonHTMLAttributes,
} from "react";

export type ThemeToggleTheme = "dark" | "light";

export type ThemeToggleLabels = {
  dark?: string;
  light?: string;
};

export type ThemeToggleProps = {
  buttonClassName?: string;
  buttonProps?: Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    "aria-label" | "aria-pressed" | "children" | "className" | "onClick" | "type"
  >;
  className?: string;
  enabledInProduction?: boolean;
  labels?: ThemeToggleLabels;
  shortcut?: string | false;
  showFloatingButton?: boolean;
  visibilityShortcut?: string | false;
};

const defaultLabels: Required<ThemeToggleLabels> = {
  dark: "Dark mode",
  light: "Light mode",
};

function getSystemTheme(): ThemeToggleTheme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function subscribeToSystemTheme(onStoreChange: () => void) {
  const colorScheme = window.matchMedia("(prefers-color-scheme: dark)");

  colorScheme.addEventListener("change", onStoreChange);

  return () => {
    colorScheme.removeEventListener("change", onStoreChange);
  };
}

function isEditableTarget(target: EventTarget | null) {
  if (target instanceof HTMLInputElement) return true;
  if (target instanceof HTMLTextAreaElement) return true;
  if (target instanceof HTMLSelectElement) return true;
  if (target instanceof HTMLElement && target.isContentEditable) return true;
  return false;
}

function normalizeShortcut(shortcut: string | false) {
  if (!shortcut) return false;
  return shortcut.toLowerCase();
}

export function ThemeToggle({
  buttonClassName = "",
  buttonProps,
  className = "",
  enabledInProduction = false,
  labels,
  shortcut = "t",
  showFloatingButton = true,
  visibilityShortcut = "h",
}: ThemeToggleProps) {
  const enabled = enabledInProduction || process.env.NODE_ENV !== "production";
  const systemTheme = useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemTheme,
    () => "light",
  );
  const [themeOverride, setThemeOverride] = useState<ThemeToggleTheme | null>(
    null,
  );
  const theme = themeOverride ?? systemTheme;
  const isDark = theme === "dark";
  const shortcutKey = normalizeShortcut(shortcut);
  const visibilityShortcutKey = normalizeShortcut(visibilityShortcut);
  const resolvedLabels = { ...defaultLabels, ...labels };
  const [buttonVisible, setButtonVisible] = useState(true);

  useEffect(() => {
    if (!enabled) return;

    document.documentElement.classList.toggle("dark", themeOverride === "dark");
    document.documentElement.classList.toggle("light", themeOverride === "light");
  }, [enabled, themeOverride]);

  const toggleTheme = useCallback(() => {
    setThemeOverride((currentTheme) => {
      const activeTheme = currentTheme ?? systemTheme;
      return activeTheme === "dark" ? "light" : "dark";
    });
  }, [systemTheme]);

  useEffect(() => {
    if (!enabled || !shortcutKey) return;

    function onKeyDown(event: KeyboardEvent) {
      if (!event.key) return;
      if (event.key.toLowerCase() !== shortcutKey) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;

      event.preventDefault();
      toggleTheme();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, shortcutKey, toggleTheme]);

  useEffect(() => {
    if (!enabled || !visibilityShortcutKey) return;

    function onKeyDown(event: KeyboardEvent) {
      if (!event.key) return;
      if (event.key.toLowerCase() !== visibilityShortcutKey) return;
      if (!event.shiftKey) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;

      event.preventDefault();
      setButtonVisible((visible) => !visible);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled, visibilityShortcutKey]);

  if (!enabled || !showFloatingButton || !buttonVisible) return null;

  return (
    <div
      className={["nualt-theme-toggle", className].filter(Boolean).join(" ")}
    >
      <button
        {...buttonProps}
        type="button"
        onClick={toggleTheme}
        className={["nualt-theme-toggle__button", buttonClassName]
          .filter(Boolean)
          .join(" ")}
        aria-label="Toggle light and dark mode with the T key. Press Shift+H to hide or show this button."
        aria-pressed={isDark}
      >
        <span className="nualt-theme-toggle__label">
          {isDark ? resolvedLabels.dark : resolvedLabels.light}
        </span>
        {shortcutKey ? (
          <kbd className="nualt-theme-toggle__shortcut">
            {shortcutKey.toUpperCase()}
          </kbd>
        ) : null}
      </button>
    </div>
  );
}

export const NualtThemeDevTools = ThemeToggle;
