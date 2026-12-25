/** A browser POST from another site carries its Origin; only our own pages may call our endpoints. */
export const sameOrigin = (request: Request) => {
  const origin = request.headers.get('origin');

  if (!origin) {
    return true;
  }

  try {
    return new URL(origin).host === new URL(request.url).host
      || new URL(origin).host === request.headers.get('x-forwarded-host');
  } catch {
    return false;
  }
};

/** The visitor's address as the host reports it, to count requests per visitor. */
export const clientIp = (request: Request) =>
  request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
