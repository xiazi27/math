// 选中文字浮动工具条 — 选中后弹出 [问AI] [问老师]
import { useEffect, useState, useCallback, useRef } from 'react';
import { Bot, User } from 'lucide-react';

interface SelectionToolbarProps {
  containerRef: React.RefObject<HTMLElement | null>;
  onAskAI: (quotedText: string) => void;
  onAskTeacher: (quotedText: string) => void;
}

export function SelectionToolbar({ containerRef, onAskAI, onAskTeacher }: SelectionToolbarProps) {
  const [visible, setVisible] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [quotedText, setQuotedText] = useState('');
  const toolbarRef = useRef<HTMLDivElement>(null);

  const handleMouseUp = useCallback(() => {
    setTimeout(() => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || !sel.toString().trim()) {
        setVisible(false);
        return;
      }

      const text = sel.toString().trim();
      if (text.length < 3) {
        setVisible(false);
        return;
      }

      // 检查选区是否在容器内
      const container = containerRef.current;
      if (!container) return;
      const range = sel.getRangeAt(0);
      if (!container.contains(range.commonAncestorContainer)) {
        setVisible(false);
        return;
      }

      // 计算菜单位置（选区上方居中）
      const rect = range.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top - 10 + window.scrollY;

      setQuotedText(text);
      setPos({ x, y });
      setVisible(true);
    }, 100);
  }, [containerRef]);

  useEffect(() => {
    document.addEventListener('mouseup', handleMouseUp);
    return () => document.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseUp]);

  // 点击工具栏外部关闭
  useEffect(() => {
    if (!visible) return;
    const hide = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setVisible(false);
      }
    };
    document.addEventListener('mousedown', hide);
    return () => document.removeEventListener('mousedown', hide);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      ref={toolbarRef}
      className="fixed z-50 -translate-x-1/2 -translate-y-full animate-in fade-in zoom-in-95 duration-150"
      style={{ left: pos.x, top: pos.y }}
    >
      <div className="flex items-center gap-0.5 bg-white dark:bg-gray-900 border rounded-lg shadow-lg p-1">
        <button
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md
            hover:bg-primary/10 text-primary transition-colors whitespace-nowrap"
          onClick={() => { onAskAI(quotedText); setVisible(false); }}
        >
          <Bot className="h-3.5 w-3.5" />
          问 AI
        </button>
        <div className="w-px h-5 bg-border" />
        <button
          className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md
            hover:bg-blue-50 dark:hover:bg-blue-950 text-blue-600 dark:text-blue-400 transition-colors whitespace-nowrap"
          onClick={() => { onAskTeacher(quotedText); setVisible(false); }}
        >
          <User className="h-3.5 w-3.5" />
          问老师
        </button>
      </div>
    </div>
  );
}
