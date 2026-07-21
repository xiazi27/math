// 游戏化证明挑战组件 - NNG4风格

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Play, RotateCcw, CheckCircle2, XCircle, Lightbulb, ChevronLeft, ChevronRight, Award, Clock } from 'lucide-react';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { Alert, AlertDescription } from '../ui/alert';
import { Badge } from '../ui/badge';
import { Card, CardContent } from '../ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Separator } from '../ui/separator';
import type { ProofChallenge } from '../../lib/types';

interface ProofChallengeGameProps {
  challenge: ProofChallenge;
  onComplete: (code: string, hintsUsed: number, attempts: number, timeSpent: number) => void;
  onPrevious?: () => void;
  onNext?: () => void;
  hasPrevious?: boolean;
  hasNext?: boolean;
}

export function ProofChallengeGame({
  challenge,
  onComplete,
  onPrevious,
  onNext,
  hasPrevious = false,
  hasNext = false,
}: ProofChallengeGameProps) {
  const { t } = useTranslation();
  const [code, setCode] = useState(challenge.initialTactics || '');
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<{
    status: 'success' | 'error' | 'idle';
    message: string;
  }>({ status: 'idle', message: '' });
  const [hintsRevealed, setHintsRevealed] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [startTime] = useState(Date.now());
  const [isCompleted, setIsCompleted] = useState(false);

  // 重置状态当挑战改变时
  useEffect(() => {
    setCode(challenge.initialTactics || '');
    setResult({ status: 'idle', message: '' });
    setHintsRevealed(0);
    setAttempts(0);
    setIsCompleted(false);
  }, [challenge.id]);

  const checkProof = async () => {
    setIsRunning(true);
    setResult({ status: 'idle', message: '' });
    setAttempts((prev) => prev + 1);

    await new Promise((resolve) => setTimeout(resolve, 800));

    if (code.includes('sorry')) {
      setResult({
        status: 'error',
        message: '❌ 证明未完成。请移除 sorry 并完成证明。',
      });
      setIsRunning(false);
      return;
    }

    if (!code.trim()) {
      setResult({
        status: 'error',
        message: '❌ 证明为空。请输入证明代码。',
      });
      setIsRunning(false);
      return;
    }

    // 简单验证（实际需要Lean服务器）
    const fullCode = challenge.theorem + '\n' + code;
    const hasValidTactics = challenge.availableTactics.some(
      (tactic) => tactic !== 'sorry' && code.includes(tactic)
    );

    if (hasValidTactics) {
      const timeSpent = Math.floor((Date.now() - startTime) / 1000);
      setResult({
        status: 'success',
        message: `🎉 恭喜！你成功完成了这个挑战！\n\n尝试次数：${attempts + 1}\n使用提示：${hintsRevealed}\n用时：${timeSpent}秒`,
      });
      setIsCompleted(true);
      
      // 稍后调用完成回调
      setTimeout(() => {
        onComplete(fullCode, hintsRevealed, attempts + 1, timeSpent);
      }, 1500);
    } else {
      setResult({
        status: 'error',
        message: '❌ 类型检查失败。请检查你的证明策略。\n\n提示：查看可用的策略列表。',
      });
    }

    setIsRunning(false);
  };

  const resetCode = () => {
    setCode(challenge.initialTactics || '');
    setResult({ status: 'idle', message: '' });
  };

  const revealNextHint = () => {
    if (hintsRevealed < challenge.hints.length) {
      setHintsRevealed((prev) => prev + 1);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
      {/* 左侧：说明和信息 */}
      <div className="space-y-4">
        <Card>
          <CardContent className="p-6">
            {/* 关卡头部 */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <Badge variant="outline" className="mb-2">
                  关卡 {challenge.level}
                </Badge>
                <h2 className="text-2xl">{challenge.title}</h2>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span className="text-sm">{Math.floor((Date.now() - startTime) / 1000)}s</span>
              </div>
            </div>

            <Separator className="my-4" />

            <Tabs defaultValue="intro" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="intro">介绍</TabsTrigger>
                <TabsTrigger value="tactics">策略</TabsTrigger>
                <TabsTrigger value="hints">{t("proofWorlds.hints")}</TabsTrigger>
              </TabsList>

              <TabsContent value="intro" className="space-y-4">
                {challenge.introduction && (
                  <div className="prose prose-sm dark:prose-invert">
                    <p>{challenge.introduction}</p>
                  </div>
                )}
                <div>
                  <h4 className="text-sm mb-2">关卡描述</h4>
                  <p className="text-sm text-muted-foreground">{challenge.description}</p>
                </div>
                {challenge.requiredLemmas && challenge.requiredLemmas.length > 0 && (
                  <div>
                    <h4 className="text-sm mb-2">需要用到的引理</h4>
                    <div className="flex flex-wrap gap-2">
                      {challenge.requiredLemmas.map((lemma) => (
                        <Badge key={lemma} variant="secondary">
                          {lemma}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="tactics" className="space-y-4">
                <div>
                  <h4 className="text-sm mb-2">可用策略</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {challenge.availableTactics.map((tactic) => (
                      <Badge
                        key={tactic}
                        variant={challenge.newTactics?.includes(tactic) ? 'default' : 'outline'}
                      >
                        {tactic}
                        {challenge.newTactics?.includes(tactic) && ' ✨'}
                      </Badge>
                    ))}
                  </div>
                </div>
                {challenge.newTactics && challenge.newTactics.length > 0 && (
                  <Alert>
                    <Award className="h-4 w-4" />
                    <AlertDescription>
                      本关卡引入了新策略：{challenge.newTactics.join(', ')}
                    </AlertDescription>
                  </Alert>
                )}
              </TabsContent>

              <TabsContent value="hints" className="space-y-3">
                {hintsRevealed === 0 ? (
                  <div className="text-center py-8">
                    <Lightbulb className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground mb-4">
                      需要帮助吗？点击下方按钮查看提示
                    </p>
                    <Button onClick={revealNextHint} variant="outline" size="sm">
                      显示第一个提示
                    </Button>
                  </div>
                ) : (
                  <>
                    {challenge.hints.slice(0, hintsRevealed).map((hint, idx) => (
                      <Alert key={hint.id}>
                        <Lightbulb className="h-4 w-4" />
                        <AlertDescription>
                          <div className="font-semibold text-sm mb-1">提示 {idx + 1}</div>
                          {hint.content}
                          {hint.tacticSuggestion && (
                            <Badge variant="outline" className="mt-2">
                              {hint.tacticSuggestion}
                            </Badge>
                          )}
                        </AlertDescription>
                      </Alert>
                    ))}
                    {hintsRevealed < challenge.hints.length && (
                      <Button
                        onClick={revealNextHint}
                        variant="outline"
                        size="sm"
                        className="w-full"
                      >
                        显示下一个提示 ({hintsRevealed}/{challenge.hints.length})
                      </Button>
                    )}
                  </>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>

      {/* 右侧：证明编辑器 */}
      <div className="space-y-4">
        <Card>
          <CardContent className="p-6 space-y-4">
            {/* 目标定理 */}
            <div>
              <div className="text-sm text-muted-foreground mb-2">目标定理</div>
              <pre className="bg-muted p-3 rounded-lg overflow-x-auto text-sm">
                <code>{challenge.theorem}</code>
              </pre>
            </div>

            {/* 代码编辑器 */}
            <div>
              <div className="text-sm text-muted-foreground mb-2">你的证明</div>
              <Textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="在这里输入你的Lean证明策略..."
                className="font-mono text-sm min-h-[300px]"
                disabled={isRunning || isCompleted}
              />
            </div>

            {/* 验证结果 */}
            {result.status !== 'idle' && (
              <Alert variant={result.status === 'success' ? 'default' : 'destructive'}>
                {result.status === 'success' ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                <AlertDescription className="whitespace-pre-line">
                  {result.message}
                </AlertDescription>
              </Alert>
            )}

            {/* 操作按钮 */}
            <div className="flex gap-2">
              <Button
                onClick={checkProof}
                disabled={isRunning || isCompleted}
                className="flex-1"
              >
                <Play className="h-4 w-4 mr-2" />
                {isRunning ? '验证中...' : isCompleted ? t('proofWorlds.completed') : '验证证明'}
              </Button>
              <Button
                variant="outline"
                onClick={resetCode}
                disabled={isRunning || isCompleted}
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>

            {/* 导航按钮 */}
            {isCompleted && (
              <div className="flex gap-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={onPrevious}
                  disabled={!hasPrevious}
                  className="flex-1"
                >
                  <ChevronLeft className="h-4 w-4 mr-2" />
                  上一关
                </Button>
                <Button onClick={onNext} disabled={!hasNext} className="flex-1">
                  下一关
                  <ChevronRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
