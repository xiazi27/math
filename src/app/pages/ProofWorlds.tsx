// 证明世界列表页面 - 游戏化的Lean学习路径

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
            <h1 className="text-3xl mb-2">{t("proofWorlds.title")}</h1>
            <p className="text-muted-foreground">
              通过游戏化的方式学习Lean 4定理证明
            </p>
          </div>
          {currentUser?.role !== 'student' && (
            <Button onClick={() => onNavigate('/proof-management')} className="self-start">
              管理证明挑战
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
                <div className="text-sm text-muted-foreground">关卡完成</div>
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
                <div className="text-sm text-muted-foreground">获得星星</div>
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
                <div className="text-sm text-muted-foreground">进行中世界</div>
              </div>
            </div>
          </div>
        </div>

        {/* 过滤器 */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">难度筛选</span>
          </div>
          <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部难度</SelectItem>
              <SelectItem value="beginner">{t("proofWorlds.beginner")}</SelectItem>
              <SelectItem value="intermediate">{t("proofWorlds.intermediate")}</SelectItem>
              <SelectItem value="advanced">{t("proofWorlds.advanced")}</SelectItem>
              <SelectItem value="expert">{t("proofWorlds.expert")}</SelectItem>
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
            <p>没有找到符合条件的世界</p>
          </div>
        )}
      </div>

      {/* 底部说明 */}
      <div className="mt-12 p-6 bg-muted/50 rounded-lg">
        <h3 className="mb-3">关于证明世界</h3>
        <div className="space-y-2 text-sm text-muted-foreground">
          <p>
            • <strong>游戏化学习</strong>：通过关卡系统循序渐进地学习Lean 4定理证明
          </p>
          <p>
            • <strong>即时反馈</strong>：每个证明都会被Lean类型检查器验证
          </p>
          <p>
            • <strong>渐进式提示</strong>：遇到困难时可以查看分步提示
          </p>
          <p>
            • <strong>星级评分</strong>：根据提示使用次数和尝试次数获得星级
          </p>
        </div>
      </div>
    </div>
  );
}