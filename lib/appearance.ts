export type Appearance = "system" | "light" | "dark";
export type ThemeName = "light" | "dark";

export const APPEARANCE_KEY = "gb-appearance";
export const THEME_LIGHT = "#eef1eb";
export const THEME_DARK = "#161311";

export const APPEARANCE_BOOT_SCRIPT = `(function(){try{var k=${JSON.stringify(APPEARANCE_KEY)};var p=localStorage.getItem(k);if(p!=="light"&&p!=="dark")p="system";var d=p==="dark"||(p==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var t=d?"dark":"light";var r=document.documentElement;r.setAttribute("data-appearance",p);r.setAttribute("data-theme",t);r.style.colorScheme=t;var bg=d?${JSON.stringify(THEME_DARK)}:${JSON.stringify(THEME_LIGHT)};var metas=document.querySelectorAll('meta[name="theme-color"]');if(p==="system"){if(!metas.length){var m=document.createElement("meta");m.name="theme-color";m.content=bg;document.head.appendChild(m);} }else{for(var i=0;i<metas.length;i++){metas[i].removeAttribute("media");metas[i].setAttribute("content",bg);}if(!metas.length){var n=document.createElement("meta");n.name="theme-color";n.content=bg;document.head.appendChild(n);}}var bar=document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');if(!bar){bar=document.createElement("meta");bar.setAttribute("name","apple-mobile-web-app-status-bar-style");document.head.appendChild(bar);}bar.setAttribute("content",d?"black-translucent":"default");}catch(e){}})();`;

const listeners = new Set<() => void>();
let media: MediaQueryList | null = null;
let watching = false;

function isAppearance(value: string | null): value is Appearance {
  return value === "system" || value === "light" || value === "dark";
}

export function readAppearance(): Appearance {
  if (typeof window === "undefined") return "system";
  const stored = window.localStorage.getItem(APPEARANCE_KEY);
  return isAppearance(stored) ? stored : "system";
}

export function systemPrefersDark() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function resolveTheme(appearance: Appearance = readAppearance()): ThemeName {
  if (appearance === "light" || appearance === "dark") return appearance;
  return systemPrefersDark() ? "dark" : "light";
}

function emit() {
  listeners.forEach((listener) => listener());
}

function syncChrome(appearance: Appearance, theme: ThemeName) {
  const bg = theme === "dark" ? THEME_DARK : THEME_LIGHT;
  const metas = Array.from(document.querySelectorAll('meta[name="theme-color"]'));
  if (appearance === "system") {
    const light = metas.find((meta) => meta.getAttribute("media")?.includes("light"));
    const dark = metas.find((meta) => meta.getAttribute("media")?.includes("dark"));
    if (light) light.setAttribute("content", THEME_LIGHT);
    if (dark) dark.setAttribute("content", THEME_DARK);
    if (!light || !dark) {
      metas.forEach((meta) => meta.remove());
      const lightMeta = document.createElement("meta");
      lightMeta.name = "theme-color";
      lightMeta.media = "(prefers-color-scheme: light)";
      lightMeta.content = THEME_LIGHT;
      const darkMeta = document.createElement("meta");
      darkMeta.name = "theme-color";
      darkMeta.media = "(prefers-color-scheme: dark)";
      darkMeta.content = THEME_DARK;
      document.head.append(lightMeta, darkMeta);
    } else {
      metas.forEach((meta) => {
        if (meta !== light && meta !== dark) meta.remove();
      });
    }
  } else {
    metas.forEach((meta, index) => {
      if (index === 0) {
        meta.removeAttribute("media");
        meta.setAttribute("content", bg);
      } else {
        meta.remove();
      }
    });
    if (metas.length === 0) {
      const meta = document.createElement("meta");
      meta.name = "theme-color";
      meta.content = bg;
      document.head.appendChild(meta);
    }
  }

  let bar = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (!bar) {
    bar = document.createElement("meta");
    bar.setAttribute("name", "apple-mobile-web-app-status-bar-style");
    document.head.appendChild(bar);
  }
  bar.setAttribute("content", theme === "dark" ? "black-translucent" : "default");
}

export function applyAppearance(appearance: Appearance = readAppearance()) {
  if (typeof document === "undefined") return;
  const theme = resolveTheme(appearance);
  const root = document.documentElement;
  root.setAttribute("data-appearance", appearance);
  root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
  syncChrome(appearance, theme);
  emit();
}

export function setAppearance(appearance: Appearance) {
  window.localStorage.setItem(APPEARANCE_KEY, appearance);
  applyAppearance(appearance);
}

export function subscribeAppearance(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  startAppearanceSync();
  return () => {
    listeners.delete(onStoreChange);
  };
}

export function getAppearanceSnapshot() {
  return readAppearance();
}

export function getServerAppearanceSnapshot(): Appearance {
  return "system";
}

export function startAppearanceSync() {
  if (typeof window === "undefined" || watching) return;
  watching = true;
  applyAppearance();
  media = window.matchMedia("(prefers-color-scheme: dark)");
  const onMedia = () => {
    if (readAppearance() === "system") applyAppearance("system");
  };
  media.addEventListener("change", onMedia);
  window.addEventListener("storage", (event) => {
    if (event.key === APPEARANCE_KEY || event.key === null) applyAppearance();
  });
}
