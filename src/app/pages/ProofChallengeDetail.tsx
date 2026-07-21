// 证明挑战详情页 - 实际游戏界面

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/button';
import { ProofChallengeGame } from '../components/lean/ProofChallengeGame';
import { mockProofChallenges, mockProofAttempts } from '../lib/lean-mock-data';
import { getCurrentUser } from '../lib/auth';
import { toast } from 'sonner';

interface ProofChallengeDetailProps {
  challengeId: string;
  onNavigate: (path: string) => void;
}

export default function ProofChallengeDetail({ challengeId, onNavigate }: ProofChallengeDetailProps) {
  const { t } = useTranslation();
  const currentUser = getCurrentUser();

  const challenge = mockProofChallenges.find((c) => c.id === challengeId);

  if (!challenge) {
    return (
      <div className="container mx-auto p-6">
        <p>挑战不存在</p>
      </div>
    );
  }

  // 获取同世界的所有挑战
  const worldChallenges = mockProofChallenges
    .filter((c) => c.worldId === challenge.worldId)
    .sort((a, b) => a.level - b.level);

  const currentIndex = worldChallenges.findIndex((c) => c.id === challengeId);
  const hasPrevious = currentIndex > 0;
  const hasNext = currentIndex < worldChallenges.length - 1;

  const handleComplete = (code: string, hintsUsed: number, attempts: number, timeSpent: number) => {
    // 保存完成记录（实际应该调用API）
    console.log('Challenge completed:', {
      challengeId,
      code,
      hintsUsed,
      attempts,
      timeSpent,
    });

    // 计算星级
    let stars = 1;
    if (hintsUsed === 0 && attempts <= 3) stars = 3;
    else if (hintsUsed <= 2 && attempts <= 5) stars = 2;

    toast.success(`获得 ${stars} 颗星！`, {
      description: '你的进度已保存',
    });
  };

  const handlePrevious = () => {
    if (hasPrevious) {
      onNavigate(`/proof-challenge/${worldChallenges[currentIndex - 1].id}`);
    }
  };

  const handleNext = () => {
    if (hasNext) {
      onNavigate(`/proof-challenge/${worldChallenges[currentIndex + 1].id}`);
    } else {
      // 完成所有关卡，返回世界页面
      toast.success('恭喜完成所有关卡！');
      onNavigate(`/proof-worlds/${challenge.worldId}`);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="container mx-auto p-6">
        {/* 头部导航 */}
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => onNavigate(`/proof-worlds/${challenge.worldId}`)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            返回关卡列表
          </Button>
        </div>

        {/* 游戏界面 */}
        <ProofChallengeGame
          challenge={challenge}
          onComplete={handleComplete}
          onPrevious={handlePrevious}
          onNext={handleNext}
          hasPrevious={hasPrevious}
          hasNext={hasNext}
        />
      </div>
    </div>
  );
}
