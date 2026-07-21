# Lean 4 证明器系统使用指南

## 概述

数学教育平台现已集成 Lean 4 定理证明器，提供交互式证明学习体验。系统包含两种使用模式：

### 1. 课程内嵌证明器

教师可以在课程内容中添加证明器模块：

- **内嵌模式** (`inline`)：证明器直接嵌入在课程内容中
- **侧边栏模式** (`sidebar`)：证明器在右侧边栏中打开，学生可以边阅读边证明

#### 组件

- `LeanProver.tsx` - 内嵌证明器组件
- `LeanSidebar.tsx` - 侧边栏证明器组件

#### 数据结构

```typescript
interface LeanProofBlock {
  id: string;
  chapterId?: string;
  title: string;
  description: string;
  theorem: string;           // Lean 定理陈述
  initialProof?: string;     // 初始代码
  solution?: string;         // 完整解答
  hints: string[];           // 提示列表
  placement: 'inline' | 'sidebar';
  dependencies: string[];    // Lean 库依赖
}
```

### 2. 游戏化证明世界

仿照 [Natural Number Game (NNG4)](https://adam.math.hhu.de/#/g/leanprover-community/NNG4) 的游戏化学习路径。

#### 访问路径

- 主页面：`/proof-worlds` - 显示所有可用的证明世界
- 世界详情：`/proof-worlds/:worldId` - 显示世界中的所有关卡
- 关卡挑战：`/proof-challenge/:challengeId` - 实际证明界面

#### 核心概念

**证明世界 (ProofWorld)**
- 一个世界包含多个相关的证明关卡
- 有难度等级：入门、中级、高级、专家
- 可设置前置世界要求
- 示例：自然数世界、加法世界、乘法世界

**证明关卡 (ProofChallenge)**
- 每个关卡教授一个定理或策略
- 渐进式提示系统
- 新策略引入机制
- 星级评分（基于提示使用和尝试次数）

**进度追踪 (ProofWorldProgress)**
- 记录每个世界的完成关卡数
- 计算获得的星星数
- 追踪最后游玩的关卡

#### 数据结构

```typescript
interface ProofWorld {
  id: string;
  title: string;
  description: string;
  icon: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  order: number;
  prerequisites: string[];
  totalLevels: number;
  estimatedMinutes: number;
  status: 'published' | 'draft';
}

interface ProofChallenge {
  id: string;
  worldId: string;
  level: number;
  title: string;
  description: string;
  introduction?: string;
  theorem: string;
  initialTactics?: string;
  availableTactics: string[];
  newTactics?: string[];
  solution: string;
  hints: ProofHint[];
  dependencies: string[];
  requiredLemmas?: string[];
  locked: boolean;
}

interface ProofAttempt {
  id: string;
  userId: string;
  challengeId: string;
  worldId: string;
  proofCode: string;
  status: 'in-progress' | 'completed' | 'verified';
  hintsUsed: number;
  attempts: number;
  timeSpent: number;
  completedAt?: string;
}
```

### 3. 管理后台

教师和管理员可以通过 `/proof-management` 页面管理证明世界和挑战：

- 创建/编辑/删除证明世界
- 创建/编辑/删除证明关卡
- 设置难度和前置要求
- 配置可用策略和提示

## 功能特性

### 学生功能

1. **浏览证明世界**
   - 查看所有可用世界
   - 按难度筛选
   - 查看进度统计

2. **挑战关卡**
   - 编写 Lean 证明代码
   - 实时验证（模拟 Lean 类型检查）
   - 分步提示系统
   - 查看标准解答

3. **进度追踪**
   - 完成关卡记录
   - 星级评分
   - 时间统计

4. **课程内证明**
   - 在学习过程中练习证明
   - 内嵌或侧边栏模式

### 教师功能

1. **课程设计**
   - 在课程内容中添加证明器
   - 选择放置位置（内嵌/侧边栏）
   - 配置定理和提示

2. **世界管理**
   - 创建证明世界
   - 设计关卡序列
   - 配置学习路径

3. **数据分析**
   - 查看学生完成情况
   - 分析常见困难点

## 当前实现状态

### 已完成
- ✅ 完整的类型定义
- ✅ 模拟数据（5个世界，多个关卡）
- ✅ 证明器UI组件
- ✅ 游戏化界面
- ✅ 进度追踪
- ✅ 提示系统
- ✅ 管理后台
- ✅ 路由集成

### 待实现（需要后端支持）
- ⏳ 实际的 Lean 4 服务器集成
- ⏳ 真实的类型检查
- ⏳ 证明代码持久化
- ⏳ 更丰富的策略文档

## 技术栈

- **前端**：React + TypeScript
- **UI**：Tailwind CSS + shadcn/ui
- **Lean集成**：当前为模拟，未来需要 Lean 4 Web 服务器

## 模拟数据

当前系统使用模拟数据进行演示：

- 5个证明世界（自然数、加法、乘法、不等式、高级策略）
- 多个证明关卡，包含完整的定理、提示和解答
- 学生的尝试和进度记录

数据位于：`/lib/lean-mock-data.ts`

## 下一步计划

1. **Lean服务器集成**
   - 设置 Lean 4 Web服务器
   - 实现真实的类型检查API
   - 处理编译错误和反馈

2. **更多内容**
   - 添加更多证明世界
   - 扩充关卡库
   - 添加策略文档

3. **社交功能**
   - 分享证明解答
   - 讨论区
   - 排行榜

4. **高级特性**
   - 证明可视化
   - 交互式策略提示
   - AI辅助证明

## 开发调试

如果遇到数据问题，可以使用浏览器控制台的调试工具：

```javascript
// 重置所有数据并刷新页面
window.resetAppData()

// 检查exercises数据
window.checkExercises()
```

## 相关文件

### 组件
- `/components/lean/LeanProver.tsx` - 内嵌证明器
- `/components/lean/LeanSidebar.tsx` - 侧边栏证明器
- `/components/lean/ProofWorldCard.tsx` - 世界卡片
- `/components/lean/ProofChallengeGame.tsx` - 游戏界面

### 页面
- `/pages/ProofWorlds.tsx` - 世界列表
- `/pages/ProofWorldDetail.tsx` - 世界详情
- `/pages/ProofChallengeDetail.tsx` - 关卡详情
- `/pages/ProofManagement.tsx` - 管理后台

### 数据
- `/lib/types.ts` - 类型定义
- `/lib/lean-mock-data.ts` - 模拟数据
- `/lib/routes.ts` - 路由配置

## 参考资源

- [Lean 4 官方文档](https://lean-lang.org/)
- [Natural Number Game](https://adam.math.hhu.de/)
- [Lean 4 Web Editor](https://live.lean-lang.org/)
