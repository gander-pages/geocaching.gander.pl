// Static assets with two additions to HTML pages: the analytics tracker in the <head> and
// external links that open in a new tab.

// The tracker has no domain filter, so Previews and other hosts do not get it at all.
const RECORDER_TAG =
  '<script defer src="https://mws03-53341.wykr.es/recorder.js" data-website-id="79cd7e05-b077-4a8b-bd94-411a688de8fa"></script>';

const OWN_HOSTS = new Set(['geocaching.gander.pl']);

export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const { hostname } = new URL(request.url);

    if (!response.headers.get('Content-Type')?.includes('text/html')) return response;

    const rewriter = new HTMLRewriter();

    if (env.MEDAMA_SRC && OWN_HOSTS.has(hostname)) {
      rewriter.on('head', {
        element: (head) => head.append(`<script defer src="${env.MEDAMA_SRC}"></script>`, { html: true }),
      });
    }

    // The session recorder is added on the production hostname only, like the tracker above.
    if (OWN_HOSTS.has(hostname)) {
      rewriter.on('head', {
        element: (head) => head.append(RECORDER_TAG, { html: true }),
      });
    }

    return rewriter.on('a[href^="http://"], a[href^="https://"]', new ExternalLinkHandler()).transform(response);
  },
};

// Opens every external link in a new tab: Markdown content, raw HTML,
// components and Starlight's own UI. It runs on each HTML response, so it
// needs no build step and covers new pages automatically. Absolute links back
// to this site are left alone, an existing target attribute wins, and
// noopener is added to any rel value already present (such as rel="me").
class ExternalLinkHandler {
  element(element) {
    if (element.hasAttribute('target')) return;
    try {
      if (OWN_HOSTS.has(new URL(element.getAttribute('href')).hostname)) return;
    } catch {
      return;
    }
    element.setAttribute('target', '_blank');
    const rel = element.getAttribute('rel')?.trim() ?? '';
    if (!rel.split(/\s+/).includes('noopener')) {
      element.setAttribute('rel', rel ? `${rel} noopener` : 'noopener');
    }
  }
}
