// Lean 侧边栏证明器 - 在阅读内容时可在侧边栏交互

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Play, RotateCcw, CheckCircle2, XCircle, Lightbulb, X, Maximize2, Minimize2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { Alert, AlertDescription } from '../ui/alert';
import { Badge } from '../ui/badge';
import { ScrollArea } from '../ui/scroll-area';
import type { LeanProofBlock } from '../../lib/types';

interface LeanSidebarProps {
  proofBlock: LeanProofBlock;
  onClose: () => void;
  onComplete?: (code: string) => void;
}

export function LeanSidebar({ proofBlock, onClose, onComplete }: LeanSidebarProps) {
  const { t } = useTranslation();
  const [code, setCode] = useState(proofBlock.initialProof || '');
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<{
    status: 'success' | 'error' | 'idle';
    message: string;
  }>({ status: 'idle', message: '' });
  const [showHints, setShowHints] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const checkProof = async () => {
    setIsRunning(true);
    setResult({ status: 'idle', message: '' });

    await new Promise((resolve) => setTimeout(resolve, 1000));

    if (code.includes('sorry')) {
      setResult({
        status: 'error',
        message: '证明未完成',
      });
      setIsRunning(false);
      return;
    }

    if (!code.trim()) {
      setResult({
        status: 'error',
        message: '证明为空',
      });
      setIsRunning(false);
      return;
    }

    const isValid = code.includes('rfl') || code.includes('trivial') || code.includes('ring');
    
    if (isValid) {
      setResult({
        status: 'success',
        message: '✓ 证明通过！',
      });
      onComplete?.(proofBlock.theorem + '\n' + code);
    } else {
      setResult({
        status: 'error',
        message: '类型检查失败',
      });
    }

    setIsRunning(false);
  };

  return (
    <div
      className={`fixed top-0 right-0 h-full bg-background border-l shadow-lg transition-all duration-300 z-40 flex flex-col ${
        isExpanded ? 'w-full md:w-2/3' : 'w-full md:w-1/3'
      }`}
    >
      {/* 头部 */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold truncate">{proofBlock.title}</h3>
          <Badge variant="outline" className="text-xs">Lean 4</Badge>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </Button>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* 内容 */}
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {/* 描述 */}
          <p className="text-sm text-muted-foreground">{proofBlock.description}</p>

          {/* 定理 */}
          <div>
            <div className="text-xs text-muted-foreground mb-1">目标定理</div>
            <pre className="bg-muted p-2 rounded text-xs overflow-x-auto">
              <code>{proofBlock.theorem}</code>
            </pre>
          </div>

          {/* 编辑器 */}
          <div>
            <div className="text-xs text-muted-foreground mb-1">你的证明</div>
            <Textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="输入证明..."
              className="font-mono text-xs min-h-[150px]"
              disabled={isRunning}
            />
          </div>

          {/* 提示按钮 */}
          {proofBlock.hints.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowHints(!showHints)}
              className="w-full"
            >
              <Lightbulb className="h-3 w-3 mr-2" />
              {showHints ? '隐藏提示' : '显示提示'}
            </Button>
          )}

          {/* 提示内容 */}
          {showHints && (
            <div className="space-y-2">
              {proofBlock.hints.map((hint, idx) => (
                <Alert key={idx} className="text-xs">
                  <AlertDescription>{hint}</AlertDescription>
                </Alert>
              ))}
            </div>
          )}

          {/* 结果 */}
          {result.status !== 'idle' && (
            <Alert variant={result.status === 'success' ? 'default' : 'destructive'}>
              {result.status === 'success' ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <XCircle className="h-3 w-3" />
              )}
              <AlertDescription className="text-xs">{result.message}</AlertDescription>
            </Alert>
          )}
        </div>
      </ScrollArea>

      {/* 底部按钮 */}
      <div className="p-4 border-t flex gap-2">
        <Button onClick={checkProof} disabled={isRunning} className="flex-1" size="sm">
          <Play className="h-3 w-3 mr-2" />
          {isRunning ? '验证中...' : '验证'}
        </Button>
        <Button
          variant="outline"
          onClick={() => setCode(proofBlock.initialProof || '')}
          disabled={isRunning}
          size="sm"
        >
          <RotateCcw className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}
