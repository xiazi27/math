/**
 * 文档解析器 — 将 Markdown/Quarto/TeX/HTML 文档解析为章节+段落结构
 *
 * 输出格式: ParseResult = { title, content, sections: { title, content }[] }[]
 */

export interface ParsedSection {
  title: string;
  content: string;
}

export interface ParsedChapter {
  title: string;
  content: string;
  sections: ParsedSection[];
}

type Format = 'md' | 'tex' | 'html';

// ── 格式检测 ──

export function detectFormat(filename: string): Format {
  const ext = filename.split('.').pop()?.toLowerCase();
  if (ext === 'tex') return 'tex';
  if (ext === 'html' || ext === 'htm') return 'html';
  return 'md'; // .md, .qmd, .rmd, .txt 都走 Markdown
}

// ── Markdown / Quarto 解析 ──

function parseMarkdown(text: string): ParsedChapter[] {
  const lines = text.split('\n');
  const chapters: ParsedChapter[] = [];
  let inFrontmatter = false;
  let frontmatterDone = false;
  let inCodeBlock = false;
  let currentChapter: ParsedChapter | null = null;
  let currentSection: ParsedSection | null = null;
  let buffer: string[] = [];
  let lineNum = 0;

  function flush() {
    if (currentSection && currentChapter) {
      currentSection.content = buffer.join('\n').trim();
      currentChapter.content += buffer.join('\n') + '\n';
      buffer = [];
    } else if (currentChapter) {
      currentChapter.content += buffer.join('\n') + '\n';
      buffer = [];
    }
  }

  for (const line of lines) {
    lineNum++;
    // YAML frontmatter: only at document start (first 10 lines)
    if (!frontmatterDone && !inCodeBlock && line.trim() === '---') {
      inFrontmatter = !inFrontmatter;
      if (!inFrontmatter) frontmatterDone = true;
      continue;
    }
    if (inFrontmatter) continue;

    // 代码块
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      buffer.push(line);
      continue;
    }

    // ## 标题 → 新段落（必须在 # 之前检查！）
    if (!inCodeBlock && /^#{2}\s*(.+)/.test(line.trim())) {
      flush();
      if (currentChapter) {
        const title = line.trim().replace(/^#{2}\s*/, '');
        currentSection = { title, content: '' };
        currentChapter.sections.push(currentSection);
        currentChapter.content += line + '\n';
      }
      continue;
    }

    // # 标题 → 新章节
    if (!inCodeBlock && /^#{1}\s*(.+)/.test(line.trim())) {
      flush();
      if (currentChapter) chapters.push(currentChapter);
      const title = line.trim().replace(/^#{1}\s*/, '');
      currentChapter = { title, content: line + '\n', sections: [] };
      currentSection = null;
      continue;
    }

    buffer.push(line);
  }

  flush();
  if (currentChapter) chapters.push(currentChapter);

  return chapters;
}

// ── TeX 解析 ──

function parseTex(text: string): ParsedChapter[] {
  const chapters: ParsedChapter[] = [];

  // 用正则匹配 \chapter{...} 和 \section{...}
  // 先按 \chapter 分割
  const chapterParts = text.split(/(?=\\chapter\{)/);

  for (const part of chapterParts) {
    const chMatch = part.match(/^\\chapter\{([^}]+)\}/);
    if (!chMatch && part.trim()) {
      // 第一个 \chapter 之前的内容（前言），作为无标题章节
      const sections = parseTexSections(part);
      if (sections.length > 0) {
        chapters.push({ title: '前言', content: part.trim(), sections });
      }
      continue;
    }
    if (!chMatch) continue;

    const title = chMatch[1];
    const body = part.slice(chMatch[0].length);
    const sections = parseTexSections(body);

    chapters.push({ title, content: body.trim(), sections });
  }

  return chapters;
}

function parseTexSections(body: string): ParsedSection[] {
  const sections: ParsedSection[] = [];
  const parts = body.split(/(?=\\section\{)/);

  for (const part of parts) {
    const match = part.match(/^\\section\{([^}]+)\}/);
    if (!match) continue;
    const title = match[1];
    const content = part.slice(match[0].length).trim();
    sections.push({ title, content });
  }

  return sections;
}

// ── HTML 解析 ──

function parseHtml(text: string): ParsedChapter[] {
  const chapters: ParsedChapter[] = [];

  // 匹配 <h1>...</h1> 和 <h2>...</h2>
  const h1Regex = /<h1[^>]*>([\s\S]*?)<\/h1>/gi;
  const h2Regex = /<h2[^>]*>([\s\S]*?)<\/h2>/gi;

  // 按 h1 分割
  const parts = text.split(/(?=<h1[^>]*>)/i);

  for (const part of parts) {
    const chMatch = part.match(new RegExp(h1Regex.source, 'i'));
    if (!chMatch) continue;

    const title = chMatch[1].replace(/<[^>]+>/g, '').trim();
    const body = part.slice(chMatch[0].length);
    const sections: ParsedSection[] = [];

    // 解析 body 中的 h2
    const bodyParts = body.split(/(?=<h2[^>]*>)/i);
    for (const bp of bodyParts) {
      const sMatch = bp.match(new RegExp(h2Regex.source, 'i'));
      if (!sMatch) continue;
      const sTitle = sMatch[1].replace(/<[^>]+>/g, '').trim();
      const sContent = bp.slice(sMatch[0].length).replace(/<[^>]+>/g, '').trim();
      sections.push({ title: sTitle, content: sContent });
    }

    chapters.push({ title, content: body.replace(/<[^>]+>/g, '').trim(), sections });
  }

  return chapters;
}

// ── 统一入口 ──

export function parseDocument(text: string, format: Format): ParsedChapter[] {
  switch (format) {
    case 'tex':
      return parseTex(text);
    case 'html':
      return parseHtml(text);
    default:
      return parseMarkdown(text);
  }
}
