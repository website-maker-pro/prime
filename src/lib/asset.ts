const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function assetUrl(path: string): string {
  return `${base}/${path.replace(/^\/+/, '')}`;
}
