// 证明挑战管理页面 - 教师/管理员使用

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Edit, Trash2, Eye } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';
import { mockProofWorlds, mockProofChallenges } from '../lib/lean-mock-data';
import { toast } from 'sonner';

export default function ProofManagement() {
  const { t } = useTranslation();
  const [worlds] = useState(mockProofWorlds);
  const [challenges] = useState(mockProofChallenges);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{
    type: 'world' | 'challenge';
    id: string;
    name: string;
  } | null>(null);

  const handleDeleteWorld = (worldId: string, worldName: string) => {
    setItemToDelete({ type: 'world', id: worldId, name: worldName });
    setDeleteDialogOpen(true);
  };

  const handleDeleteChallenge = (challengeId: string, challengeName: string) => {
    setItemToDelete({ type: 'challenge', id: challengeId, name: challengeName });
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (!itemToDelete) return;

    // 实际应该调用API删除
    console.log('Delete:', itemToDelete);
    toast.success(
      itemToDelete.type === 'world' ? '世界已删除' : '挑战已删除'
    );

    setDeleteDialogOpen(false);
    setItemToDelete(null);
  };

  const difficultyColors = {
    beginner: 'bg-green-500/10 text-green-700',
    intermediate: 'bg-blue-500/10 text-blue-700',
    advanced: 'bg-purple-500/10 text-purple-700',
    expert: 'bg-red-500/10 text-red-700',
  };

  const difficultyLabels = {
    beginner: t('proofWorlds.beginner'),
    intermediate: t('proofWorlds.intermediate'),
    advanced: t('proofWorlds.advanced'),
    expert: t('proofWorlds.expert'),
  };

  return (
    <div className="space-y-6">
      {/* 头部 */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl mb-2">证明挑战管理</h1>
          <p className="text-muted-foreground">
            创建和管理Lean证明世界和挑战
          </p>
        </div>
      </div>

      <Tabs defaultValue="worlds" className="space-y-6">
        <TabsList>
          <TabsTrigger value="worlds">{t("proofWorlds.title")}</TabsTrigger>
          <TabsTrigger value="challenges">证明挑战</TabsTrigger>
        </TabsList>

        {/* 世界管理 */}
        <TabsContent value="worlds">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{t("proofWorlds.title")}</CardTitle>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  创建世界
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>顺序</TableHead>
                    <TableHead>名称</TableHead>
                    <TableHead>难度</TableHead>
                    <TableHead>关卡数</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead>前置世界</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {worlds
                    .sort((a, b) => a.order - b.order)
                    .map((world) => (
                      <TableRow key={world.id}>
                        <TableCell>{world.order}</TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{world.title}</div>
                            <div className="text-sm text-muted-foreground line-clamp-1">
                              {world.description}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="secondary"
                            className={difficultyColors[world.difficulty]}
                          >
                            {difficultyLabels[world.difficulty]}
                          </Badge>
                        </TableCell>
                        <TableCell>{world.totalLevels}</TableCell>
                        <TableCell>
                          <Badge variant={world.status === 'published' ? 'default' : 'secondary'}>
                            {world.status === 'published' ? t('exams.status.published') : t('common.draft')}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {world.prerequisites.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {world.prerequisites.map((prereqId) => {
                                const prereq = worlds.find((w) => w.id === prereqId);
                                return prereq ? (
                                  <Badge key={prereqId} variant="outline" className="text-xs">
                                    {prereq.title}
                                  </Badge>
                                ) : null;
                              })}
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-sm">无</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteWorld(world.id, world.title)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 挑战管理 */}
        <TabsContent value="challenges">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>证明挑战</CardTitle>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  创建挑战
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>世界</TableHead>
                    <TableHead>{t("proofWorlds.levels")}</TableHead>
                    <TableHead>标题</TableHead>
                    <TableHead>可用策略</TableHead>
                    <TableHead>新策略</TableHead>
                    <TableHead>提示数</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {challenges
                    .sort((a, b) => {
                      if (a.worldId !== b.worldId) {
                        return a.worldId.localeCompare(b.worldId);
                      }
                      return a.level - b.level;
                    })
                    .map((challenge) => {
                      const world = worlds.find((w) => w.id === challenge.worldId);
                      return (
                        <TableRow key={challenge.id}>
                          <TableCell>
                            <Badge variant="outline">{world?.title || '未知'}</Badge>
                          </TableCell>
                          <TableCell>{challenge.level}</TableCell>
                          <TableCell>
                            <div>
                              <div className="font-medium">{challenge.title}</div>
                              <div className="text-sm text-muted-foreground line-clamp-1">
                                {challenge.description}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">{challenge.availableTactics.length}</div>
                          </TableCell>
                          <TableCell>
                            {challenge.newTactics && challenge.newTactics.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {challenge.newTactics.map((tactic) => (
                                  <Badge key={tactic} variant="secondary" className="text-xs">
                                    {tactic}
                                  </Badge>
                                ))}
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-sm">-</span>
                            )}
                          </TableCell>
                          <TableCell>{challenge.hints.length}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button variant="ghost" size="sm">
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="sm">
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  handleDeleteChallenge(challenge.id, challenge.title)
                                }
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 删除确认对话框 */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              你确定要删除
              {itemToDelete?.type === 'world' ? '世界' : '挑战'} "
              {itemToDelete?.name}" 吗？此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>{t("common.delete")}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}