// 认知诊断雷达图

import { useTranslation } from 'react-i18next';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import type { CognitiveDiagnosis } from '../../lib/types';

interface CognitiveRadarProps {
  diagnosis: CognitiveDiagnosis | null;
}

export function CognitiveRadar({ diagnosis }: CognitiveRadarProps) {
  const { t } = useTranslation();
  if (!diagnosis) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        暂无认知诊断数据
      </div>
    );
  }

  const data = Object.entries(diagnosis.knowledgePoints).map(([key, point]) => ({
    subject: point.name,
    mastery: point.mastery,
    fullMark: 100,
  }));

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} cx="50%" cy="50%" outerRadius="70%">
          <PolarGrid stroke="hsl(var(--border))" />
          <PolarAngleAxis
            dataKey="subject"
            tick={{ fill: 'hsl(var(--foreground))', fontSize: 12 }}
          />
          <PolarRadiusAxis
            angle={30}
            domain={[0, 100]}
            tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '8px',
            }}
            formatter={(value: number) => [`${value}%`, t('profile.masteryLevel')]}
          />
          <Radar
            name={t("profile.masteryLevel")}
            dataKey="mastery"
            stroke="#3B82F6"
            fill="#3B82F6"
            fillOpacity={0.3}
            strokeWidth={2}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
