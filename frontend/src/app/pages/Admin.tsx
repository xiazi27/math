// 管理后台页面

import { useTranslation } from 'react-i18next';
import { Users, BookOpen, Database, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import type { User, Course, IndexStatus } from '../lib/types';

interface AdminProps {
  users: User[];
  courses: Course[];
  indexStatus: IndexStatus[];
  onRefreshIndex: (type: 'notes' | 'lectures') => void;
}

export function Admin({ users, courses, indexStatus, onRefreshIndex }: AdminProps) {
  const { t } = useTranslation();

  const roleLabels: Record<string, string> = {
    student: t('auth.student'),
    teacher: t('auth.teacher'),
    admin: t('auth.admin'),
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl mb-2">{t('admin.title')}</h1>
        <p className="text-muted-foreground">{t('admin.description')}</p>
      </div>

      <Tabs defaultValue="users" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="users" className="text-xs sm:text-sm">
            <Users className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">{t('admin.userManagement')}</span>
            <span className="sm:hidden">{t('admin.userShort')}</span>
          </TabsTrigger>
          <TabsTrigger value="courses" className="text-xs sm:text-sm">
            <BookOpen className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">{t('admin.courseManagement')}</span>
            <span className="sm:hidden">{t('admin.courseShort')}</span>
          </TabsTrigger>
          <TabsTrigger value="index" className="text-xs sm:text-sm">
            <Database className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">{t('admin.searchManagement')}</span>
            <span className="sm:hidden">{t('admin.searchShort')}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle>{t('admin.userList')}</CardTitle>
              <CardDescription>{t('admin.userListDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('common.username')}</TableHead>
                      <TableHead className="hidden sm:table-cell">{t('common.email')}</TableHead>
                      <TableHead>{t('common.role')}</TableHead>
                      <TableHead className="hidden md:table-cell">{t('common.createdAt')}</TableHead>
                      <TableHead>{t('common.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>{user.username}</TableCell>
                      <TableCell className="hidden sm:table-cell">{user.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{roleLabels[user.role]}</Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                        {formatDate(user.createdAt)}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" disabled>
                          {t('common.edit')}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="courses">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <CardTitle>{t('admin.courseList')}</CardTitle>
                  <CardDescription>{t('admin.courseListDesc')}</CardDescription>
                </div>
                <Button disabled className="self-start">{t('admin.createCourse')}</Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('common.courseName')}</TableHead>
                      <TableHead className="hidden sm:table-cell">{t('common.teacher')}</TableHead>
                      <TableHead className="hidden md:table-cell">{t('common.students')}</TableHead>
                      <TableHead className="hidden md:table-cell">{t('common.chapters')}</TableHead>
                      <TableHead className="hidden lg:table-cell">{t('common.createdAt')}</TableHead>
                      <TableHead>{t('common.actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {courses.map((course) => (
                      <TableRow key={course.id}>
                        <TableCell>{course.title}</TableCell>
                        <TableCell className="hidden sm:table-cell">{course.instructor}</TableCell>
                        <TableCell className="hidden md:table-cell">{course.enrolledStudents}</TableCell>
                        <TableCell className="hidden md:table-cell">{course.totalChapters}</TableCell>
                        <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                          {formatDate(course.createdAt)}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm" disabled>
                              {t('common.edit')}
                            </Button>
                            <Button variant="ghost" size="sm" disabled className="hidden sm:flex">
                              {t('common.delete')}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="index">
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>{t('admin.ragIndexStatus')}</CardTitle>
                <CardDescription>
                  {t('admin.ragDesc')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {indexStatus.map((status) => (
                  <div
                    key={status.id}
                    className="flex items-center justify-between p-4 rounded-lg border"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h4 className="text-sm">
                          {status.type === 'notes' ? t('admin.notesIndex') : t('admin.lectureIndex')}
                        </h4>
                        <Badge
                          variant={
                            status.status === 'ready'
                              ? 'default'
                              : status.status === 'indexing'
                              ? 'secondary'
                              : 'destructive'
                          }
                        >
                          {status.status === 'ready' && t('admin.ready')}
                          {status.status === 'indexing' && t('admin.indexing')}
                          {status.status === 'error' && t('admin.errorStatus')}
                        </Badge>
                      </div>
                      <div className="mt-2 flex items-center gap-4 text-sm text-muted-foreground">
                        <span>{t('admin.documentCount')}{status.documentCount}</span>
                        <span>{t('admin.lastIndexed')}{formatDate(status.lastIndexed)}</span>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onRefreshIndex(status.type)}
                      disabled={status.status === 'indexing'}
                    >
                      <RefreshCw
                        className={`mr-2 h-4 w-4 ${
                          status.status === 'indexing' ? 'animate-spin' : ''
                        }`}
                      />
                      {t('admin.rebuildIndex')}
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t('admin.indexConfig')}</CardTitle>
                <CardDescription>{t('admin.indexConfigDesc')}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-sm">{t('admin.vectorDimension')}</label>
                      <div className="text-2xl">1536</div>
                      <p className="text-xs text-muted-foreground">
                        OpenAI text-embedding-ada-002
                      </p>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm">{t('admin.searchLimit')}</label>
                      <div className="text-2xl">5</div>
                      <p className="text-xs text-muted-foreground">
                        {t('admin.searchLimitDesc')}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t">
                    <p className="text-xs text-muted-foreground">
                      {t('admin.prototypeNote')}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
