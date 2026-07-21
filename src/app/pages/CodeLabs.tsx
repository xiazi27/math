// 代码实训页面

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Code, Play, GitBranch, CheckCircle2, XCircle, Clock, Plus, Users, User } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { EmptyState } from '../components/EmptyState';
import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import type { CodeLab, CodeLabRun, UserRole } from '../lib/types';

interface CodeLabsProps {
  labs: CodeLab[];
  runs: CodeLabRun[];
  userRole: UserRole;
  onViewLab: (labId: string) => void;
  onCreateLab?: () => void;
}

export function CodeLabs({ labs, runs, userRole, onViewLab, onCreateLab }: CodeLabsProps) {
  const { t } = useTranslation();
  const [selectedLab, setSelectedLab] = useState<string | null>(null);

  const selectedLabData = selectedLab ? labs.find((lab) => lab.id === selectedLab) : null;
  const labRuns = selectedLab ? runs.filter((run) => run.labId === selectedLab) : [];
  const currentUserRuns = userRole === 'student' 
    ? labRuns.filter(run => run.userId === 'u1') // 假设当前学生ID为u1
    : labRuns;

  if (selectedLabData) {
    return (
      <div className="space-y-6">
        <div>
          <Button variant="ghost" onClick={() => setSelectedLab(null)} className="mb-4">
            <span className="hidden sm:inline">← 返回任务列表</span>
            <span className="sm:hidden">← 返回</span>
          </Button>
          <h1 className="mb-2">{selectedLabData.title}</h1>
          <p className="text-muted-foreground">{selectedLabData.description}</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>任务描述</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="text-sm mb-2">学习目标</h4>
                  <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                    <li>掌握基本的数值计算方法</li>
                    <li>理解算法的时间复杂度</li>
                    <li>学会编写单元测试</li>
                  </ul>
                </div>

                <div>
                  <h4 className="text-sm mb-2">仓库地址</h4>
                  <div className="flex items-center gap-2 overflow-x-auto">
                    <GitBranch className="h-4 w-4 text-muted-foreground shrink-0" />
                    <code className="text-sm bg-muted px-2 py-1 rounded">
                      {selectedLabData.gitUrl}
                    </code>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    克隆仓库并按照 README.md 中的说明完成任务
                  </p>
                </div>

                <div>
                  <h4 className="text-sm mb-2">评分标准</h4>
                  <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                    <li>代码正确性：60%</li>
                    <li>代码风格：20%</li>
                    <li>文档完整性：20%</li>
                  </ul>
                </div>

                <Alert>
                  <AlertTitle>{t("proofWorlds.hints")}</AlertTitle>
                  <AlertDescription>
                    完成代码后，提交到 main 分支将自动触发工作流运行
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>

            {/* 学生查看自己的运行历史 */}
            {userRole === 'student' ? (
              <Card>
                <CardHeader>
                  <CardTitle>我的运行历史</CardTitle>
                  <CardDescription>最近的工作流执行记录</CardDescription>
                </CardHeader>
                <CardContent>
                  {currentUserRuns.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      还没有运行记录
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {currentUserRuns.map((run) => (
                        <div key={run.id} className="p-3 rounded-lg border space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              {run.status === 'success' && (
                                <CheckCircle2 className="h-5 w-5 text-green-600" />
                              )}
                              {run.status === 'failed' && (
                                <XCircle className="h-5 w-5 text-red-600" />
                              )}
                              {run.status === 'running' && (
                                <Clock className="h-5 w-5 text-yellow-600 animate-spin" />
                              )}
                              {run.status === 'pending' && (
                                <Clock className="h-5 w-5 text-muted-foreground" />
                              )}
                              <div>
                                <p className="text-sm">
                                  {run.status === 'success' && '运行成功'}
                                  {run.status === 'failed' && '运行失败'}
                                  {run.status === 'running' && t('codeLabs.status.running')}
                                  {run.status === 'pending' && t('codeLabs.status.pending')}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {new Date(run.createdAt).toLocaleString('zh-CN')}
                                </p>
                              </div>
                            </div>
                            <Badge
                              variant={
                                run.status === 'success'
                                  ? 'default'
                                  : run.status === 'failed'
                                  ? 'destructive'
                                  : 'secondary'
                              }
                            >
                              {run.testsPassed}/{run.testsTotal} 通过
                            </Badge>
                          </div>
                          {run.logs && (
                            <div className="text-xs bg-muted p-2 rounded font-mono overflow-x-auto">
                              <pre className="whitespace-pre-wrap">{run.logs}</pre>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              /* 教师查看所有学生的提交记录 */
              <Card>
                <CardHeader>
                  <CardTitle>学生提交记录</CardTitle>
                  <CardDescription>查看所有学生的工作流执行记录</CardDescription>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="all">
                    <TabsList className="mb-4 grid w-full grid-cols-3">
                      <TabsTrigger value="all" className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        <span className="hidden sm:inline">{t("exercises.all")}</span>
                      </TabsTrigger>
                      <TabsTrigger value="success" className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        <span className="hidden sm:inline">{t("codeLabs.status.success")}</span>
                      </TabsTrigger>
                      <TabsTrigger value="failed" className="flex items-center gap-2">
                        <XCircle className="h-4 w-4" />
                        <span className="hidden sm:inline">{t("codeLabs.status.failed")}</span>
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="all">
                      {labRuns.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                          还没有学生提交记录
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>{t("auth.student")}</TableHead>
                                <TableHead>状态</TableHead>
                                <TableHead>{t("codeLabs.testsPassed")}</TableHead>
                                <TableHead className="hidden md:table-cell">{t("codeLabs.executionTime")}</TableHead>
                                <TableHead>提交时间</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {labRuns.map((run) => (
                                <TableRow key={run.id}>
                                  <TableCell>
                                    <div className="flex items-center gap-2">
                                      <User className="h-4 w-4 text-muted-foreground" />
                                      {run.userName || '未知'}
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <Badge
                                      variant={
                                        run.status === 'success'
                                          ? 'default'
                                          : run.status === 'failed'
                                          ? 'destructive'
                                          : 'secondary'
                                      }
                                    >
                                      {run.status === 'success' && t('codeLabs.status.success')}
                                      {run.status === 'failed' && t('codeLabs.status.failed')}
                                      {run.status === 'running' && t('codeLabs.status.running')}
                                      {run.status === 'pending' && t('codeLabs.status.pending')}
                                    </Badge>
                                  </TableCell>
                                  <TableCell>
                                    <span className={run.testsPassed === run.testsTotal ? 'text-green-600' : 'text-red-600'}>
                                      {run.testsPassed}/{run.testsTotal}
                                    </span>
                                  </TableCell>
                                  <TableCell className="hidden md:table-cell text-muted-foreground">
                                    {run.executionTime}ms
                                  </TableCell>
                                  <TableCell className="text-sm text-muted-foreground">
                                    {new Date(run.createdAt).toLocaleString('zh-CN', {
                                      month: 'numeric',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="success">
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>{t("auth.student")}</TableHead>
                              <TableHead>{t("codeLabs.testsPassed")}</TableHead>
                              <TableHead className="hidden md:table-cell">{t("codeLabs.executionTime")}</TableHead>
                              <TableHead>提交时间</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {labRuns.filter((run) => run.status === 'success').length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                                  暂无成功记录
                                </TableCell>
                              </TableRow>
                            ) : (
                              labRuns.filter((run) => run.status === 'success').map((run) => (
                                <TableRow key={run.id}>
                                  <TableCell>
                                    <div className="flex items-center gap-2">
                                      <User className="h-4 w-4 text-muted-foreground" />
                                      {run.userName || '未知'}
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <span className="text-green-600">
                                      {run.testsPassed}/{run.testsTotal}
                                    </span>
                                  </TableCell>
                                  <TableCell className="hidden md:table-cell text-muted-foreground">
                                    {run.executionTime}ms
                                  </TableCell>
                                  <TableCell className="text-sm text-muted-foreground">
                                    {new Date(run.createdAt).toLocaleString('zh-CN', {
                                      month: 'numeric',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </div>
                    </TabsContent>

                    <TabsContent value="failed">
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>{t("auth.student")}</TableHead>
                              <TableHead>{t("codeLabs.testsPassed")}</TableHead>
                              <TableHead className="hidden md:table-cell">{t("codeLabs.executionTime")}</TableHead>
                              <TableHead>提交时间</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {labRuns.filter((run) => run.status === 'failed').length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                                  暂无失败记录
                                </TableCell>
                              </TableRow>
                            ) : (
                              labRuns.filter((run) => run.status === 'failed').map((run) => (
                                <TableRow key={run.id}>
                                  <TableCell>
                                    <div className="flex items-center gap-2">
                                      <User className="h-4 w-4 text-muted-foreground" />
                                      {run.userName || '未知'}
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <span className="text-red-600">
                                      {run.testsPassed}/{run.testsTotal}
                                    </span>
                                  </TableCell>
                                  <TableCell className="hidden md:table-cell text-muted-foreground">
                                    {run.executionTime}ms
                                  </TableCell>
                                  <TableCell className="text-sm text-muted-foreground">
                                    {new Date(run.createdAt).toLocaleString('zh-CN', {
                                      month: 'numeric',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>快速操作</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button className="w-full" disabled>
                  <Play className="mr-2 h-4 w-4" />
                  启动工作流（占位）
                </Button>
                <Button variant="outline" className="w-full" disabled>
                  <GitBranch className="mr-2 h-4 w-4" />
                  查看仓库（占位）
                </Button>
                <p className="text-xs text-muted-foreground mt-4">
                  这些功能在原型中为占位按钮，实际应用中将连接到 CI/CD 系统
                </p>
              </CardContent>
            </Card>

            {userRole === 'teacher' && (
              <Card>
                <CardHeader>
                  <CardTitle>统计信息</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <div className="text-sm text-muted-foreground">总提交次数</div>
                    <div className="text-2xl">{labRuns.length}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">成功率</div>
                    <div className="text-2xl text-green-600">
                      {labRuns.length > 0
                        ? Math.round(
                            (labRuns.filter((r) => r.status === 'success').length /
                              labRuns.length) *
                              100
                          )
                        : 0}
                      %
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">参与学生</div>
                    <div className="text-2xl">
                      {new Set(labRuns.map((r) => r.userId)).size}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl mb-2">{t("codeLabs.title")}</h1>
          <p className="text-muted-foreground">动手实践编程练习</p>
        </div>
        {(userRole === 'teacher' || userRole === 'admin') && (
          <Button onClick={onCreateLab} className="self-start">
            <Plus className="mr-2 h-4 w-4" />
            创建任务
          </Button>
        )}
      </div>

      {labs.length === 0 ? (
        <EmptyState
          icon={Code}
          title={t("codeLabs.noLabs")}
          description={t("codeLabs.noLabsHint")}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {labs.map((lab) => {
            const labRunsList = runs.filter((run) => run.labId === lab.id);
            const lastRun = labRunsList[0];

            return (
              <Card
                key={lab.id}
                className="cursor-pointer hover:shadow-md transition-all flex flex-col"
                onClick={() => setSelectedLab(lab.id)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg">{lab.title}</CardTitle>
                    <Badge variant={lab.status === 'published' ? 'default' : 'secondary'}>
                      {lab.status === 'published' ? t('exams.status.published') : t('common.draft')}
                    </Badge>
                  </div>
                  <CardDescription className="line-clamp-2">
                    {lab.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col justify-end">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <GitBranch className="h-4 w-4" />
                      <span className="truncate">{lab.gitUrl.replace('https://github.com/', '')}</span>
                    </div>

                    {lastRun && (
                      <div className="flex items-center gap-2 text-sm">
                        {lastRun.status === 'success' && (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-green-600" />
                            <span className="text-green-600">最近一次成功</span>
                          </>
                        )}
                        {lastRun.status === 'failed' && (
                          <>
                            <XCircle className="h-4 w-4 text-red-600" />
                            <span className="text-red-600">最近一次失败</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}</div>
      )}
    </div>
  );
}