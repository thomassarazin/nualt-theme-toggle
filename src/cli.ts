#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const PACKAGE_NAME = "nualt-theme-toggle";

type PackageJson = {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
};

type InitOptions = {
  cwd: string;
  dryRun: boolean;
  install: boolean;
  packageSpecifier: string;
};

const command = process.argv[2] ?? "help";

function printHelp() {
  console.log(`nualt-theme-toggle

Usage:
  nualt-theme-toggle init [options]
  nualt-theme-toggle help

Options:
  --cwd <path>          Project directory. Defaults to the current directory.
  --no-install         Skip dependency installation.
  --package <spec>     Package specifier to install. Defaults to nualt-theme-toggle.
  --dry-run            Print what would change without writing files.
`);
}

function parseInitOptions(args: string[]): InitOptions {
  const options: InitOptions = {
    cwd: process.cwd(),
    dryRun: false,
    install: true,
    packageSpecifier: PACKAGE_NAME,
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === "--cwd") {
      const value = args[index + 1];
      if (!value) throw new Error("Missing value for --cwd.");
      options.cwd = resolve(value);
      index += 1;
      continue;
    }

    if (arg === "--package") {
      const value = args[index + 1];
      if (!value) throw new Error("Missing value for --package.");
      options.packageSpecifier = value;
      index += 1;
      continue;
    }

    if (arg === "--no-install") {
      options.install = false;
      continue;
    }

    if (arg === "--dry-run") {
      options.dryRun = true;
      continue;
    }

    throw new Error(`Unknown option: ${arg}`);
  }

  return options;
}

function readPackageJson(cwd: string) {
  const filePath = join(cwd, "package.json");

  if (!existsSync(filePath)) {
    throw new Error(`No package.json found in ${cwd}.`);
  }

  return JSON.parse(readFileSync(filePath, "utf8")) as PackageJson;
}

function hasDependency(packageJson: PackageJson) {
  return Boolean(
    packageJson.dependencies?.[PACKAGE_NAME] ||
      packageJson.devDependencies?.[PACKAGE_NAME] ||
      packageJson.peerDependencies?.[PACKAGE_NAME],
  );
}

function detectPackageManager(cwd: string) {
  if (existsSync(join(cwd, "pnpm-lock.yaml"))) return "pnpm";
  if (existsSync(join(cwd, "bun.lockb")) || existsSync(join(cwd, "bun.lock"))) {
    return "bun";
  }
  if (existsSync(join(cwd, "yarn.lock"))) return "yarn";
  return "npm";
}

function installPackage(cwd: string, packageSpecifier: string) {
  const packageManager = detectPackageManager(cwd);
  const argsByManager: Record<string, string[]> = {
    bun: ["add", packageSpecifier],
    npm: ["install", packageSpecifier],
    pnpm: ["add", packageSpecifier],
    yarn: ["add", packageSpecifier],
  };

  console.log(`Installing ${packageSpecifier} with ${packageManager}...`);

  const result = spawnSync(packageManager, argsByManager[packageManager], {
    cwd,
    shell: process.platform === "win32",
    stdio: "inherit",
  });

  if (result.status !== 0) {
    throw new Error(`Failed to install ${packageSpecifier}.`);
  }
}

function findLayoutFile(cwd: string) {
  const candidates = [
    "app/layout.tsx",
    "app/layout.jsx",
    "app/layout.ts",
    "app/layout.js",
    "src/app/layout.tsx",
    "src/app/layout.jsx",
    "src/app/layout.ts",
    "src/app/layout.js",
  ];

  return candidates.map((candidate) => join(cwd, candidate)).find(existsSync);
}

function findGlobalCssFile(cwd: string, layoutFile: string | undefined) {
  if (layoutFile) {
    const layoutSource = readFileSync(layoutFile, "utf8");
    const cssImport = layoutSource.match(
      /import\s+["'](\.\/?[^"']*\.css)["'];?/,
    );

    if (cssImport?.[1]) {
      const resolved = resolve(dirname(layoutFile), cssImport[1]);
      if (existsSync(resolved)) return resolved;
    }
  }

  const candidates = [
    "app/globals.css",
    "src/app/globals.css",
    "styles/globals.css",
  ];

  return candidates.map((candidate) => join(cwd, candidate)).find(existsSync);
}

function addImport(source: string, importLine: string) {
  if (source.includes(importLine)) return source;

  const directive = source.match(/^["']use [^"']+["'];?\n+/);
  const insertionPoint = directive ? directive[0].length : 0;

  return `${source.slice(0, insertionPoint)}${importLine}\n${source.slice(
    insertionPoint,
  )}`;
}

function patchLayoutSource(source: string) {
  let nextSource = source;

  nextSource = addImport(
    nextSource,
    `import { ThemeToggle } from "${PACKAGE_NAME}";`,
  );
  nextSource = addImport(nextSource, `import "${PACKAGE_NAME}/styles.css";`);

  if (nextSource.includes("<ThemeToggle")) return nextSource;

  const oneLineBody = /<body([^>]*)>\s*\{children\}\s*<\/body>/;
  if (oneLineBody.test(nextSource)) {
    return nextSource.replace(
      oneLineBody,
      `<body$1>\n        {children}\n        <ThemeToggle />\n      </body>`,
    );
  }

  const closingBodyIndex = nextSource.lastIndexOf("</body>");
  if (closingBodyIndex === -1) {
    throw new Error("Could not find a <body> tag in the Next.js root layout.");
  }

  return `${nextSource.slice(0, closingBodyIndex)}        <ThemeToggle />\n      ${nextSource.slice(closingBodyIndex)}`;
}

function addTailwindClassDarkVariant(source: string) {
  if (source.includes("@custom-variant dark")) return source;

  if (source.includes('@import "tailwindcss";')) {
    return source.replace(
      '@import "tailwindcss";',
      '@import "tailwindcss";\n@custom-variant dark (&:where(.dark, .dark *));',
    );
  }

  if (source.includes("@import 'tailwindcss';")) {
    return source.replace(
      "@import 'tailwindcss';",
      "@import 'tailwindcss';\n@custom-variant dark (&:where(.dark, .dark *));",
    );
  }

  return source;
}

function extractRootVariables(source: string) {
  const lightMatch = source.match(/:root\s*\{([\s\S]*?)\n\}/m);
  const darkMatch = source.match(
    /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{([\s\S]*?)\n\s*\}\s*\n\s*\}/m,
  );

  if (!lightMatch?.[1] || !darkMatch?.[1]) return null;
  return { dark: darkMatch[1], light: lightMatch[1] };
}

function addForcedRootVariables(source: string) {
  if (source.includes(":root.light") && source.includes(":root.dark")) {
    return source;
  }

  const variables = extractRootVariables(source);
  if (!variables) return source;

  return `${source.trimEnd()}\n\n:root.light {${variables.light}\n}\n\n:root.dark {${variables.dark}\n}\n`;
}

function addColorSchemeFallback(source: string) {
  if (source.includes("html.light") || source.includes("color-scheme: light")) {
    return source;
  }

  return `${source.trimEnd()}\n\nhtml.light {\n  color-scheme: light;\n}\n\nhtml.dark {\n  color-scheme: dark;\n}\n`;
}

function patchCssSource(source: string) {
  const withTailwindVariant = addTailwindClassDarkVariant(source);
  const withForcedRootVariables = addForcedRootVariables(withTailwindVariant);
  return addColorSchemeFallback(withForcedRootVariables);
}

function writeIfChanged(filePath: string, nextSource: string, dryRun: boolean) {
  const currentSource = readFileSync(filePath, "utf8");

  if (currentSource === nextSource) {
    console.log(`Already configured: ${filePath}`);
    return;
  }

  if (!dryRun) writeFileSync(filePath, nextSource);
  console.log(`${dryRun ? "Would update" : "Updated"}: ${filePath}`);
}

function init() {
  const options = parseInitOptions(process.argv.slice(3));
  const packageJson = readPackageJson(options.cwd);

  if (!packageJson.dependencies?.next && !packageJson.devDependencies?.next) {
    throw new Error("This initializer is for Next.js projects.");
  }

  if (options.install && !hasDependency(packageJson)) {
    if (options.dryRun) {
      console.log(`Would install ${options.packageSpecifier}.`);
    } else {
      installPackage(options.cwd, options.packageSpecifier);
    }
  }

  const layoutFile = findLayoutFile(options.cwd);
  if (!layoutFile) {
    throw new Error("Could not find app/layout.tsx or src/app/layout.tsx.");
  }

  const cssFile = findGlobalCssFile(options.cwd, layoutFile);

  writeIfChanged(
    layoutFile,
    patchLayoutSource(readFileSync(layoutFile, "utf8")),
    options.dryRun,
  );

  if (cssFile) {
    writeIfChanged(
      cssFile,
      patchCssSource(readFileSync(cssFile, "utf8")),
      options.dryRun,
    );
  } else {
    console.warn("No global CSS file found. Add the Tailwind dark variant manually.");
  }

  console.log("nualt-theme-toggle is ready. Run dev and press t.");
}

try {
  if (command === "init") {
    init();
  } else {
    printHelp();
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`nualt-theme-toggle: ${message}`);
  process.exit(1);
}
