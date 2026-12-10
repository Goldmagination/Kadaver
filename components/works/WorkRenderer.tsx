'use client'

import React from 'react'
import { motion } from 'framer-motion'
import { RenderingConfig, defaultConfig } from '@/lib/types/rendering'
import { cn } from '@/lib/utils'

/**
 * Splits a poem into stanzas so print can keep each one on a single page.
 *
 * Stanzas become block spans inside the same <pre>, which renders exactly
 * like the unsplit text as long as the gap between two blocks carries one
 * newline fewer: the newline that ends a stanza's last line is implied by the
 * block boundary. A gap before the first stanza has no such boundary and
 * keeps all its newlines.
 */
function splitStanzas(content: string): Array<{ text: string; stanza: boolean }> {
    const parts: Array<{ text: string; stanza: boolean }> = []

    content.split(/(\n(?:[^\S\n]*\n)+)/).forEach((text, index) => {
        if (!text) return
        if (index % 2 === 0) {
            parts.push({ text, stanza: true })
        } else {
            parts.push({ text: parts.length > 0 ? text.slice(1) : text, stanza: false })
        }
    })

    return parts
}

interface WorkRendererProps {
    content: string | null
    config?: RenderingConfig | null
    type?: 'POEM' | 'TALE' | 'NOVEL'
    className?: string
}

export default function WorkRenderer({
    content,
    config,
    type = 'POEM',
    className
}: WorkRendererProps) {
    if (!content) return null

    // Merge default config with provided config
    // Note: We need to handle the case where config comes from Prisma Json, which might be any
    const settings: RenderingConfig = {
        ...defaultConfig,
        ...(config as RenderingConfig || {})
    }

    // Resolving CSS classes based on settings
    const fontClass = {
        'playfair': 'font-serif',
        'inter': 'font-sans',
        'jetbrains': 'font-mono',
        'fraktur': 'font-fraktur', // Assuming we might add this custom font later
    }[settings.fontFamily || 'playfair']

    const alignClass = {
        'left': 'text-left',
        'center': 'text-center',
        'justify': 'text-justify',
        'right': 'text-right',
    }[settings.textAlign || 'left']

    // Screen sizes are tuned for reading at arm's length; on paper the same
    // text would come out at 15–18pt, so print gets its own scale.
    const sizeClass = {
        'sm': 'text-base print:text-[11pt]',
        'base': 'text-lg print:text-[12pt]',
        'lg': 'text-xl md:text-2xl print:text-[13pt]',
        'xl': 'text-2xl md:text-3xl print:text-[15pt]',
    }[settings.fontSize || 'lg']

    const leadingClass = {
        'tight': 'leading-tight',
        'normal': 'leading-normal',
        'relaxed': 'leading-relaxed',
        'loose': 'leading-loose',
    }[settings.lineHeight || 'relaxed']

    const trackingClass = {
        'tight': 'tracking-tight',
        'normal': 'tracking-normal',
        'relaxed': 'tracking-wide',
        'loose': 'tracking-widest',
    }[settings.letterSpacing || 'normal']

    const paragraphSpacingClass = {
        'tight': 'mb-2',
        'normal': 'mb-4',
        'relaxed': 'mb-6',
        'loose': 'mb-8',
    }[settings.paragraphSpacing || 'normal']

    // Content parsing:
    // For Poems: Preserve line breaks.
    // For Prose (Tale/Novel): Treat double newlines as paragraphs.
    const isPoem = type === 'POEM'

    const renderContent = () => {
        if (isPoem) {
            return (
                <pre className={cn(
                    "whitespace-pre-wrap overflow-x-auto print:overflow-visible",
                    fontClass,
                    alignClass,
                    sizeClass,
                    leadingClass,
                    trackingClass
                )}>
                    {splitStanzas(content).map((part, index) =>
                        part.stanza
                            ? <span key={index} className="stanza block">{part.text}</span>
                            : part.text
                    )}
                </pre>
            )
        }

        // Prose processing
        const paragraphs = content.split(/\n\s*\n/).filter(Boolean)

        return (
            <div className={cn(
                fontClass,
                alignClass,
                sizeClass,
                leadingClass,
                trackingClass
            )}>
                {paragraphs.map((paragraph, index) => (
                    <p key={index} className={cn(paragraphSpacingClass, "whitespace-pre-line", {
                        'first-letter:text-5xl first-letter:font-bold first-letter:mr-3 first-letter:float-left': settings.dropCap && index === 0
                    })}>
                        {paragraph.trim()}
                    </p>
                ))}
            </div>
        )
    }

    return (
        <div className={cn("w-full max-w-none text-ink-black", className)}>
            {renderContent()}
        </div>
    )
}
