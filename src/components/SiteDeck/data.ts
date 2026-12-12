import { Resource } from "./schemas";

export const compendium: Resource = {
	key: "compendium",
	href: ({ locale }) => `/${locale}/compendium`,
	children: [
		{
			key: "trades",
			href: ({ locale }) => `/${locale}/compendium/trades`
		}
	]
};

export const legacy: Resource = {
	key: "legacy",
	href: ({ locale }) => `/${locale}/legacy`,
	children: [
		{
			key: "worlds",
			href: ({ locale }) => `/${locale}/legacy/worlds`
		}
	]
};

export const worlds: Resource = {
	key: "worlds",
	href: ({ locale }) => `/${locale}/worlds`
};

export const about: Resource = {
	key: "about",
	href: ({ locale }) => `/${locale}/about`
};

export const ALL: Array<Resource> = [compendium, worlds, about, legacy];
