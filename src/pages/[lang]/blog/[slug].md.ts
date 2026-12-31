import type { CollectionEntry } from 'astro:content';
import type { APIRoute } from 'astro';
import { translationAsMarkdownDocument } from '../../../utils/posts';
import { getTranslations } from '../../../utils/translations';

export async function getStaticPaths() {
	const translations = await getTranslations();
	return translations.map((entry) => ({
		params: { lang: entry.data.lang, slug: entry.data.source },
		props: { entry },
	}));
}

export const GET: APIRoute = ({ props }) => {
	const { entry } = props as { entry: CollectionEntry<'translations'> };
	return new Response(translationAsMarkdownDocument(entry), {
		headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
	});
};
