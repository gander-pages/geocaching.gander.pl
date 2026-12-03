// Static assets with one addition: the analytics tracker in the <head> of HTML pages.

// The tracker has no domain filter, so Previews and other hosts do not get it at all.
const OWN_HOSTS = new Set(['geocaching.gander.pl']);

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const { hostname } = new URL(request.url);

    if (!env.MEDAMA_SRC || !OWN_HOSTS.has(hostname)) return response;
    if (!response.headers.get('Content-Type')?.includes('text/html')) return response;

    return new HTMLRewriter()
      .on('head', {
        element: (head) => head.append(`<script defer src="${env.MEDAMA_SRC}"></script>`, { html: true }),
      })
      .transform(response);
  },
};
