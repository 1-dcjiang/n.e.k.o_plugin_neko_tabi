// Tiny locale loader and formatter.
export async function loadLocale(G, lang = 'zh-CN') {
  const res = await fetch(`locales/${lang}.json`);
  if (!res.ok) throw new Error(`locale ${lang}: ${res.status}`);
  G.locale = lang;
  G.localeData = await res.json();
  G.t = (key, params = {}) => {
    const raw = G.localeData[key] ?? key;
    return String(raw).replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? `{${name}}`));
  };
}
