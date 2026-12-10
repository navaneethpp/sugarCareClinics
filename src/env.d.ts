// CARD-DEPTH: compile-time constants set in astro.config.mjs (vite.define) — the card mark while the `cardDepth` switch is ON, {} while OFF.
declare const __CARD_DEPTH__: Record<string, string>;
declare const __CARD_DEPTH_HEADED__: Record<string, string>;
declare const __CARD_DEPTH_SHADOW_ONLY__: Record<string, string>;
// UI-POLISH: the `uiPolish` switch (true / false) and, while ON, slug → /images/clinics/<slug>.webp for clinics with a real photo
declare const __UI_POLISH__: boolean;
declare const __UI_POLISH_PHOTOS__: Record<string, string | null>;
