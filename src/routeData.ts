import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

// The splash template hides the menu; the home pages keep the hero and show it anyway.
export const onRequest = defineRouteMiddleware(({ locals }) => {
  const route = locals.starlightRoute;
  if (route.id === '' || route.id === 'pl') route.hasSidebar = true;
});
