// 试卷统计组件

import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { calculateTotalPoints } from '../../lib/exam-utils';

interface ExamStatsProps {
  questionCount: number;
  totalPoints: number;
  status: 'draft' | 'published' | 'archived';
}

export function ExamStats({ questionCount, totalPoints, status }: ExamStatsProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>试卷统计</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <div className="text-sm text-muted-foreground">题目数量</div>
          <div className="text-2xl">{questionCount}</div>
        </div>
        <Separator />
        <div>
          <div className="text-sm text-muted-foreground">总分</div>
          <div className="text-2xl">{totalPoints}</div>
        </div>
        <Separator />
        <div>
          <div className="text-sm text-muted-foreground">状态</div>
          <Badge variant={status === 'published' ? 'default' : 'secondary'}>
            {status === 'published' ? '已发布' : '草稿'}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}
