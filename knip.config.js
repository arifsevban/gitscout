/** @type {import('knip').KnipConfig} */
const config = {
  entry: ["src/routes/**/*.{ts,tsx}"],
  project: ["src/**/*.{ts,tsx,js,jsx}"],
  ignore: [
    "src/components/ui/**",
    // components.json points shadcn at this file.
    "src/lib/utils.ts",
    // Used by features from `virastack add`.
    "src/test/render.tsx",
    // Ambient type augmentation: nothing imports it, TypeScript picks it up.
    "src/types/css.types.ts"
  ],
  // Features from `virastack add` use these.
  ignoreDependencies: [
    "tailwindcss",
    "tw-animate-css",
    // Imported from tailwind.css; knip does not follow CSS imports.
    "shadcn"
  ],
  rules: {
    dependencies: "error",
    exports: "warn",
    types: "warn",
    files: "warn"
  }
}

module.exports = config
