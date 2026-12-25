import fs from 'fs';
import path from 'path';
import { parseToml } from '@/lib/toml';

const CONTENT_DIR = path.join(process.cwd(), 'content');
const BLOG_DIR = path.join(CONTENT_DIR, 'blog');

export function getMarkdownContent(filename: string): string {
    try {
        const filePath = path.join(CONTENT_DIR, filename);
        return fs.readFileSync(filePath, 'utf-8');
    } catch (error) {
        console.error(`Error loading markdown file ${filename}:`, error);
        return '';
    }
}

export function getTomlContent<T>(filename: string): T | null {
    try {
        const filePath = path.join(CONTENT_DIR, filename);
        const fileContent = fs.readFileSync(filePath, 'utf-8');
        return parseToml<T>(fileContent);
    } catch (error) {
        console.error(`Error loading TOML file ${filename}:`, error);
        return null;
    }
}

export function getPageConfig<T = unknown>(pageName: string): T | null {
    return getTomlContent<T>(`${pageName}.toml`);
}

/** Fails the build, naming the file, rather than publishing without the post. */
function postError(slug: string, problem: string): Error {
    return new Error(`content/blog/${slug}.md: ${problem}`);
}

/**
 * TOML frontmatter fenced by `+++`, the format content/blog/*.md is authored in.
 *
 * Post metadata used to live in a sidecar content/blog-<slug>.toml next to the
 * body, which meant two files to create and keep in sync per post, plus a
 * `source` field pointing one at the other. One file, one slug.
 */
function splitFrontmatter(slug: string, raw: string): { data: Record<string, unknown>; body: string } {
    const match = /^\+\+\+\r?\n([\s\S]*?)\r?\n\+\+\+[^\S\r\n]*\r?\n?/.exec(raw);
    if (!match) throw postError(slug, 'no frontmatter found. Start the file with a +++ block.');

    try {
        return { data: parseToml<Record<string, unknown>>(match[1]), body: raw.slice(match[0].length) };
    } catch (error) {
        throw postError(slug, `the frontmatter is not valid TOML. ${error instanceof Error ? error.message : error}`);
    }
}

export interface BlogPostMeta {
    /** Route slug without the "blog-" prefix, e.g. "vmf". */
    slug: string;
    /** Full route path, e.g. "/blog-vmf". */
    href: string;
    title: string;
    summary: string;
    date: string;
    tags: string[];
    toc: 'none' | 'sections' | 'nested';
}

export interface BlogPost extends BlogPostMeta {
    /** Markdown body, frontmatter stripped. */
    body: string;
}

function asString(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

/** True for a real calendar date written as YYYY-MM-DD. */
function isIsoDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

/**
 * Null only when the file does not exist. A post that exists but cannot be
 * published throws: returning null for those dropped the post from the site
 * while the build still passed.
 */
function readPost(slug: string): BlogPost | null {
    let raw: string;
    try {
        raw = fs.readFileSync(path.join(BLOG_DIR, `${slug}.md`), 'utf-8');
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
        throw error;
    }

    const { data, body } = splitFrontmatter(slug, raw);
    const title = asString(data.title);
    const date = asString(data.date);
    if (!title) throw postError(slug, 'missing a title. Add title = "..." to the frontmatter.');
    if (!isIsoDate(date)) throw postError(slug, 'needs a date in quotes, such as date = "2026-01-31".');

    const toc = data.toc;

    return {
        slug,
        href: `/blog-${slug}`,
        title,
        summary: asString(data.description),
        date,
        tags: Array.isArray(data.tags) ? data.tags.filter((tag): tag is string => typeof tag === 'string') : [],
        toc: toc === 'nested' || toc === 'sections' ? toc : 'none',
        body,
    };
}

/**
 * Metadata for every post, newest first. Bodies are deliberately left out: this
 * feeds the /blog index, a client component, so anything returned here is
 * serialised into the page payload.
 */
export function getBlogPosts(): BlogPostMeta[] {
    return fs
        .readdirSync(BLOG_DIR)
        .filter(name => name.endsWith('.md'))
        .map(name => readPost(name.slice(0, -'.md'.length)))
        .filter((post): post is BlogPost => post !== null)
        .map(({ body, ...meta }) => { void body; return meta; })
        .sort((a, b) => b.date.localeCompare(a.date));
}

export function getBlogPost(slug: string): BlogPost | null {
    // Slugs come from the route segment; keep them out of the path join.
    if (!/^[a-z0-9-]+$/i.test(slug)) return null;
    return readPost(slug);
}
