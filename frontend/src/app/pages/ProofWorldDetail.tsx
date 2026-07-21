// 证明世界详情页 - 显示所有关卡

import { useState } from 'react';
import { ArrowLeft, Lock, CheckCircle2, PlayCircle, Star } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import { mockProofWorlds, mockProofChallenges, mockProofAttempts } from '../lib/lean-mock-data';
import { getCurrentUser } from '../lib/auth';
import { useTranslation } from 'react-i18next';
import * as Icons from 'lucide-react';

interface ProofWorldDetailProps {
  worldId: string;
  onNavigate: (path: string) => void;
}

export default function ProofWorldDetail({ worldId, onNavigate }: ProofWorldDetailProps) {
  const { t } = useTranslation();
  const currentUser = getCurrentUser();

  const world = mockProofWorlds.find((w) => w.id === worldId);
  const challenges = mockProofChallenges.filter((c) => c.worldId === worldId);

  if (!world) {
    return (
      <div className="container mx-auto p-6">
        <p>{t('proofWorlds.worldNotFound')}</p>
      </div>
    );
  }

  // 获取用户的完成记录
  const userAttempts = mockProofAttempts.filter(
    (a) => a.userId === currentUser?.id && a.worldId === worldId
  );

  const completedChallenges = userAttempts.filter((a) => a.status === 'verified').length;
  const progress = Math.round((completedChallenges / challenges.length) * 100);

  const IconComponent = (Icons as any)[world.icon] || Icons.Hash;

  // 检查关卡是否解锁（需要完成前一关）
  const isChallengeUnlocked = (challenge: typeof challenges[0]) => {
    if (challenge.level === 1) return true;
    const previousChallenge = challenges.find((c) => c.level === challenge.level - 1);
    if (!previousChallenge) return true;
    return userAttempts.some(
      (a) => a.challengeId === previousChallenge.id && a.status === 'verified'
    );
  };

  // 获取关卡状态
  const getChallengeStatus = (challengeId: string) => {
    const attempt = userAttempts.find((a) => a.challengeId === challengeId);
    if (!attempt) return 'not-started';
    if (attempt.status === 'verified') return 'completed';
    return 'in-progress';
  };

  // 计算星级（基于提示和尝试次数）
  const calculateStars = (challengeId: string) => {
    const attempt = userAttempts.find(
      (a) => a.challengeId === challengeId && a.status === 'verified'
    );
    if (!attempt) return 0;

    // 3星：无提示，少于3次尝试
    // 2星：少于2个提示，少于5次尝试
    // 1星：完成即可
    if (attempt.hintsUsed === 0 && attempt.attempts <= 3) return 3;
    if (attempt.hintsUsed <= 2 && attempt.attempts <= 5) return 2;
    return 1;
  };

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <div>
        <Button
          variant="ghost"
          onClick={() => onNavigate('/proof-worlds')}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t('proofWorlds.backToWorlds')}
        </Button>

        <div className="flex items-start gap-4 mb-6">
          <div className="p-3 bg-primary/10 rounded-lg">
            <IconComponent className="h-8 w-8 text-primary" />
          </div>
          <div className="flex-1">
            <h1 className="text-3xl mb-2">{world.title}</h1>
            <p className="text-muted-foreground mb-4">{world.description}</p>

            <div className="flex items-center gap-4">
              <Badge variant="outline">{t('proofWorlds.levelCount', { count: world.totalLevels })}</Badge>
              <Badge variant="outline">{t('proofWorlds.estimatedMinutes', { minutes: world.estimatedMinutes })}</Badge>
            </div>
          </div>
        </div>

        {/* 进度条 */}
        <div className="space-y-2 p-4 bg-muted/50 rounded-lg">
          <div className="flex items-center justify-between text-sm">
            <span>{t('proofWorlds.completionProgress')}</span>
            <span>
              {completedChallenges} / {challenges.length}
            </span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
      </div>

      {/* 关卡列表 */}
      <div className="space-y-3">
        {challenges
          .sort((a, b) => a.level - b.level)
          .map((challenge) => {
            const status = getChallengeStatus(challenge.id);
            const isLocked = !isChallengeUnlocked(challenge);
            const stars = calculateStars(challenge.id);

            return (
              <Card
                key={challenge.id}
                className={`hover:shadow-md transition-all ${
                  isLocked ? 'opacity-60' : 'cursor-pointer'
                }`}
                onClick={
                  isLocked ? undefined : () => onNavigate(`/proof-challenge/${challenge.id}`)
                }
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 flex-1">
                      {/* 关卡编号 */}
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        {isLocked ? (
                          <Lock className="h-5 w-5 text-muted-foreground" />
                        ) : status === 'completed' ? (
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                        ) : status === 'in-progress' ? (
                          <PlayCircle className="h-5 w-5 text-blue-600" />
                        ) : (
                          <span className="font-semibold">{challenge.level}</span>
                        )}
                      </div>

                      {/* 关卡信息 */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold truncate">{challenge.title}</h3>
                          {challenge.newTactics && challenge.newTactics.length > 0 && (
                            <Badge variant="secondary" className="text-xs">
                              {t('proofWorlds.newTactics')}
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-1">
                          {challenge.description}
                        </p>
                      </div>
                    </div>

                    {/* 星级显示 */}
                    {status === 'completed' && (
                      <div className="flex items-center gap-1">
                        {[1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            className={`h-4 w-4 ${
                              n <= stars
                                ? 'fill-yellow-400 text-yellow-400'
                                : 'text-muted-foreground'
                            }`}
                          />
                        ))}
                      </div>
                    )}

                    {/* 状态标识 */}
                    {status === 'in-progress' && (
                      <Badge variant="outline" className="text-blue-600">
                        {t('proofWorlds.inProgress')}
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
      </div>

      {/* 底部提示 */}
      {completedChallenges === challenges.length && (
        <div className="mt-8 p-6 bg-green-500/10 border border-green-500/20 rounded-lg text-center">
          <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto mb-3" />
          <h3 className="text-lg mb-2">{t('proofWorlds.worldCompletedTitle')}</h3>
          <p className="text-sm text-muted-foreground mb-4">
            {t('proofWorlds.worldCompletedDesc')}
          </p>
          <Button onClick={() => onNavigate('/proof-worlds')}>{t('proofWorlds.backToWorldsList')}</Button>
        </div>
      )}
    </div>
  );
}