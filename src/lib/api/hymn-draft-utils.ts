export type HymnDraftReference = { label: string; url: string };

export function canGenerateHymnDraft(roles: readonly string[]): boolean {
  return roles.some((role) => role === "admin" || role === "servant");
}

export function createHymnYouTubeSearchUrl(name: string): string {
  const search = new URLSearchParams({ search_query: `${name.trim()} شرح لحن قبطي أرثوذكسي` });
  return `https://www.youtube.com/results?${search.toString()}`;
}

export function createHymnDraftReferences(name: string): HymnDraftReference[] {
  const makeSearchUrl = (domain: string) => {
    const search = new URLSearchParams({ q: `site:${domain} ${name.trim()} لحن قبطي` });
    return `https://www.google.com/search?${search.toString()}`;
  };

  return [
    { label: "موقع الأنبا تكلا", url: makeSearchUrl("st-takla.org") },
    { label: "إيبارشية جنوب الولايات المتحدة", url: makeSearchUrl("suscopts.org") },
  ];
}