// 证明世界卡片组件

import { Lock, Star, Clock, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import type { ProofWorld, ProofWorldProgress } from '../../lib/types';
import * as Icons from 'lucide-react';

interface ProofWorldCardProps {
  world: ProofWorld;
  progress?: ProofWorldProgress;
  isLocked: boolean;
  onClick: () => void;
}

const difficultyColors = {
  beginner: 'bg-green-500/10 text-green-700 dark:text-green-400',
  intermediate: 'bg-blue-500/10 text-blue-700 dark:text-blue-400',
  advanced: 'bg-purple-500/10 text-purple-700 dark:text-purple-400',
  expert: 'bg-red-500/10 text-red-700 dark:text-red-400',
};

export function ProofWorldCard({ world, progress, isLocked, onClick }: ProofWorldCardProps) {
  const { t } = useTranslation();

  const difficultyLabels = {
    beginner: t('proofWorlds.beginner'),
    intermediate: t('proofWorlds.intermediate'),
    advanced: t('proofWorlds.advanced'),
    expert: t('proofWorlds.expert'),
  };
  const IconComponent = (Icons as any)[world.icon] || Icons.Hash;
  const completionPercent = progress
    ? Math.round((progress.completedLevels / progress.totalLevels) * 100)
    : 0;

  return (
    <Card
      className={`hover:shadow-lg transition-all cursor-pointer ${
        isLocked ? 'opacity-60' : ''
      }`}
      onClick={isLocked ? undefined : onClick}
    >
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <IconComponent className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <CardTitle className="text-lg flex items-center gap-2">
                {world.title}
                {isLocked && <Lock className="h-4 w-4 text-muted-foreground" />}
              </CardTitle>
              <CardDescription className="mt-1">{world.description}</CardDescription>
            </div>
          </div>
          <Badge className={difficultyColors[world.difficulty]} variant="secondary">
            {difficultyLabels[world.difficulty]}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* 进度条 */}
        {progress && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">关卡进度</span>
              <span>
                {progress.completedLevels} / {progress.totalLevels}
              </span>
            </div>
            <Progress value={completionPercent} className="h-2" />
          </div>
        )}

        {/* 统计信息 */}
        <div className="grid grid-cols-3 gap-4 text-center text-sm pt-3 border-t">
          <div>
            <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
              <TrendingUp className="h-3 w-3" />
            </div>
            <div>{world.totalLevels} 关</div>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
              <Clock className="h-3 w-3" />
            </div>
            <div>{world.estimatedMinutes}分钟</div>
          </div>
          <div>
            <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
              <Star className="h-3 w-3" />
            </div>
            <div>{progress?.stars || 0} ★</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
