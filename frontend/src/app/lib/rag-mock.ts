// Mock RAG 检索功能

import type { RAGSource } from './types';
import { getNotes, getChapters } from './storage';

export interface RAGSearchOptions {
  useNotes: boolean;
  useDocs: boolean;
  userId?: string;
}

// Mock RAG 搜索
export async function mockRAGSearch(
  query: string,
  options: RAGSearchOptions
): Promise<RAGSource[]> {
  // 模拟网络延迟
  await new Promise((resolve) => setTimeout(resolve, 800));
  
  const results: RAGSource[] = [];
  const queryLower = query.toLowerCase();
  
  // 搜索笔记
  if (options.useNotes && options.userId) {
    const notes = getNotes().filter((n) => n.userId === options.userId);
    
    notes.forEach((note) => {
      if (
        note.content.toLowerCase().includes(queryLower) ||
        note.tags.some((tag) => tag.toLowerCase().includes(queryLower))
      ) {
        results.push({
          id: note.id,
          type: 'note',
          title: `笔记 - ${note.tags.join(', ')}`,
          excerpt: note.content.substring(0, 100) + '...',
          noteId: note.id,
        });
      }
    });
  }
  
  // 搜索讲义
  if (options.useDocs) {
    const chapters = getChapters();
    
    chapters.forEach((chapter) => {
      if (
        chapter.title.toLowerCase().includes(queryLower) ||
        chapter.content.toLowerCase().includes(queryLower)
      ) {
        // 提取包含关键词的片段
        const contentLower = chapter.content.toLowerCase();
        const index = contentLower.indexOf(queryLower);
        let excerpt = '';
        
        if (index !== -1) {
          const start = Math.max(0, index - 50);
          const end = Math.min(chapter.content.length, index + 100);
          excerpt = '...' + chapter.content.substring(start, end) + '...';
        } else {
          excerpt = chapter.content.substring(0, 150) + '...';
        }
        
        results.push({
          id: chapter.id,
          type: 'lecture',
          title: chapter.title,
          excerpt,
          chapterId: chapter.id,
        });
      }
    });
  }
  
  // 限制返回结果数量
  return results.slice(0, 5);
}

// Mock AI 回答生成
export async function mockAIAnswer(
  question: string,
  sources: RAGSource[]
): Promise<string> {
  // 模拟 AI 思考延迟
  await new Promise((resolve) => setTimeout(resolve, 1500));
  
  // 生成基于来源的模拟答案
  const sourceContext = sources.map((s) => s.excerpt).join('\n\n');
  
  // 根据问题生成不同的模拟回答
  if (question.toLowerCase().includes('矩阵')) {
    return `根据检索到的内容，关于矩阵运算有以下要点：

矩阵是由数排列成的矩形阵列。矩阵乘法的定义为 $(AB)_{ij} = \\sum_{k=1}^{n} a_{ik}b_{kj}$。

**重要提醒**：矩阵乘法不满足交换律，即 $AB \\neq BA$。这是因为矩阵乘法的定义决定了其运算顺序的重要性。

建议您查看第2章的详细内容以获得更深入的理解。`;
  } else if (question.toLowerCase().includes('向量')) {
    return `向量是具有大小和方向的量。在 n 维空间中，向量可以表示为 $\\vec{v} = (v_1, v_2, \\ldots, v_n)$。

向量的基本运算包括：
- **加法**：对应分量相加
- **数乘**：每个分量都乘以标量

向量空间需要满足8条公理，包括加法封闭性、交换律、结合律等。`;
  } else if (question.toLowerCase().includes('极限')) {
    return `极限描述了当自变量趋近于某个值时，函数值的变化趋势。

**ε-δ 定义**：对于任意 $\\varepsilon > 0$，存在 $\\delta > 0$，使得当 $0 < |x - a| < \\delta$ 时，有 $|f(x) - L| < \\varepsilon$。

这个定义是微积分的基础，建议通过大量练习来深入理解。`;
  }
  
  return `根据检索到的相关内容，我为您提供以下解答：

${sourceContext ? `参考内容显示：${sourceContext.substring(0, 200)}...` : ''}

这是一个有趣的数学问题。建议您结合课程讲义和笔记中的相关章节，深入理解相关概念。如果需要更详细的解释，可以向教师提问。`;
}
