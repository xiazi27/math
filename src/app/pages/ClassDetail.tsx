// 班级详情页面 - 成员管理

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Search,
  Mail,
  Hash,
  Download,
  Upload,
  UserPlus,
  UserMinus,
  Eye,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '../components/ui/dialog';
import { EmptyState } from '../components/EmptyState';
import { toast } from 'sonner';
import type { Class, ClassMember, User } from '../lib/types';

interface ClassDetailProps {
  classInfo: Class;
  members: ClassMember[];
  onBack: () => void;
  onViewMember: (userId: string) => void;
  onImportMembers?: () => void;
  onExportMembers?: () => void;
  onAddMember?: () => void;
  onRemoveMember?: (memberId: string) => void;
}

export function ClassDetail({
  classInfo,
  members,
  onBack,
  onViewMember,
  onImportMembers,
  onExportMembers,
  onAddMember,
  onRemoveMember,
}: ClassDetailProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);
  const [selectedMember, setSelectedMember] = useState<ClassMember | null>(null);

  // 过滤成员列表
  const filteredMembers = members.filter((member) => {
    const query = searchQuery.toLowerCase();
    return (
      member.userName?.toLowerCase().includes(query) ||
      member.userEmail?.toLowerCase().includes(query) ||
      member.studentNumber?.toLowerCase().includes(query)
    );
  });

  const handleRemoveMember = () => {
    if (selectedMember && onRemoveMember) {
      onRemoveMember(selectedMember.id);
      setShowRemoveDialog(false);
      setSelectedMember(null);
    }
  };

  // 导出为CSV模板
  const handleExportTemplate = () => {
    const csvContent = `学号,姓名,邮箱\n2024001,张三,zhangsan@example.com\n2024002,李四,lisi@example.com`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `班级成员导入模板.csv`;
    link.click();
  };

  // 导出当前成员列表
  const handleExportMembers = () => {
    const csvHeader = '学号,姓名,邮箱,加入时间,状态\n';
    const csvRows = members.map((m) =>
      `${m.studentNumber || ''},${m.userName || ''},${m.userEmail || ''},${new Date(m.joinedAt).toLocaleDateString('zh-CN')},${m.status === 'active' ? '活跃' : '非活跃'}`
    ).join('\n');
    const csvContent = csvHeader + csvRows;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${classInfo.name}_成员列表.csv`;
    link.click();

    if (onExportMembers) {
      onExportMembers();
    }
  };

  const parseCSV = (csvContent: string) => {
    const imported: { name: string; email: string; role: string }[] = [];
    csvContent.split('\n').forEach((line) => {
      const parts = line.split(',');
      if (parts.length >= 3) {
        imported.push({
          name: parts[0].trim(),
          email: parts[1].trim(),
          role: parts[2]?.trim() || 'student',
        });
      }
    });
    return imported;
  };

  // 处理CSV文件导入
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const parsed = parseCSV(text);
      if (parsed.length === 0) {
        toast.info('文件为空或格式不正确');
        return;
      }
      toast.success(`成功导入 ${parsed.length} 名成员（原型演示：${parsed[0].name} 等）`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Hidden file input for import */}
      <input
        type="file"
        accept=".csv"
        className="hidden"
        id="member-import-input"
        onChange={handleImportFile}
      />

      {/* Header */}
      <div>
        <Button variant="ghost" onClick={onBack} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          返回班级列表
        </Button>

        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl">{classInfo.name}</h1>
              <Badge variant="secondary">{classInfo.semester}</Badge>
            </div>
            <p className="text-muted-foreground">{classInfo.description}</p>
          </div>
        </div>
      </div>

      {/* 班级信息卡片 */}
      <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">学生人数</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{classInfo.studentCount}</div>
            <p className="text-xs text-muted-foreground">
              活跃: {members.filter((m) => m.status === 'active').length}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">关联课程</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-base truncate">{classInfo.courseName || '未关联'}</div>
            <p className="text-xs text-muted-foreground">{t("classes.semester")}：{classInfo.semester}</p>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2 lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">任课教师</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-base truncate">{classInfo.teacherName || '未分配'}</div>
            <p className="text-xs text-muted-foreground">
              创建于 {new Date(classInfo.createdAt).toLocaleDateString('zh-CN')}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 操作栏 */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle>{t("classes.members")}</CardTitle>
              <CardDescription>管理班级的学生名单</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={handleExportTemplate}>
                <Download className="mr-2 h-4 w-4" />
                下载模板
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onImportMembers || (() => document.getElementById('member-import-input')?.click())}
              >
                <Upload className="mr-2 h-4 w-4" />
                批量导入
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportMembers}>
                <Download className="mr-2 h-4 w-4" />
                导出名单
              </Button>
              {onAddMember && (
                <Button size="sm" onClick={onAddMember}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  添加成员
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* 搜索栏 */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="搜索姓名、邮箱、学号..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* 成员列表 */}
          {filteredMembers.length === 0 ? (
            <EmptyState
              icon={UserPlus}
              title={searchQuery ? '未找到匹配的成员' : t('classes.noMembers')}
              description={searchQuery ? '请尝试其他搜索词' : '添加学生到班级'}
            />
          ) : (
            <>
              {/* 桌面端表格视图 */}
              <div className="hidden md:block rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>学号</TableHead>
                      <TableHead>姓名</TableHead>
                      <TableHead>{t("auth.email")}</TableHead>
                      <TableHead>加入时间</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMembers.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Hash className="h-3 w-3 text-muted-foreground" />
                            {member.studentNumber || '-'}
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">
                          {member.userName || '未知'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Mail className="h-3 w-3 text-muted-foreground" />
                            <span className="text-sm text-muted-foreground">
                              {member.userEmail || '-'}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(member.joinedAt).toLocaleDateString('zh-CN')}
                        </TableCell>
                        <TableCell>
                          <Badge variant={member.status === 'active' ? 'default' : 'secondary'}>
                            {member.status === 'active' ? '活跃' : '非活跃'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onViewMember(member.userId)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {onRemoveMember && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedMember(member);
                                  setShowRemoveDialog(true);
                                }}
                              >
                                <UserMinus className="h-4 w-4 text-destructive" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* 移动端卡片视图 */}
              <div className="md:hidden space-y-3">
                {filteredMembers.map((member) => (
                  <Card key={member.id}>
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        {/* 头部：姓名和状态 */}
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="font-medium">{member.userName || '未知'}</div>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                              <Hash className="h-3 w-3" />
                              {member.studentNumber || '-'}
                            </div>
                          </div>
                          <Badge variant={member.status === 'active' ? 'default' : 'secondary'}>
                            {member.status === 'active' ? '活跃' : '非活跃'}
                          </Badge>
                        </div>

                        {/* 邮箱 */}
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Mail className="h-3 w-3 shrink-0" />
                          <span className="truncate">{member.userEmail || '-'}</span>
                        </div>

                        {/* 加入时间 */}
                        <div className="text-xs text-muted-foreground">
                          加入时间：{new Date(member.joinedAt).toLocaleDateString('zh-CN')}
                        </div>

                        {/* 操作按钮 */}
                        <div className="flex items-center gap-2 pt-2 border-t">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={() => onViewMember(member.userId)}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            查看
                          </Button>
                          {onRemoveMember && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1"
                              onClick={() => {
                                setSelectedMember(member);
                                setShowRemoveDialog(true);
                              }}
                            >
                              <UserMinus className="mr-2 h-4 w-4 text-destructive" />
                              移除
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* 移除成员确认对话框 */}
      <Dialog open={showRemoveDialog} onOpenChange={setShowRemoveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("classes.removeMember")}</DialogTitle>
            <DialogDescription>
              确定要将 {selectedMember?.userName} 从班级中移除吗？此操作不会删除用户账号。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRemoveDialog(false)}>
              取消
            </Button>
            <Button variant="destructive" onClick={handleRemoveMember}>
              确认移除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}