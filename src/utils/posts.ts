import type { CollectionEntry } from 'astro:content';
import { siteConfig } from '../config/site';

type AnyPost = CollectionEntry<'blog'> | CollectionEntry<'translations'>;

const assets = import.meta.glob<{ default: { src: string } }>('../assets/**/*.{png,jpg,svg}', { eager: true });

export function sortPosts(posts: CollectionEntry<'blog'>[]): CollectionEntry<'blog'>[] {
	return posts
		.filter((post) => !post.data.draft)
		.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || a.id.localeCompare(b.id));
}

export function collectTags(posts: CollectionEntry<'blog'>[]): string[] {
	const tags = new Set<string>();

	for (const post of posts) {
		for (const tag of post.data.tags) {
			tags.add(tag);
		}
	}

	return Array.from(tags).sort((a, b) => a.localeCompare(b));
}

export function countTags(posts: CollectionEntry<'blog'>[]): Array<{ tag: string; count: number }> {
	const counts = new Map<string, number>();

	for (const post of posts) {
		for (const tag of post.data.tags) {
			counts.set(tag, (counts.get(tag) ?? 0) + 1);
		}
	}

	return Array.from(counts, ([tag, count]) => ({ tag, count })).sort(
		(a, b) => b.count - a.count || a.tag.localeCompare(b.tag),
	);
}

export function postUrl(post: CollectionEntry<'blog'>): string {
	return `${siteConfig.site}/blog/${post.id}/`;
}

export function postMarkdownUrl(post: CollectionEntry<'blog'>): string {
	return `${siteConfig.site}/blog/${post.id}.md`;
}

export function translationUrl(entry: CollectionEntry<'translations'>): string {
	return `${siteConfig.site}/${entry.data.lang}/blog/${entry.data.source}/`;
}

export function translationMarkdownUrl(entry: CollectionEntry<'translations'>): string {
	return `${siteConfig.site}/${entry.data.lang}/blog/${entry.data.source}.md`;
}

/**
 * Map each image name imported by a post to its public URL.
 *
 * @param body string - Raw MDX source of the post.
 * @returns Map<string, string> - Import name to absolute image URL.
 */
function importedImages(body: string): Map<string, string> {
	const images = new Map<string, string>();

	for (const [, name, path] of body.matchAll(/^import\s+(\w+)\s+from\s+'(?:\.\.\/)+assets\/([^']+)';?\r?$/gm)) {
		const asset = assets[`../assets/${path}`];
		if (!asset) {
			throw new Error(`No asset found for ${path}`);
		}
		images.set(name, new URL(asset.default.src, siteConfig.site).toString());
	}

	return images;
}

/**
 * Turn the MDX body of a post into plain Markdown.
 *
 * @param post AnyPost - English post or translation.
 * @returns string - Markdown with images written as normal image links.
 */
export function postMarkdown(post: AnyPost): string {
	const source = post.body ?? '';
	const images = importedImages(source);

	return source
		.replace(/^import\s.+$/gm, '')
		.replace(/<Image\s+src=\{(\w+)\}\s+alt="([^"]*)"[^>]*\/>/g, (_, name, alt) => `![${alt}](${images.get(name)})`)
		.replace(/<YouTube[^>]*\/>/g, '')
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

export function postWordCount(post: CollectionEntry<'blog'>): number {
	const text = postMarkdown(post).replace(/```[\s\S]*?```/g, ' ');
	return text.split(/\s+/).filter(Boolean).length;
}

/**
 * Build the Markdown document with a title and metadata header.
 *
 * @param post AnyPost - English post or translation.
 * @param links string[] - Header lines for the page URL and any related URLs.
 * @returns string - Complete Markdown document.
 */
function markdownDocument(post: AnyPost, links: string[]): string {
	const { title, description, pubDate, updatedDate, tags } = post.data;
	const lines = [
		`# ${title}`,
		'',
		`> ${description}`,
		'',
		`- Author: ${siteConfig.author.name} (${siteConfig.author.url})`,
		`- Published: ${pubDate.toISOString().slice(0, 10)}`,
		updatedDate ? `- Updated: ${updatedDate.toISOString().slice(0, 10)}` : null,
		tags.length ? `- Tags: ${tags.join(', ')}` : null,
		...links,
		'',
		postMarkdown(post),
		'',
	];

	return lines.filter((line) => line !== null).join('\n');
}

export function postAsMarkdownDocument(post: CollectionEntry<'blog'>): string {
	return markdownDocument(post, [`- URL: ${postUrl(post)}`]);
}

export function translationAsMarkdownDocument(entry: CollectionEntry<'translations'>): string {
	return markdownDocument(entry, [
		`- Language: ${entry.data.lang}`,
		`- URL: ${translationUrl(entry)}`,
		`- English original: ${siteConfig.site}/blog/${entry.data.source}.md`,
	]);
}
