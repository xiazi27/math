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
    const csvContent = `${t('classes.csvHeaderBasic')}\n2024001,张三,zhangsan@example.com\n2024002,李四,lisi@example.com`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${t('classes.importTemplateFilename')}.csv`;
    link.click();
  };

  // 导出当前成员列表
  const handleExportMembers = () => {
    const csvHeader = `${t('classes.csvHeaderFull')}\n`;
    const csvRows = members.map((m) =>
      `${m.studentNumber || ''},${m.userName || ''},${m.userEmail || ''},${new Date(m.joinedAt).toLocaleDateString('zh-CN')},${m.status === 'active' ? t('classes.active') : t('classes.inactive')}`
    ).join('\n');
    const csvContent = csvHeader + csvRows;

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${classInfo.name}_${t('classes.memberList')}.csv`;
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
        toast.info(t('classes.fileEmptyOrInvalid'));
        return;
      }
      toast.success(t('classes.importSuccess', { count: parsed.length, name: parsed[0].name }));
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
          {t('classes.backToClassList')}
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
            <CardTitle className="text-sm">{t('classes.studentCountTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl">{classInfo.studentCount}</div>
            <p className="text-xs text-muted-foreground">
              {t('classes.activeCount')}: {members.filter((m) => m.status === 'active').length}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">{t('classes.linkedCourse')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-base truncate">{classInfo.courseName || t('classes.notLinked')}</div>
            <p className="text-xs text-muted-foreground">{t('classes.semesterLabel')}{classInfo.semester}</p>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2 lg:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm">{t('classes.teacherTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-base truncate">{classInfo.teacherName || t('classes.notAssigned')}</div>
            <p className="text-xs text-muted-foreground">
              {t('classes.createdAt')} {new Date(classInfo.createdAt).toLocaleDateString('zh-CN')}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 操作栏 */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <CardTitle>{t('classes.members')}</CardTitle>
              <CardDescription>{t('classes.memberManagementDescription')}</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={handleExportTemplate}>
                <Download className="mr-2 h-4 w-4" />
                {t('classes.downloadTemplate')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={onImportMembers || (() => document.getElementById('member-import-input')?.click())}
              >
                <Upload className="mr-2 h-4 w-4" />
                {t('classes.importMembers')}
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportMembers}>
                <Download className="mr-2 h-4 w-4" />
                {t('classes.exportMemberList')}
              </Button>
              {onAddMember && (
                <Button size="sm" onClick={onAddMember}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  {t('classes.addMember')}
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
              placeholder={t('classes.searchMembersPlaceholder')}
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* 成员列表 */}
          {filteredMembers.length === 0 ? (
            <EmptyState
              icon={UserPlus}
              title={searchQuery ? t('classes.noMatchMember') : t('classes.noMembers')}
              description={searchQuery ? t('classes.tryOtherKeywords') : t('classes.addStudentHint')}
            />
          ) : (
            <>
              {/* 桌面端表格视图 */}
              <div className="hidden md:block rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('classes.studentNumber')}</TableHead>
                      <TableHead>{t('classes.name')}</TableHead>
                      <TableHead>{t('classes.email')}</TableHead>
                      <TableHead>{t('classes.joinTime')}</TableHead>
                      <TableHead>{t('classes.status')}</TableHead>
                      <TableHead className="text-right">{t('classes.actions')}</TableHead>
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
                          {member.userName || t('classes.unknown')}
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
                            {member.status === 'active' ? t('classes.active') : t('classes.inactive')}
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
                            <div className="font-medium">{member.userName || t('classes.unknown')}</div>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                              <Hash className="h-3 w-3" />
                              {member.studentNumber || '-'}
                            </div>
                          </div>
                          <Badge variant={member.status === 'active' ? 'default' : 'secondary'}>
                            {member.status === 'active' ? t('classes.active') : t('classes.inactive')}
                          </Badge>
                        </div>

                        {/* 邮箱 */}
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Mail className="h-3 w-3 shrink-0" />
                          <span className="truncate">{member.userEmail || '-'}</span>
                        </div>

                        {/* 加入时间 */}
                        <div className="text-xs text-muted-foreground">
                          {t('classes.joinTime')}：{new Date(member.joinedAt).toLocaleDateString('zh-CN')}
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
                            {t('classes.view')}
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
                              {t('classes.remove')}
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
            <DialogTitle>{t('classes.removeMember')}</DialogTitle>
            <DialogDescription>
              {t('classes.removeMemberConfirm', { name: selectedMember?.userName })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRemoveDialog(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="destructive" onClick={handleRemoveMember}>
              {t('classes.confirmRemove')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
