// 用户信息页面

import { User, Award, Trophy, Target, TrendingUp, Calendar, Mail } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { CognitiveRadar } from '../components/profile/CognitiveRadar';
import { useTranslation } from 'react-i18next';
import type {
  User as UserType,
  Badge as BadgeType,
  UserBadge,
  Achievement,
  CognitiveDiagnosis,
} from '../lib/types';

interface UserProfileProps {
  user: UserType;
  badges: BadgeType[];
  userBadges: UserBadge[];
  achievements: Achievement[];
  cognitiveDiagnosis: CognitiveDiagnosis[];
}

export function UserProfile({
  user,
  badges,
  userBadges,
  achievements,
  cognitiveDiagnosis,
}: UserProfileProps) {
  const { t } = useTranslation();

  // 获取用户已获得的徽章
  const earnedBadges = badges.filter((badge) =>
    userBadges.some((ub) => ub.badgeId === badge.id && ub.userId === user.id)
  );

  // 获取用户未获得的徽章
  const unearnedBadges = badges.filter(
    (badge) => !userBadges.some((ub) => ub.badgeId === badge.id && ub.userId === user.id)
  );

  // 计算总积分
  const totalPoints = achievements.reduce((sum, ach) => sum + ach.points, 0);

  // 徽章稀有度颜色
  const getRarityColor = (rarity: string) => {
    switch (rarity) {
      case 'common':
        return 'bg-gray-500';
      case 'rare':
        return 'bg-blue-500';
      case 'epic':
        return 'bg-purple-500';
      case 'legendary':
        return 'bg-amber-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getRarityLabel = (rarity: string) => {
    switch (rarity) {
      case 'common':
        return t('profile.common');
      case 'rare':
        return t('profile.rare');
      case 'epic':
        return t('profile.epic');
      case 'legendary':
        return t('profile.legendary');
      default:
        return t('profile.common');
    }
  };

  // 图标映射（从lucide-react）
  const getIconComponent = (iconName: string) => {
    const icons: { [key: string]: any } = {
      BookOpen: Award,
      Target: Target,
      Code: Trophy,
      Award: Award,
      Heart: Award,
    };
    return icons[iconName] || Award;
  };

  return (
    <div className="space-y-6">
      {/* 用户基本信息 */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start gap-6">
            <Avatar className="h-24 w-24">
              <AvatarFallback className="text-3xl">
                {user.username.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 space-y-4">
              <div>
                <h1 className="text-3xl mb-2">{user.username}</h1>
                <div className="flex items-center gap-4 text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Mail className="h-4 w-4" />
                    <span className="text-sm">{user.email}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span className="text-sm">
                      {t('profile.joinedAt', { date: new Date(user.createdAt).toLocaleDateString('zh-CN') })}
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 rounded-lg bg-muted">
                  <div className="text-2xl mb-1">{totalPoints}</div>
                  <div className="text-sm text-muted-foreground">{t('profile.totalPoints')}</div>
                </div>
                <div className="text-center p-4 rounded-lg bg-muted">
                  <div className="text-2xl mb-1">{earnedBadges.length}</div>
                  <div className="text-sm text-muted-foreground">{t('profile.badgeCount')}</div>
                </div>
                <div className="text-center p-4 rounded-lg bg-muted">
                  <div className="text-2xl mb-1">{achievements.length}</div>
                  <div className="text-sm text-muted-foreground">{t('profile.achievementCount')}</div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="badges">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="badges">{t('profile.badges')}</TabsTrigger>
          <TabsTrigger value="achievements">{t('profile.achievements')}</TabsTrigger>
          {user.role === 'student' && <TabsTrigger value="diagnosis">{t('profile.cognitiveDiagnosis')}</TabsTrigger>}
        </TabsList>

        {/* 徽章标签页 */}
        <TabsContent value="badges" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('profile.earnedBadges', { count: earnedBadges.length })}</CardTitle>
              <CardDescription>{t('profile.earnedBadgesDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              {earnedBadges.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {t('profile.noBadgesYet')}
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {earnedBadges.map((badge) => {
                    const Icon = getIconComponent(badge.icon);
                    const userBadge = userBadges.find(
                      (ub) => ub.badgeId === badge.id && ub.userId === user.id
                    );
                    return (
                      <Card key={badge.id} className="relative overflow-hidden">
                        <div
                          className={`absolute top-0 left-0 right-0 h-1 ${getRarityColor(
                            badge.rarity
                          )}`}
                        />
                        <CardHeader className="pb-3">
                          <div className="flex items-start gap-3">
                            <div
                              className={`p-2 rounded-lg ${getRarityColor(
                                badge.rarity
                              )} bg-opacity-20`}
                            >
                              <Icon className="h-6 w-6" />
                            </div>
                            <div className="flex-1">
                              <CardTitle className="text-base">{badge.name}</CardTitle>
                              <Badge variant="secondary" className="mt-1">
                                {getRarityLabel(badge.rarity)}
                              </Badge>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <p className="text-sm text-muted-foreground">{badge.description}</p>
                          <p className="text-xs text-muted-foreground">
                            {t('profile.earnedAt', {
                              date: userBadge
                                ? new Date(userBadge.earnedAt).toLocaleDateString('zh-CN')
                                : ''
                            })}
                          </p>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('profile.unearnedBadges', { count: unearnedBadges.length })}</CardTitle>
              <CardDescription>{t('profile.unearnedBadgesDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {unearnedBadges.map((badge) => {
                  const Icon = getIconComponent(badge.icon);
                  return (
                    <Card
                      key={badge.id}
                      className="relative overflow-hidden opacity-60 grayscale"
                    >
                      <div
                        className={`absolute top-0 left-0 right-0 h-1 ${getRarityColor(
                          badge.rarity
                        )}`}
                      />
                      <CardHeader className="pb-3">
                        <div className="flex items-start gap-3">
                          <div
                            className={`p-2 rounded-lg ${getRarityColor(
                              badge.rarity
                            )} bg-opacity-20`}
                          >
                            <Icon className="h-6 w-6" />
                          </div>
                          <div className="flex-1">
                            <CardTitle className="text-base">{badge.name}</CardTitle>
                            <Badge variant="secondary" className="mt-1">
                              {getRarityLabel(badge.rarity)}
                            </Badge>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <p className="text-sm text-muted-foreground">{badge.description}</p>
                        <p className="text-xs text-muted-foreground">{t('profile.badgeCondition', { condition: badge.condition })}</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 成就标签页 */}
        <TabsContent value="achievements">
          <Card>
            <CardHeader>
              <CardTitle>{t('profile.myAchievements')}</CardTitle>
              <CardDescription>{t('profile.achievementsDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              {achievements.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  {t('profile.noAchievementsYet')}
                </div>
              ) : (
                <div className="space-y-3">
                  {achievements.map((achievement) => (
                    <Card key={achievement.id}>
                      <CardContent className="pt-6">
                        <div className="flex items-start gap-4">
                          <div className="p-3 rounded-full bg-primary/10">
                            <Trophy className="h-6 w-6 text-primary" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-start justify-between mb-2">
                              <div>
                                <h4 className="mb-1">{achievement.title}</h4>
                                <p className="text-sm text-muted-foreground">
                                  {achievement.description}
                                </p>
                              </div>
                              <Badge variant="secondary">{t('profile.achievementPoints', { points: achievement.points })}</Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {new Date(achievement.earnedAt).toLocaleString('zh-CN')}
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 认知诊断标签页 */}
        {user.role === 'student' && (
          <TabsContent value="diagnosis" className="space-y-6">
            {cognitiveDiagnosis.length === 0 ? (
              <Card>
                <CardContent className="text-center py-12">
                  <Target className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    {t('profile.noDiagnosis')}
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    {t('profile.noDiagnosisHint')}
                  </p>
                </CardContent>
              </Card>
            ) : (
              cognitiveDiagnosis.map((diagnosis) => (
                <Card key={diagnosis.courseId}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>{t('profile.cognitiveDiagnosisReport')}</CardTitle>
                        <CardDescription>
                          {t('profile.cognitiveDiagnosisReportDesc')}
                        </CardDescription>
                      </div>
                      <div className="text-center">
                        <div className="text-3xl mb-1">{diagnosis.overallMastery}%</div>
                        <div className="text-sm text-muted-foreground">{t('profile.overallMastery')}</div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* 雷达图 */}
                    <CognitiveRadar diagnosis={diagnosis} />

                    {/* 优势知识点 */}
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <TrendingUp className="h-5 w-5 text-green-600" />
                        <h4>{t('profile.strongPoints')}</h4>
                      </div>
                      <div className="space-y-3">
                        {diagnosis.strongPoints.map((kpId) => {
                          const kp = diagnosis.knowledgePoints[kpId];
                          return (
                            <div key={kpId} className="space-y-2">
                              <div className="flex items-center justify-between text-sm">
                                <span>{kp.name}</span>
                                <div className="flex items-center gap-2">
                                  <span className="text-muted-foreground">
                                    {t('profile.correctRate', { rate: (kp.correctRate * 100).toFixed(0) })}
                                  </span>
                                  <Badge variant="default">{kp.mastery}%</Badge>
                                </div>
                              </div>
                              <Progress value={kp.mastery} className="h-2" />
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 待提高知识点 */}
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <Target className="h-5 w-5 text-amber-600" />
                        <h4>{t('profile.weakPoints')}</h4>
                      </div>
                      <div className="space-y-3">
                        {diagnosis.weakPoints.map((kpId) => {
                          const kp = diagnosis.knowledgePoints[kpId];
                          return (
                            <div key={kpId} className="space-y-2">
                              <div className="flex items-center justify-between text-sm">
                                <span>{kp.name}</span>
                                <div className="flex items-center gap-2">
                                  <span className="text-muted-foreground">
                                    {t('profile.correctRate', { rate: (kp.correctRate * 100).toFixed(0) })}
                                  </span>
                                  <Badge variant="secondary">{kp.mastery}%</Badge>
                                </div>
                              </div>
                              <Progress value={kp.mastery} className="h-2" />
                              <p className="text-xs text-muted-foreground">
                                {t('profile.improvementSuggestion')}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 所有知识点概览 */}
                    <div>
                      <h4 className="mb-3">{t('profile.knowledgePointsOverview')}</h4>
                      <div className="space-y-2">
                        {Object.entries(diagnosis.knowledgePoints).map(([kpId, kp]) => (
                          <div
                            key={kpId}
                            className="flex items-center justify-between text-sm p-2 rounded-lg bg-muted"
                          >
                            <span>{kp.name}</span>
                            <div className="flex items-center gap-4">
                              <span className="text-muted-foreground">
                                {t('profile.attemptCount', { count: kp.attempts })}
                              </span>
                              <span className="text-muted-foreground">
                                {t('profile.correctRateDisplay', { rate: (kp.correctRate * 100).toFixed(0) })}
                              </span>
                              <Badge
                                variant={
                                  kp.mastery >= 80
                                    ? 'default'
                                    : kp.mastery >= 60
                                    ? 'secondary'
                                    : 'outline'
                                }
                              >
                                {kp.mastery}%
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      {t('profile.lastUpdated', { date: new Date(diagnosis.updatedAt).toLocaleString('zh-CN') })}
                    </p>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
