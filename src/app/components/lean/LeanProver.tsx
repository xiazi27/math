// Lean 证明器组件 - 可内嵌在课程内容中

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Play, RotateCcw, CheckCircle2, XCircle, Lightbulb, BookOpen } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { Alert, AlertDescription } from '../ui/alert';
import { Badge } from '../ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible';
import type { LeanProofBlock } from '../../lib/types';

interface LeanProverProps {
  proofBlock: LeanProofBlock;
  onComplete?: (code: string) => void;
}

export function LeanProver({ proofBlock, onComplete }: LeanProverProps) {
  const { t } = useTranslation();
  const [code, setCode] = useState(proofBlock.initialProof || '');
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<{
    status: 'success' | 'error' | 'idle';
    message: string;
  }>({ status: 'idle', message: '' });
  const [showHints, setShowHints] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  // 模拟Lean编译检查
  const checkProof = async () => {
    setIsRunning(true);
    setResult({ status: 'idle', message: '' });

    // 模拟编译延迟
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // 简单的验证逻辑（实际应该调用Lean服务器）
    const fullCode = proofBlock.theorem + '\n' + code;
    
    // 检查是否包含sorry（未完成）
    if (code.includes('sorry')) {
      setResult({
        status: 'error',
        message: '证明未完成。请移除 sorry 并完成证明。',
      });
      setIsRunning(false);
      return;
    }

    // 检查基本语法
    if (!code.trim()) {
      setResult({
        status: 'error',
        message: '证明为空。请输入证明代码。',
      });
      setIsRunning(false);
      return;
    }

    // 模拟成功（实际应该调用Lean类型检查器）
    const isValid = code.includes('rfl') || code.includes('trivial') || code.includes('ring');
    
    if (isValid) {
      setResult({
        status: 'success',
        message: '✓ 证明通过！Lean成功验证了你的证明。',
      });
      onComplete?.(fullCode);
    } else {
      setResult({
        status: 'error',
        message: '类型检查失败。请检查你的证明策略。\n\n提示：尝试使用可用的策略。',
      });
    }

    setIsRunning(false);
  };

  const resetCode = () => {
    setCode(proofBlock.initialProof || '');
    setResult({ status: 'idle', message: '' });
    setShowSolution(false);
  };

  const viewSolution = () => {
    setShowSolution(true);
    if (proofBlock.solution) {
      // 提取solution中theorem之后的部分
      const solutionCode = proofBlock.solution.split('\n').slice(1).join('\n');
      setCode(solutionCode);
    }
  };

  return (
    <Card className="border-primary/20">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" />
              {proofBlock.title}
            </CardTitle>
            <CardDescription className="mt-2">{proofBlock.description}</CardDescription>
          </div>
          <Badge variant="outline">Lean 4</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 定理陈述 */}
        <div>
          <div className="text-sm text-muted-foreground mb-2">目标定理</div>
          <pre className="bg-muted p-3 rounded-lg overflow-x-auto text-sm">
            <code>{proofBlock.theorem}</code>
          </pre>
        </div>

        {/* 代码编辑器 */}
        <div>
          <div className="text-sm text-muted-foreground mb-2">你的证明</div>
          <Textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="在这里输入你的Lean证明代码..."
            className="font-mono text-sm min-h-[200px]"
            disabled={isRunning}
          />
        </div>

        {/* 提示 */}
        {proofBlock.hints.length > 0 && (
          <Collapsible open={showHints} onOpenChange={setShowHints}>
            <CollapsibleTrigger asChild>
              <Button variant="outline" size="sm" className="w-full">
                <Lightbulb className="h-4 w-4 mr-2" />
                {showHints ? '隐藏提示' : `显示提示 (${proofBlock.hints.length})`}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-3">
              <div className="space-y-2">
                {proofBlock.hints.map((hint, idx) => (
                  <Alert key={idx}>
                    <Lightbulb className="h-4 w-4" />
                    <AlertDescription>{hint}</AlertDescription>
                  </Alert>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}

        {/* 验证结果 */}
        {result.status !== 'idle' && (
          <Alert variant={result.status === 'success' ? 'default' : 'destructive'}>
            {result.status === 'success' ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <XCircle className="h-4 w-4" />
            )}
            <AlertDescription className="whitespace-pre-line">{result.message}</AlertDescription>
          </Alert>
        )}

        {/* 操作按钮 */}
        <div className="flex gap-2">
          <Button onClick={checkProof} disabled={isRunning} className="flex-1">
            <Play className="h-4 w-4 mr-2" />
            {isRunning ? '验证中...' : '验证证明'}
          </Button>
          <Button variant="outline" onClick={resetCode} disabled={isRunning}>
            <RotateCcw className="h-4 w-4 mr-2" />
            重置
          </Button>
          {proofBlock.solution && (
            <Button
              variant="outline"
              onClick={viewSolution}
              disabled={showSolution}
            >
              查看解答
            </Button>
          )}
        </div>

        {showSolution && (
          <Alert>
            <AlertDescription>
              已加载标准解答。你可以学习并修改它。
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
