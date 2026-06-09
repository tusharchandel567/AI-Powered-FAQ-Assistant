import React from 'react';

/**
 * Tiny, safe-ish markdown renderer.
 * Supports: headings (# ##), bold (**), italic (*), inline code (`),
 * code blocks (```), unordered lists (-/*), ordered lists (1.), links,
 * blockquotes (>), and line breaks.
 *
 * Not a full parser, but friendly for chat output.
 */

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderInline(text: string): string {
  let t = escapeHtml(text);
  // inline code `code`
  t = t.replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 rounded bg-black/10 dark:bg-white/15 text-[0.9em]">$1</code>');
  // bold **text**
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // italic *text*
  t = t.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  // links [text](url)
  t = t.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,
    '<a class="underline hover:opacity-80" href="$2" target="_blank" rel="noreferrer noopener">$1</a>',
  );
  return t;
}

interface Block {
  type: 'p' | 'h1' | 'h2' | 'h3' | 'ul' | 'ol' | 'code' | 'quote' | 'hr';
  content: string;
  lang?: string;
  items?: string[];
}

function parseBlocks(md: string): Block[] {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // code block
    if (/^```/.test(line)) {
      const lang = line.replace(/^```/, '').trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing ```
      blocks.push({ type: 'code', content: codeLines.join('\n'), lang });
      continue;
    }

    // horizontal rule
    if (/^\s*---+\s*$/.test(line)) {
      blocks.push({ type: 'hr', content: '' });
      i++;
      continue;
    }

    // headings
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    if (h) {
      const level = h[1].length as 1 | 2 | 3;
      blocks.push({ type: (`h${level}` as 'h1' | 'h2' | 'h3'), content: h[2] });
      i++;
      continue;
    }

    // blockquote (one or more lines starting with >)
    if (/^\s*>\s?/.test(line)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'quote', content: quoteLines.join('\n') });
      continue;
    }

    // unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', content: '', items });
      continue;
    }

    // ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ol', content: '', items });
      continue;
    }

    // empty line
    if (line.trim() === '') {
      i++;
      continue;
    }

    // paragraph: collect until blank line
    const paraLines: string[] = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^```/.test(lines[i]) &&
      !/^(#{1,3})\s+/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^\s*>\s?/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push({ type: 'p', content: paraLines.join(' ') });
  }

  return blocks;
}

export const Markdown: React.FC<{ text: string; className?: string }> = ({ text, className }) => {
  const blocks = parseBlocks(text);
  return (
    <div className={`markdown-body ${className ?? ''}`}>
      {blocks.map((b, idx) => {
        switch (b.type) {
          case 'h1':
            return (
              <h1
                key={idx}
                className="text-xl font-bold mt-3 mb-2"
                dangerouslySetInnerHTML={{ __html: renderInline(b.content) }}
              />
            );
          case 'h2':
            return (
              <h2
                key={idx}
                className="text-lg font-bold mt-3 mb-1.5"
                dangerouslySetInnerHTML={{ __html: renderInline(b.content) }}
              />
            );
          case 'h3':
            return (
              <h3
                key={idx}
                className="text-base font-semibold mt-2 mb-1"
                dangerouslySetInnerHTML={{ __html: renderInline(b.content) }}
              />
            );
          case 'ul':
            return (
              <ul key={idx} className="list-disc pl-6 my-2 space-y-1">
                {(b.items ?? []).map((it, i) => (
                  <li key={i} dangerouslySetInnerHTML={{ __html: renderInline(it) }} />
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={idx} className="list-decimal pl-6 my-2 space-y-1">
                {(b.items ?? []).map((it, i) => (
                  <li key={i} dangerouslySetInnerHTML={{ __html: renderInline(it) }} />
                ))}
              </ol>
            );
          case 'code':
            return (
              <pre
                key={idx}
                className="my-2 rounded-lg bg-black/85 text-green-200 text-sm overflow-x-auto p-3 border border-white/10"
              >
                <code>{b.content}</code>
              </pre>
            );
          case 'quote':
            return (
              <blockquote
                key={idx}
                className="border-l-4 border-indigo-400 pl-3 italic my-2 text-gray-600 dark:text-gray-300"
                dangerouslySetInnerHTML={{ __html: renderInline(b.content).replace(/\n/g, '<br/>') }}
              />
            );
          case 'hr':
            return <hr key={idx} className="my-3 border-gray-200 dark:border-gray-700" />;
          default:
            return (
              <p
                key={idx}
                className="my-1.5 leading-relaxed whitespace-pre-wrap"
                dangerouslySetInnerHTML={{ __html: renderInline(b.content) }}
              />
            );
        }
      })}
    </div>
  );
};
