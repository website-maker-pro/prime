import { useEffect, useState } from 'react';
import { DEFAULT_SITE_CONTENT, fetchLiveSiteContent, type SiteContent } from '../lib/site-content';

export function useSiteContent(): { content: SiteContent; loaded: boolean } {
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetchLiveSiteContent()
      .then((next) => {
        if (!active) return;
        setContent(next);
        setLoaded(true);
      })
      .catch(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return { content, loaded };
}
