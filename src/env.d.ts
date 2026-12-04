// Starlight does not publish types for its virtual modules; declare the parts used in src/components.
declare module 'virtual:starlight/user-config' {
	const config: {
		social?: {
			icon: import('astro/types').ComponentProps<typeof import('@astrojs/starlight/components').Icon>['name'];
			label: string;
			href: string;
		}[];
		locales?: Record<string, { label: string; lang?: string }>;
		isMultilingual: boolean;
	};
	export default config;
}
