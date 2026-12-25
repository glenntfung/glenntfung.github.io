'use client';

import { useEffect, useRef, useState } from 'react';
import Section from '@/components/ui/Section';

export interface TocItem {
    id: string;
    text: string;
    children: { id: string; text: string }[];
}

/** A heading counts as reached once it is this close to the top of the window. */
const REACHED = 96;

/**
 * Contents: a sidebar that follows the reader on wide screens, a plain list
 * above the post on narrow ones. prose.css (.with-toc) does the placing.
 *
 * Headings carry their own numbering where the author used it, so the rows
 * deliberately have no second set of numbers.
 */
export default function Toc({ items, nested }: { items: TocItem[]; nested: boolean }) {
    const [activeId, setActiveId] = useState<string | null>(null);
    const navRef = useRef<HTMLElement>(null);

    useEffect(() => {
        const headings = items
            .flatMap(item => [item.id, ...(nested ? item.children.map(child => child.id) : [])])
            .map(id => document.getElementById(id))
            .filter(heading => heading !== null);

        const update = () => {
            const page = document.documentElement;
            let current = headings.findLast(h => h.getBoundingClientRect().top <= REACHED);

            // The last sections can be too short to ever reach the top. At the
            // end of the page, trust the link just followed, else the last one.
            if (current && window.scrollY + window.innerHeight >= page.scrollHeight - 2) {
                const target = headings.find(h => h.matches(':target'));
                const onScreen = target && target.getBoundingClientRect().top >= 0;
                current = onScreen ? target : headings.at(-1);
            }
            setActiveId(current?.id ?? null);
        };

        update();
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        return () => {
            window.removeEventListener('scroll', update);
            window.removeEventListener('resize', update);
        };
    }, [items, nested]);

    // A long list scrolls by itself, so keep the current entry in sight. Moving
    // the list directly, because scrollIntoView would also move the page.
    useEffect(() => {
        const nav = navRef.current;
        const link = nav?.querySelector('[aria-current]');
        if (!nav || !link) return;
        const box = nav.getBoundingClientRect();
        const row = link.getBoundingClientRect();
        const margin = 48;
        if (row.top < box.top + margin) nav.scrollTop -= box.top + margin - row.top;
        else if (row.bottom > box.bottom - margin) nav.scrollTop += row.bottom - box.bottom + margin;
    }, [activeId]);

    const link = (id: string, text: string, className: string) => (
        <a
            href={`#${id}`}
            aria-current={activeId === id ? 'location' : undefined}
            className={`toc-link transition-colors hover:text-link ${className}`}
        >
            {text}
        </a>
    );

    return (
        <nav ref={navRef} aria-label="Contents" className="toc">
            <Section title="Contents">
                <ul className="toc-list">
                    {items.map(item => (
                        <li key={item.id} className="flex flex-col py-[0.3125rem]">
                            {link(item.id, item.text, 'text-[0.9375rem] text-body')}
                            {nested && item.children.length > 0 && (
                                <div className="toc-sub">
                                    <ul>
                                        {item.children.map(child => (
                                            <li key={child.id} className="flex flex-col pt-1">
                                                {link(child.id, child.text, 'pl-4 text-[0.8125rem] text-muted')}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            </Section>
        </nav>
    );
}
