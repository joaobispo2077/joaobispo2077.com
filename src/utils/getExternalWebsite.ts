export const getExternalWebsite = (
  website: string | null | undefined,
  name: string,
): string => {
  if (website?.trim()) {
    try {
      const url = new URL(website.trim());
      if (url.protocol === 'https:' || url.protocol === 'http:') {
        return url.href;
      }
    } catch {
      // Use the search link when the supplied website is malformed.
    }
  }

  return `https://www.google.com.br/search?q=${encodeURIComponent(
    name.toLowerCase(),
  )}`;
};
