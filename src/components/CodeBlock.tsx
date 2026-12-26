import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CodeBlockProps {
  code: string;
  language?: string;
  label?: string;
  maxHeightClass?: string;
}

function tokenizeLine(line: string, language: string): Array<{ text: string; cls: string }> {
  if (language === 'html') {
    const tokens: Array<{ text: string; cls: string }> = [];
    const regex = /(&lt;|<)\/?([a-zA-Z0-9-]+)|([a-zA-Z-]+)=("[^"]*")|("[^"]*")|(<!DOCTYPE[^>]*>)/g;
    let lastIdx = 0;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(line)) !== null) {
      if (match.index > lastIdx) {
        tokens.push({ text: line.slice(lastIdx, match.index), cls: 'text-slate-200' });
      }
      if (match[6]) {
        tokens.push({ text: match[6], cls: 'text-slate-400' });
      } else if (match[2]) {
        tokens.push({ text: match[0].slice(0, match[0].length - match[2].length), cls: 'text-slate-400' });
        tokens.push({ text: match[2], cls: 'text-sky-400' });
      } else if (match[3] && match[4]) {
        tokens.push({ text: match[3], cls: 'text-amber-300' });
        tokens.push({ text: '=', cls: 'text-slate-400' });
        tokens.push({ text: match[4], cls: 'text-emerald-300' });
      } else if (match[5]) {
        tokens.push({ text: match[5], cls: 'text-emerald-300' });
      }
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < line.length) {
      tokens.push({ text: line.slice(lastIdx), cls: 'text-slate-200' });
    }
    return tokens;
  }

  if (language === 'kotlin') {
    const keywords = new Set([
      'package',
      'import',
      'val',
      'var',
      'fun',
      'data',
      'class',
      'interface',
      'suspend',
      'private',
      'return',
      'null',
      'true',
      'false',
    ]);
    const parts = line.split(/(\s+|[(){}:,?=."])/);
    let inString = false;
    return parts
      .filter((p) => p.length > 0)
      .map((part) => {
        if (part === '"') {
          inString = !inString;
          return { text: part, cls: 'text-emerald-300' };
        }
        if (inString) return { text: part, cls: 'text-emerald-300' };
        if (line.trimStart().startsWith('//')) return { text: part, cls: 'text-slate-500' };
        if (keywords.has(part)) return { text: part, cls: 'text-violet-300 font-medium' };
        if (/^@\w+/.test(part)) return { text: part, cls: 'text-amber-300' };
        if (/^\d+$/.test(part)) return { text: part, cls: 'text-orange-300' };
        return { text: part, cls: 'text-slate-200' };
      });
  }

  return [{ text: line, cls: 'text-slate-200' }];
}

export const CodeBlock: React.FC<CodeBlockProps> = ({
  code,
  language = 'html',
  label,
  maxHeightClass = 'max-h-96',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard permissions in sandboxed contexts
    }
  };

  const lines = code.split('\n');

  return (
    <div
      dir="ltr"
      className="rounded-lg border border-slate-800 bg-[#0B1120] text-left overflow-hidden"
    >
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800/90 bg-slate-900/70">
        <span className="font-mono text-xs text-slate-400">
          {label ? `${label} · ${language}` : language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className={`p-3.5 overflow-auto text-[13px] leading-6 font-mono ${maxHeightClass}`}>
        <code>
          {lines.map((line, idx) => (
            <div key={idx} className="flex">
              <span className="select-none w-8 shrink-0 text-slate-600 tabular-nums text-right pr-3">
                {idx + 1}
              </span>
              <span className="whitespace-pre">
                {tokenizeLine(line, language).map((tok, tIdx) => (
                  <span key={tIdx} className={tok.cls}>
                    {tok.text}
                  </span>
                ))}
              </span>
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
};
