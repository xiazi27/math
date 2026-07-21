// 证明世界列表页面 - 游戏化的Lean学习路径

import { useState } from 'react';
import { BookOpen, Trophy, TrendingUp, Filter } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { ProofWorldCard } from '../components/lean/ProofWorldCard';
import { mockProofWorlds, mockProofWorldProgress } from '../lib/lean-mock-data';
import { getCurrentUser } from '../lib/auth';
import { useTranslation } from 'react-i18next';

interface ProofWorldsProps {
  onNavigate: (path: string) => void;
}

export default function ProofWorlds({ onNavigate }: ProofWorldsProps) {
  const { t } = useTranslation();
  const currentUser = getCurrentUser();
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');

  // 获取用户进度
  const userProgress = mockProofWorldProgress.filter(
    (p) => p.userId === currentUser?.id
  );

  // 计算总进度
  const totalLevels = mockProofWorlds.reduce((sum, w) => sum + w.totalLevels, 0);
  const completedLevels = userProgress.reduce((sum, p) => sum + p.completedLevels, 0);
  const totalStars = userProgress.reduce((sum, p) => sum + p.stars, 0);

  // 过滤世界
  const filteredWorlds = mockProofWorlds.filter((world) => {
    if (difficultyFilter === 'all') return true;
    return world.difficulty === difficultyFilter;
  });

  // 检查世界是否解锁
  const isWorldUnlocked = (world: typeof mockProofWorlds[0]) => {
    if (world.prerequisites.length === 0) return true;

    // 检查所有前置世界是否完成
    return world.prerequisites.every((prereqId) => {
      const progress = userProgress.find((p) => p.worldId === prereqId);
      return progress && progress.completedLevels === progress.totalLevels;
    });
  };

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl mb-2">{t('proofWorlds.title')}</h1>
            <p className="text-muted-foreground">
              {t('proofWorlds.description')}
            </p>
          </div>
          {currentUser?.role !== 'student' && (
            <Button onClick={() => onNavigate('/proof-management')} className="self-start">
              {t('proofWorlds.manageChallenges')}
            </Button>
          )}
        </div>

        {/* 总体进度卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-card border rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <BookOpen className="h-5 w-5 text-primary" />
              </div>
              <div>
                <div className="text-2xl">
                  {completedLevels}/{totalLevels}
                </div>
                <div className="text-sm text-muted-foreground">{t('proofWorlds.levelsCompleted')}</div>
              </div>
            </div>
          </div>

          <div className="bg-card border rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-yellow-500/10 rounded-lg">
                <Trophy className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <div className="text-2xl">{totalStars}</div>
                <div className="text-sm text-muted-foreground">{t('proofWorlds.starsEarned')}</div>
              </div>
            </div>
          </div>

          <div className="bg-card border rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <div className="text-2xl">{userProgress.length}</div>
                <div className="text-sm text-muted-foreground">{t('proofWorlds.inProgressWorlds')}</div>
              </div>
            </div>
          </div>
        </div>

        {/* 过滤器 */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">{t('proofWorlds.difficultyFilter')}</span>
          </div>
          <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('proofWorlds.allDifficulties')}</SelectItem>
              <SelectItem value="beginner">{t('proofWorlds.beginner')}</SelectItem>
              <SelectItem value="intermediate">{t('proofWorlds.intermediate')}</SelectItem>
              <SelectItem value="advanced">{t('proofWorlds.advanced')}</SelectItem>
              <SelectItem value="expert">{t('proofWorlds.expert')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 世界列表 */}
      <div className="space-y-4">
        {filteredWorlds.map((world) => {
          const progress = userProgress.find((p) => p.worldId === world.id);
          const isLocked = !isWorldUnlocked(world);

          return (
            <ProofWorldCard
              key={world.id}
              world={world}
              progress={progress}
              isLocked={isLocked}
              onClick={() => onNavigate(`/proof-worlds/${world.id}`)}
            />
          );
        })}

        {filteredWorlds.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p>{t('proofWorlds.noWorldsFound')}</p>
          </div>
        )}
      </div>

      {/* 底部说明 */}
      <div className="mt-12 p-6 bg-muted/50 rounded-lg">
        <h3 className="mb-3">{t('proofWorlds.aboutProofWorlds')}</h3>
        <div className="space-y-2 text-sm text-muted-foreground">
          <p>
            {t('proofWorlds.featureGamified')}
          </p>
          <p>
            {t('proofWorlds.featureFeedback')}
          </p>
          <p>
            {t('proofWorlds.featureHints')}
          </p>
          <p>
            {t('proofWorlds.featureStars')}
          </p>
        </div>
      </div>
    </div>
  );
}