/**
 * 文档解析器 — 将 Markdown/Quarto/TeX/HTML 文档解析为章节+段落结构
 *
 * 解析规则：
 * - 每个文件 = 一个章节（优先取 YAML title:，其次取文件名）
 * - ## 标题 → 段落
 * - ### 标题 → 子段落（合并到上一个段落的内容中）
 * - 支持批量多文件导入（每个文件独立解析为一个章节）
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
  return 'md';
}

// ── 从 YAML frontmatter 提取 title ──

function extractYamlTitle(text: string): string | null {
  const match = text.match(/^---\s*\n([\s\S]*?)\n---/);
  if (!match) return null;
  const titleMatch = match[1].match(/^title:\s*["']?(.+?)["']?\s*$/m);
  return titleMatch ? titleMatch[1].trim() : null;
}

// ── 提取 frontmatter 之后的内容 ──

function stripFrontmatter(text: string): string {
  const match = text.match(/^---\s*\n[\s\S]*?\n---\s*\n/);
  return match ? text.slice(match[0].length) : text;
}

// ── Markdown / Quarto 解析 ──

function parseMarkdown(text: string, fallbackTitle: string): ParsedChapter[] {
  const yamlTitle = extractYamlTitle(text);
  const body = stripFrontmatter(text);
  const lines = body.split('\n');

  const chapters: ParsedChapter[] = [];
  let inCodeBlock = false;
  let currentSection: ParsedSection | null = null;
  let sections: ParsedSection[] = [];
  let chapterLines: string[] = [];
  let chapterIntro: string[] = [];

  function flushSection() {
    if (currentSection) {
      currentSection.content = chapterLines.join('\n').trim();
      sections.push(currentSection);
      currentSection = null;
      chapterLines = [];
    }
  }

  for (const line of lines) {
    // 代码块：```{python} 或 ```python 或 普通 ```
    const codeBlockStart = line.trim().match(/^```/);
    if (codeBlockStart) {
      if (inCodeBlock) {
        inCodeBlock = false;
        chapterLines.push(line);
        continue;
      } else {
        inCodeBlock = true;
        chapterLines.push(line);
        continue;
      }
    }

    if (inCodeBlock) {
      chapterLines.push(line);
      continue;
    }

    // ### 子段落 → 合并到当前段落内容
    if (/^#{3,}\s+(.+)/.test(line.trim())) {
      flushSection();
      const subTitle = line.trim().replace(/^#{3,}\s*/, '');
      // 作为当前 section 的子标题追加到内容中
      if (sections.length > 0) {
        chapterLines.push(`\n**${subTitle}**`);
      } else {
        chapterIntro.push(`\n**${subTitle}**`);
      }
      continue;
    }

    // ## 标题 → 新段落
    if (/^#{2}\s*(.+)/.test(line.trim())) {
      flushSection();
      const title = line.trim().replace(/^#{2}\s*/, '');
      currentSection = { title, content: '' };
      continue;
    }

    // 尚未进入任何 section 的文字 = 章节引言
    if (!currentSection) {
      chapterIntro.push(line);
    } else {
      chapterLines.push(line);
    }
  }

  // 刷出最后一个 section
  flushSection();

  const title = yamlTitle || fallbackTitle;
  const intro = chapterIntro.join('\n').trim();
  const fullContent = intro + '\n\n' + sections.map(s => `## ${s.title}\n\n${s.content}`).join('\n\n');

  chapters.push({ title, content: fullContent, sections });
  return chapters;
}

// ── TeX 解析 ──

function parseTex(text: string): ParsedChapter[] {
  const chapters: ParsedChapter[] = [];
  const chapterParts = text.split(/(?=\\chapter\{)/);

  for (const part of chapterParts) {
    const chMatch = part.match(/^\\chapter\{([^}]+)\}/);
    if (!chMatch && part.trim()) {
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

function parseHtml(text: string, fallbackTitle: string): ParsedChapter[] {
  const chapters: ParsedChapter[] = [];
  const bodyParts = text.split(/(?=<h1[^>]*>)/i);
  const sections: ParsedSection[] = [];
  const h2Regex = /<h2[^>]*>([\s\S]*?)<\/h2>/gi;
  const tagRegex = /<[^>]+>/g;

  for (const part of bodyParts) {
    const chMatch = part.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    if (!chMatch) continue;

    const chTitle = chMatch[1].replace(tagRegex, '').trim();
    const chBody = part.slice(chMatch[0].length);

    const sBodyParts = chBody.split(/(?=<h2[^>]*>)/i);
    for (const bp of sBodyParts) {
      const sMatch = bp.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
      if (!sMatch) continue;
      const sTitle = sMatch[1].replace(tagRegex, '').trim();
      const sContent = bp.slice(sMatch[0].length).replace(tagRegex, '').trim();
      sections.push({ title: sTitle, content: sContent });
    }

    chapters.push({ title: chTitle, content: chBody.replace(tagRegex, '').trim(), sections: [...sections] });
  }

  return chapters;
}

// ── 统一入口 ──

/**
 * 解析文档内容为章节列表
 * @param text - 文件内容
 * @param format - 文件格式
 * @param fallbackTitle - 当文件没有 YAML title 或 # 标题时使用的后备标题（通常为文件名）
 */
export function parseDocument(text: string, format: Format, fallbackTitle?: string): ParsedChapter[] {
  switch (format) {
    case 'tex':
      return parseTex(text);
    case 'html':
      return parseHtml(text, fallbackTitle || '未命名章节');
    default:
      return parseMarkdown(text, fallbackTitle || '未命名章节');
  }
}

/**
 * 批量解析多个文件
 * @param files - { name, content } 数组
 */
export function parseMultipleFiles(files: { name: string; content: string }[]): ParsedChapter[] {
  const allChapters: ParsedChapter[] = [];
  for (const file of files) {
    const format = detectFormat(file.name);
    // 用文件名（去扩展名）作为后备标题
    const fallback = file.name.replace(/\.[^.]+$/, '').replace(/^[0-9]+_/, '');
    const chapters = parseDocument(file.content, format, fallback);
    allChapters.push(...chapters);
  }
  return allChapters;
}
