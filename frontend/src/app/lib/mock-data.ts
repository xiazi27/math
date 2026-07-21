// Mock 数据种子

import type {
  User,
  Course,
  Chapter,
  Note,
  Question,
  Answer,
  Progress,
  CodeLab,
  CodeLabRun,
  IndexStatus,
  Exercise,
  ExerciseAttempt,
  Badge,
  UserBadge,
  Achievement,
  CognitiveDiagnosis,
  KnowledgeNode,
  VisualizationComponent,
  Exam,
  ExamQuestion,
  ExamAttempt,
  ExamAnswer,
  ExamGrading,
  Notification,
  Class,
  ClassMember,
} from './types';

export const mockUsers: User[] = [
  {
    id: 'u1',
    username: '张三',
    email: 'zhangsan@example.com',
    role: 'student',
    createdAt: '2024-09-01T10:00:00Z',
  },
  {
    id: 'u2',
    username: '李教授',
    email: 'li@example.com',
    role: 'teacher',
    createdAt: '2024-08-15T10:00:00Z',
  },
  {
    id: 'u3',
    username: '王管理',
    email: 'wang@example.com',
    role: 'admin',
    createdAt: '2024-08-01T10:00:00Z',
  },
  {
    id: 'u4',
    username: '李四',
    email: 'lisi@example.com',
    role: 'student',
    createdAt: '2024-09-05T10:00:00Z',
  },
  {
    id: 'u5',
    username: '王五',
    email: 'wangwu@example.com',
    role: 'student',
    createdAt: '2024-09-10T10:00:00Z',
  },
];

export const mockCourses: Course[] = [
  {
    id: 'c1',
    title: '线性代数基础',
    description: '涵盖向量空间、矩阵运算、特征值与特征向量等核心内容',
    instructor: '李教授',
    enrolledStudents: 156,
    totalChapters: 8,
    createdAt: '2024-09-01T10:00:00Z',
  },
  {
    id: 'c2',
    title: '微积分I',
    description: '极限、导数、积分及其应用',
    instructor: '李教授',
    enrolledStudents: 203,
    totalChapters: 12,
    createdAt: '2024-09-01T10:00:00Z',
  },
  {
    id: 'c3',
    title: '概率论与数理统计',
    description: '概率基础、随机变量、统计推断',
    instructor: '李教授',
    enrolledStudents: 98,
    totalChapters: 10,
    createdAt: '2024-09-15T10:00:00Z',
  },
];

export const mockChapters: Chapter[] = [
  {
    id: 'ch1',
    courseId: 'c1',
    title: '第1章：向量与向量空间',
    order: 1,
    content: `# 向量与向量空间

## 1.1 向量的基本概念

向量是具有大小和方向的量。在 n 维空间中，向量可以表示为：

$$\\vec{v} = (v_1, v_2, \\ldots, v_n)$$

### 向量的运算

**加法**：两个向量相加，对应分量相加。

$$\\vec{a} + \\vec{b} = (a_1 + b_1, a_2 + b_2, \\ldots, a_n + b_n)$$

**数乘**：向量与标量相乘。

$$k\\vec{v} = (kv_1, kv_2, \\ldots, kv_n)$$

## 1.2 向量空间

向量空间（线性空间）是满足特定公理的集合。

---

**练习题**：证明三维欧氏空间 $\\mathbb{R}^3$ 构成向量空间。
`,
    estimatedMinutes: 45,
  },
  {
    id: 'ch2',
    courseId: 'c1',
    title: '第2章：矩阵运算',
    order: 2,
    content: `# 矩阵运算

## 2.1 矩阵的定义

矩阵是由数排列成的矩形阵列。一个 $m \\times n$ 矩阵：

$$A = \\begin{pmatrix}
a_{11} & a_{12} & \\cdots & a_{1n} \\\\
a_{21} & a_{22} & \\cdots & a_{2n} \\\\
\\vdots & \\vdots & \\ddots & \\vdots \\\\
a_{m1} & a_{m2} & \\cdots & a_{mn}
\\end{pmatrix}$$

## 2.2 矩阵加法与数乘

矩阵加法要求两矩阵同型。

## 2.3 矩阵乘法

矩阵乘法的定义：$(AB)_{ij} = \\sum_{k=1}^{n} a_{ik}b_{kj}$
`,
    estimatedMinutes: 50,
  },
  {
    id: 'ch3',
    courseId: 'c2',
    title: '第1章：函数的极限',
    order: 1,
    content: `# 函数的极限

## 1.1 极限的直观概念

当自变量 $x$ 趋近于某个值 $a$ 时，函数 $f(x)$ 趋近于某个确定的值 $L$。

$$\\lim_{x \\to a} f(x) = L$$

## 1.2 极限的精确定义（ε-δ定义）

对于任意 $\\varepsilon > 0$，存在 $\\delta > 0$，使得当 $0 < |x - a| < \\delta$ 时，有 $|f(x) - L| < \\varepsilon$。
`,
    estimatedMinutes: 40,
  },
];

export const mockNotes: Note[] = [
  {
    id: 'n1',
    userId: 'u1',
    courseId: 'c1',
    chapterId: 'ch1',
    content: '向量加法满足交换律和结合律，这对后续证明很重要。',
    tags: ['向量', '基础概念'],
    excerpt: '向量加法：两个向量相加，对应分量相加。',
    createdAt: '2024-10-15T14:30:00Z',
    updatedAt: '2024-10-15T14:30:00Z',
  },
  {
    id: 'n2',
    userId: 'u1',
    courseId: 'c1',
    chapterId: 'ch2',
    content: '矩阵乘法不满足交换律！AB ≠ BA。需要特别注意维度匹配。',
    tags: ['矩阵', '易错点'],
    excerpt: '矩阵乘法的定义：(AB)ij = Σ aikbkj',
    createdAt: '2024-10-20T09:15:00Z',
    updatedAt: '2024-10-20T09:15:00Z',
  },
  {
    id: 'n3',
    userId: 'u1',
    courseId: 'c2',
    chapterId: 'ch3',
    content: 'ε-δ 定义是理解极限的关键，要多做练习题。',
    tags: ['极限', '定义'],
    excerpt: '对于任意 ε > 0，存在 δ > 0...',
    createdAt: '2024-11-01T16:20:00Z',
    updatedAt: '2024-11-01T16:20:00Z',
  },
];

export const mockQuestions: Question[] = [
  {
    id: 'q1',
    userId: 'u1',
    courseId: 'c1',
    chapterId: 'ch1',
    title: '向量空间的公理具体是哪些？',
    content: '课件中提到向量空间需要满足特定公理，能详细列举吗？我在做练习的时候发现需要用到这些公理来证明，但是记不全了。',
    type: 'teacher',
    status: 'answered',
    isPinned: false,
    createdAt: '2024-10-16T10:00:00Z',
    updatedAt: '2024-10-16T15:00:00Z',
  },
  {
    id: 'q2',
    userId: 'u1',
    courseId: 'c1',
    chapterId: 'ch2',
    title: '矩阵乘法为什么不满足交换律？',
    content: '能否举一个具体的反例？我知道一般情况下AB ≠ BA，但是想看一个具体的例子来加深理解。',
    type: 'ai',
    status: 'resolved',
    isPinned: true,
    createdAt: '2024-10-21T11:00:00Z',
    updatedAt: '2024-10-21T11:30:00Z',
  },
  {
    id: 'q3',
    userId: 'u4',
    courseId: 'c1',
    chapterId: 'ch1',
    title: '线性相关和线性无关的区别',
    content: '老师能否解释一下线性相关和线性无关的本质区别？用几何的角度理解可能更直观一些。',
    type: 'teacher',
    status: 'answered',
    isPinned: false,
    createdAt: '2024-10-28T09:00:00Z',
    updatedAt: '2024-10-28T14:30:00Z',
  },
  {
    id: 'q4',
    userId: 'u1',
    courseId: 'c2',
    chapterId: 'ch3',
    title: '如何理解导数的定义？',
    content: '导数定义中的极限过程总是让我困惑，能否用更直观的方式解释？',
    type: 'ai',
    status: 'answered',
    isPinned: false,
    createdAt: '2024-11-01T10:00:00Z',
    updatedAt: '2024-11-01T10:15:00Z',
  },
  {
    id: 'q5',
    userId: 'u5',
    courseId: 'c1',
    chapterId: 'ch2',
    title: '特征值和特征向量的应用场景',
    content: '特征值和特征向量在实际中有哪些应用？感觉概念很抽象。',
    type: 'ai',
    status: 'open',
    isPinned: false,
    createdAt: '2024-11-05T08:30:00Z',
    updatedAt: '2024-11-05T08:30:00Z',
  },
  {
    id: 'q6',
    userId: 'u4',
    courseId: 'c2',
    chapterId: 'ch3',
    title: '洛必达法则使用条件',
    content: '在什么情况下可以使用洛必达法则？有哪些注意事项？我在做题时经常用错。',
    type: 'teacher',
    status: 'open',
    isPinned: false,
    createdAt: '2024-11-05T14:20:00Z',
    updatedAt: '2024-11-05T14:20:00Z',
  },
  {
    id: 'q7',
    userId: 'u1',
    courseId: 'c1',
    chapterId: 'ch1',
    title: '零向量在向量空间中的作用',
    content: '为什么向量空间的定义中必须包含零向量？它有什么特殊的意义吗？',
    type: 'ai',
    status: 'answered',
    isPinned: false,
    createdAt: '2024-11-04T11:15:00Z',
    updatedAt: '2024-11-04T12:00:00Z',
  },
  {
    id: 'q8',
    userId: 'u5',
    courseId: 'c1',
    chapterId: 'ch2',
    title: '矩阵的秩与线性方程组解的关系',
    content: '老师讲过矩阵的秩可以判断方程组的解的情况，但我还是不太明白具体怎么判断。能举个例子吗？',
    type: 'teacher',
    status: 'answered',
    isPinned: true,
    createdAt: '2024-11-03T09:30:00Z',
    updatedAt: '2024-11-03T16:45:00Z',
  },
  {
    id: 'q9',
    userId: 'u4',
    courseId: 'c2',
    chapterId: 'ch3',
    title: '连续性和可导性的关系',
    content: '连续一定可导吗？可导一定连续吗？这两个概念总是搞混。',
    type: 'ai',
    status: 'resolved',
    isPinned: false,
    createdAt: '2024-11-02T15:00:00Z',
    updatedAt: '2024-11-02T15:30:00Z',
  },
  {
    id: 'q10',
    userId: 'u1',
    courseId: 'c1',
    chapterId: 'ch1',
    title: '基变换矩阵怎么求？',
    content: '从一组基到另一组基的变换矩阵应该怎么计算？课上的例子有点没听懂。',
    type: 'teacher',
    status: 'open',
    isPinned: false,
    createdAt: '2024-11-06T10:00:00Z',
    updatedAt: '2024-11-06T10:00:00Z',
  },
];

export const mockAnswers: Answer[] = [
  {
    id: 'a1',
    questionId: 'q1',
    userId: 'u2',
    content: `向量空间需要满足以下8条公理：

**加法公理：**
1. **封闭性**：对于任意 u, v ∈ V，有 u + v ∈ V
2. **交换律**：u + v = v + u
3. **结合律**：(u + v) + w = u + (v + w)
4. **零元存在**：存在 0 ∈ V，使得 v + 0 = v
5. **负元存在**：对于任意 v ∈ V，存在 -v ∈ V，使得 v + (-v) = 0

**数乘公理：**
6. **封闭性**：对于任意 k ∈ R，v ∈ V，有 kv ∈ V
7. **分配律**：k(u + v) = ku + kv 和 (k + l)v = kv + lv
8. **结合律**：k(lv) = (kl)v 和 1v = v

这8条公理是定义抽象向量空间的基础。`,
    isTeacher: true,
    isAI: false,
    upvotes: 5,
    downvotes: 0,
    createdAt: '2024-10-16T15:00:00Z',
  },
  {
    id: 'a2',
    questionId: 'q2',
    userId: 'ai-bot',
    content: `矩阵乘法不满足交换律的原因在于其定义方式。举一个简单的反例：

设 A = [[1, 2], [0, 1]]，B = [[0, 1], [1, 0]]

计算 AB 和 BA：
- AB = [[2, 1], [1, 0]]
- BA = [[0, 1], [1, 2]]

显然 AB ≠ BA。

这是因为矩阵乘法的定义是"行乘列"，即 (AB)ᵢⱼ = Σₖ aᵢₖbₖⱼ，这种运算顺序决定了结果依赖于乘法的顺序。`,
    isTeacher: false,
    isAI: true,
    sources: [
      {
        id: 's1',
        type: 'lecture',
        title: '第2章：矩阵运算',
        excerpt: '矩阵乘法的定义：(AB)ij = Σ aikbkj',
        chapterId: 'ch2',
      },
      {
        id: 's2',
        type: 'note',
        title: '我的笔记',
        excerpt: '矩阵乘法不满足交换律！AB ≠ BA',
        noteId: 'n2',
      },
    ],
    upvotes: 8,
    downvotes: 1,
    createdAt: '2024-10-21T11:30:00Z',
  },
  {
    id: 'a3',
    questionId: 'q3',
    userId: 'u2',
    content: `线性相关和线性无关从几何角度理解非常直观：

**线性无关**：向量之间"独立"，没有一个向量可以用其他向量表示。
- 二维：两个向量不共线
- 三维：三个向量不共面

**线性相关**：至少有一个向量可以用其他向量的线性组合表示。
- 二维：两个向量共线（平行或反平行）
- 三维：三个向量共面

例如：向量 (1,0) 和 (0,1) 线性无关，因为它们指向不同方向。
但 (1,0)、(2,0) 和 (0,1) 线性相关，因为 (2,0) = 2·(1,0)。

**判别方法**：将向量作为列向量组成矩阵，若行列式不为0，则线性无关。`,
    isTeacher: true,
    isAI: false,
    upvotes: 12,
    downvotes: 0,
    createdAt: '2024-10-28T14:30:00Z',
  },
  {
    id: 'a4',
    questionId: 'q4',
    userId: 'ai-bot',
    content: `导数可以这样理解：

**直观理解**：导数是函数在某一点的"变化率"或"瞬时速度"。

想象你在开车：
- 平均速度 = 位移/时间
- 瞬时速度 = 当时间间隔趋于0时的平均速度

数学定义：
$$f'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}$$

**几何意义**：导数是曲线在该点的切线斜率。

**物理意义**：
- 位移的导数 = 速度
- 速度的导数 = 加速度

例如 f(x) = x²：
- 在 x = 2 处，f'(2) = 4
- 意味着当 x 从 2 变化时，f(x) 以 4 倍的速率变化`,
    isTeacher: false,
    isAI: true,
    sources: [
      {
        id: 's3',
        type: 'lecture',
        title: '第3章：导数与微分',
        excerpt: '导数的定义：函数在某点的瞬时变化率',
        chapterId: 'ch3',
      },
    ],
    upvotes: 6,
    downvotes: 0,
    createdAt: '2024-11-01T10:15:00Z',
  },
  {
    id: 'a5',
    questionId: 'q7',
    userId: 'ai-bot',
    content: `零向量在向量空间中扮演着重要的角色：

**零向量的定义**：零向量是所有分量都为0的向量，记作 $\\vec{0}$。

**零向量的作用**：
1. **加法单位元**：对于任意向量 $\\vec{v}$，有 $\\vec{v} + \\vec{0} = \\vec{v}$。
2. **线性组合的基础**：零向量可以作为线性组合中的一个元素，不影响结果。
3. **解空间的表示**：在求解线性方程组时，零向量是解空间中的一个解。

**几何意义**：零向量表示原点，是向量空间的起点。

**重要性**：零向量的存在保证了向量空间的封闭性和存在唯一零元的性质，是向量空间定义中的关键公理之一。`,
    isTeacher: false,
    isAI: true,
    sources: [
      {
        id: 's4',
        type: 'lecture',
        title: '第1章：向量与向量空间',
        excerpt: '零向量的定义和作用',
        chapterId: 'ch1',
      },
    ],
    upvotes: 7,
    downvotes: 0,
    createdAt: '2024-11-04T12:00:00Z',
  },
  {
    id: 'a6',
    questionId: 'q8',
    userId: 'u2',
    content: `矩阵的秩与线性方程组解的关系可以通过以下步骤来理解：

**矩阵的秩**：矩阵的秩是指矩阵中线性无关的行（或列）的最大数目。

**线性方程组**：假设我们有一个线性方程组 $Ax = b$，其中 $A$ 是系数矩阵，$x$ 是未知数向量，$b$ 是常数向量。

**秩与解的关系**：
1. **秩相等**：如果矩阵 $A$ 的秩等于增广矩阵 $[A|b]$ 的秩，且等于未知数的个数，则方程组有唯一解。
2. **秩不相等**：如果矩阵 $A$ 的秩等于增广矩阵 $[A|b]$ 的秩，但小于未知数的个数，则方程组有无穷多解。
3. **秩不相等**：如果矩阵 $A$ 的秩不等于增广矩阵 $[A|b]$ 的秩，则方程组无解。

**例子**：
考虑线性方程组：
$$
\\begin{cases}
x + 2y = 3 \\\\
2x + 4y = 6
\\end{cases}
$$

对应的系数矩阵 $A$ 和增广矩阵 $[A|b]$ 为：
$$
A = \\begin{pmatrix}
1 & 2 \\\\
2 & 4
\\end{pmatrix}, \\quad
[A|b] = \\begin{pmatrix}
1 & 2 & 3 \\\\
2 & 4 & 6
\\end{pmatrix}
$$

计算矩阵 $A$ 和增广矩阵 $[A|b]$ 的秩：
- 矩阵 $A$ 的秩为1（因为第二行是第一行的2倍）。
- 增广矩阵 $[A|b]$ 的秩也为1（因为第二行是第一行的2倍）。

由于矩阵 $A$ 的秩等于增广矩阵 $[A|b]$ 的秩，且小于未知数的个数（2），所以方程组有无穷多解。

**总结**：通过计算矩阵的秩和增广矩阵的秩，可以判断线性方程组是否有解以及解的情况。`,
    isTeacher: true,
    isAI: false,
    upvotes: 10,
    downvotes: 0,
    createdAt: '2024-11-03T16:45:00Z',
  },
  {
    id: 'a7',
    questionId: 'q9',
    userId: 'ai-bot',
    content: `连续性和可导性是微积分中的两个重要概念，它们之间存在一定的关系，但并不完全相同：

**连续性**：
- **定义**：函数 $f(x)$ 在点 $x = a$ 处连续，如果 $\lim_{x \\to a} f(x) = f(a)$。
- **几何意义**：函数图像在该点没有断点或跳跃。
- **性质**：连续函数在定义域内可以取到���于最大值和最小值之间的任何值（介值定理）。

**可导性**：
- **定义**：函数 $f(x)$ 在点 $x = a$ 处可导，如果存在 $\lim_{h \\to 0} \\frac{f(a+h) - f(a)}{h}$，记作 $f'(a)$。
- **几何意义**：函数图像在该点存在切线。
- **性质**：可导函数在定义域内连续（但连续函数不一定可导）。

**关系**：
1. **可导一定连续**：如果一个函数在某点可导，那么它在该点一定连续。这是因为可导性要求极限存在，而连续性要求极限等于函数值。
2. **连续不一定可导**：存在连续但不可导的函数。例如，函数 $f(x) = |x|$ 在 $x = 0$ 处连续，但不可导（因为左导数和右导数不相等）。

**总结**：
- 可导性是连续性的充分条件，但不是必要条件。
- 连续性是可导性的必要条件，但不是充分条件。

理解这两个概念的区别有助于更好地掌握微积分中的极限、导数和连续性等基本概念。`,
    isTeacher: false,
    isAI: true,
    sources: [
      {
        id: 's5',
        type: 'lecture',
        title: '第3章：导数与微分',
        excerpt: '连续性和可导性的关系',
        chapterId: 'ch3',
      },
    ],
    upvotes: 8,
    downvotes: 0,
    createdAt: '2024-11-02T15:30:00Z',
  },
];

export const mockProgress: Progress[] = [
  {
    userId: 'u1',
    courseId: 'c1',
    completedChapters: ['ch1'],
    lastAccessedChapter: 'ch2',
    progressPercentage: 25,
  },
  {
    userId: 'u1',
    courseId: 'c2',
    completedChapters: [],
    lastAccessedChapter: 'ch3',
    progressPercentage: 8,
  },
];

export const mockCodeLabs: CodeLab[] = [
  {
    id: 'lab1',
    courseId: 'c1',
    title: '矩阵运算实现',
    description: '使用 Python 实现基本的矩阵加法、乘法运算',
    gitUrl: 'https://github.com/example/matrix-ops',
    status: 'published',
    createdAt: '2024-10-10T10:00:00Z',
  },
  {
    id: 'lab2',
    courseId: 'c2',
    title: '数值微分方法',
    description: '实现前向差分、后向差分和中心差分',
    gitUrl: 'https://github.com/example/numerical-diff',
    status: 'published',
    createdAt: '2024-10-12T10:00:00Z',
  },
];

export const mockCodeLabRuns: CodeLabRun[] = [
  {
    id: 'run1',
    labId: 'lab1',
    userId: 'u1',
    userName: '张三',
    status: 'success',
    logs: 'All tests passed ✓\n\nTest Results:\n✓ test_matrix_addition (0.02s)\n✓ test_matrix_multiplication (0.03s)\n✓ test_transpose (0.01s)\n✓ test_determinant (0.02s)',
    testsPassed: 4,
    testsTotal: 4,
    executionTime: 80,
    commitHash: 'a3f5d2c',
    createdAt: '2024-10-25T14:30:00Z',
  },
  {
    id: 'run2',
    labId: 'lab2',
    userId: 'u1',
    userName: '张三',
    status: 'failed',
    logs: 'Test Results:\n✓ test_forward_diff (0.01s)\n✓ test_backward_diff (0.01s)\n✗ test_central_diff (0.02s)\n  Expected: 0.5\n  Got: 0.501\n  Error: Tolerance exceeded',
    testsPassed: 2,
    testsTotal: 3,
    executionTime: 40,
    commitHash: 'b7e9a1f',
    createdAt: '2024-10-26T16:00:00Z',
  },
  {
    id: 'run3',
    labId: 'lab1',
    userId: 'u4',
    userName: '李四',
    status: 'success',
    logs: 'All tests passed ✓\n\nTest Results:\n✓ test_matrix_addition (0.03s)\n✓ test_matrix_multiplication (0.04s)\n✓ test_transpose (0.02s)\n✓ test_determinant (0.03s)',
    testsPassed: 4,
    testsTotal: 4,
    executionTime: 120,
    commitHash: 'c2d8e5a',
    createdAt: '2024-10-27T10:15:00Z',
  },
  {
    id: 'run4',
    labId: 'lab1',
    userId: 'u5',
    userName: '王五',
    status: 'failed',
    logs: 'Test Results:\n✓ test_matrix_addition (0.02s)\n✗ test_matrix_multiplication (0.05s)\n  IndexError: list index out of range\n✓ test_transpose (0.01s)\n✗ test_determinant (0.02s)\n  ValueError: matrix must be square',
    testsPassed: 2,
    testsTotal: 4,
    executionTime: 100,
    commitHash: 'd9f3b2e',
    createdAt: '2024-10-27T15:45:00Z',
  },
  {
    id: 'run5',
    labId: 'lab2',
    userId: 'u4',
    userName: '李四',
    status: 'running',
    logs: 'Running tests...\n✓ test_forward_diff (0.01s)\n',
    testsPassed: 1,
    testsTotal: 3,
    executionTime: 10,
    createdAt: '2024-11-05T09:30:00Z',
  },
  {
    id: 'run6',
    labId: 'lab1',
    userId: 'u1',
    userName: '张三',
    status: 'success',
    logs: 'All tests passed ✓\n\nTest Results:\n✓ test_matrix_addition (0.02s)\n✓ test_matrix_multiplication (0.03s)\n✓ test_transpose (0.01s)\n✓ test_determinant (0.02s)',
    testsPassed: 4,
    testsTotal: 4,
    executionTime: 75,
    commitHash: 'e5a2f9d',
    createdAt: '2024-11-01T11:20:00Z',
  },
  {
    id: 'run7',
    labId: 'lab2',
    userId: 'u5',
    userName: '王五',
    status: 'failed',
    logs: 'Test Results:\n✓ test_forward_diff (0.01s)\n✗ test_backward_diff (0.02s)\n  AssertionError: arrays not equal\n✗ test_central_diff (0.01s)\n  AssertionError: arrays not equal',
    testsPassed: 1,
    testsTotal: 3,
    executionTime: 45,
    commitHash: 'f8c1d3a',
    createdAt: '2024-11-02T14:30:00Z',
  },
  {
    id: 'run8',
    labId: 'lab1',
    userId: 'u5',
    userName: '王五',
    status: 'success',
    logs: 'All tests passed ✓\n\nTest Results:\n✓ test_matrix_addition (0.02s)\n✓ test_matrix_multiplication (0.04s)\n✓ test_transpose (0.01s)\n✓ test_determinant (0.03s)',
    testsPassed: 4,
    testsTotal: 4,
    executionTime: 95,
    commitHash: 'a1b2c3d',
    createdAt: '2024-11-03T16:00:00Z',
  },
  {
    id: 'run9',
    labId: 'lab2',
    userId: 'u1',
    userName: '张三',
    status: 'success',
    logs: 'All tests passed ✓\n\nTest Results:\n✓ test_forward_diff (0.01s)\n✓ test_backward_diff (0.01s)\n✓ test_central_diff (0.02s)',
    testsPassed: 3,
    testsTotal: 3,
    executionTime: 38,
    commitHash: 'c9d7e2f',
    createdAt: '2024-11-04T10:45:00Z',
  },
  {
    id: 'run10',
    labId: 'lab1',
    userId: 'u4',
    userName: '李四',
    status: 'failed',
    logs: 'Test Results:\n✓ test_matrix_addition (0.03s)\n✓ test_matrix_multiplication (0.04s)\n✗ test_transpose (0.02s)\n  Expected: [[1, 4], [2, 5], [3, 6]]\n  Got: [[1, 2, 3], [4, 5, 6]]\n✓ test_determinant (0.03s)',
    testsPassed: 3,
    testsTotal: 4,
    executionTime: 110,
    commitHash: 'b5d8e9a',
    createdAt: '2024-11-04T15:30:00Z',
  },
  {
    id: 'run11',
    labId: 'lab2',
    userId: 'u4',
    userName: '李四',
    status: 'success',
    logs: 'All tests passed ✓\n\nTest Results:\n✓ test_forward_diff (0.01s)\n✓ test_backward_diff (0.01s)\n✓ test_central_diff (0.02s)',
    testsPassed: 3,
    testsTotal: 3,
    executionTime: 42,
    commitHash: 'd3e5f7b',
    createdAt: '2024-11-05T13:15:00Z',
  },
];

export const mockIndexStatus: IndexStatus[] = [
  {
    id: 'idx1',
    type: 'lectures',
    lastIndexed: '2024-11-01T08:00:00Z',
    documentCount: 24,
    status: 'ready',
  },
  {
    id: 'idx2',
    type: 'notes',
    lastIndexed: '2024-11-02T10:30:00Z',
    documentCount: 156,
    status: 'ready',
  },
];

// 习题数据
export const mockExercises: Exercise[] = [
  {
    id: 'ex1',
    courseId: 'c1',
    chapterId: 'ch1',
    title: '向量加法运算',
    description: '测试对向量加法基本概念的理解',
    type: 'choice',
    difficulty: 'easy',
    points: 10,
    content: '设向量 $\\vec{a} = (1, 2, 3)$，$\\vec{b} = (4, 5, 6)$，则 $\\vec{a} + \\vec{b}$ = ?',
    options: [
      '(5, 7, 9)',
      '(4, 10, 18)',
      '(3, 3, 3)',
      '(1, 2, 3, 4, 5, 6)',
    ],
    correctAnswer: '(5, 7, 9)',
    explanation: '向量加法：对应分量相加。(1+4, 2+5, 3+6) = (5, 7, 9)',
    tags: ['向量', '基础运算'],
    source: 'ai-generated',
    createdAt: '2024-10-01T10:00:00Z',
  },
  {
    id: 'ex2',
    courseId: 'c1',
    chapterId: 'ch1',
    title: '证明向量空间公理',
    description: '证明三维欧氏空间满足向量空间定义',
    type: 'proof',
    difficulty: 'hard',
    points: 30,
    content: '证明三维欧氏空间 $\\mathbb{R}^3$ 在通常的向量加法和数乘运算下构成向量空间。',
    correctAnswer: '需要验证8条公理：加法封闭性、交换律、结合律、零元、负元、数乘封闭性、分配律、结合律',
    explanation: '证明需要逐一验证向量空间的8条公理。每条公理都可以通过直接计算验证。',
    tags: ['向量空间', '证明', '公理'],
    source: 'ai-generated',
    createdAt: '2024-10-01T10:00:00Z',
  },
  {
    id: 'ex3',
    courseId: 'c1',
    chapterId: 'ch2',
    title: '矩阵乘法计算',
    description: '计算两个矩阵的乘积',
    type: 'fill',
    difficulty: 'medium',
    points: 20,
    content: '计算矩阵乘积：$A = \\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}$，$B = \\begin{pmatrix} 5 & 6 \\\\ 7 & 8 \\end{pmatrix}$，$AB = ?$',
    correctAnswer: '[[19, 22], [43, 50]]',
    explanation: 'AB的第i行第j列元素 = A的第i行与B的第j列的内积。例如：(1×5+2×7, 1×6+2×8) = (19, 22)',
    tags: ['矩阵', '矩阵乘法'],
    source: 'teacher-imported',
    authorId: 'u2',
    visualizations: [
      {
        id: 'viz1',
        type: 'python-plot',
        title: '矩阵乘法可视化',
        code: `import matplotlib.pyplot as plt
import numpy as np

A = np.array([[1, 2], [3, 4]])
B = np.array([[5, 6], [7, 8]])
C = A @ B

fig, axes = plt.subplots(1, 3, figsize=(12, 4))
axes[0].imshow(A, cmap='Blues', interpolation='nearest')
axes[0].set_title('Matrix A')
axes[1].imshow(B, cmap='Greens', interpolation='nearest')
axes[1].set_title('Matrix B')
axes[2].imshow(C, cmap='Reds', interpolation='nearest')
axes[2].set_title('Result AB')
plt.tight_layout()`,
        language: 'python',
        libraries: ['matplotlib', 'numpy'],
      },
    ],
    createdAt: '2024-10-05T10:00:00Z',
  },
  {
    id: 'ex4',
    courseId: 'c2',
    chapterId: 'ch3',
    title: '极限计算',
    description: '使用ε-δ定义证明极限',
    type: 'proof',
    difficulty: 'hard',
    points: 30,
    content: '用ε-δ定义证明：$\\lim_{x \\to 2} (3x + 1) = 7$',
    correctAnswer: '对于任意ε>0，取δ=ε/3，则当0<|x-2|<δ时，|f(x)-7|=|3x+1-7|=3|x-2|<3δ=ε',
    explanation: '这是ε-δ定义的标准应用。关键是找到合适的δ与ε的关系。',
    tags: ['极限', 'ε-δ定义', '证明'],
    source: 'ai-generated',
    visualizations: [
      {
        id: 'viz2',
        type: 'js-plot',
        title: '函数图像与极限',
        code: `const data = [];
for (let x = 0; x <= 4; x += 0.1) {
  data.push({ x, y: 3 * x + 1 });
}
return {
  type: 'line',
  data: data,
  xKey: 'x',
  yKey: 'y',
  title: 'f(x) = 3x + 1',
  xLabel: 'x',
  yLabel: 'f(x)',
  annotations: [{ x: 2, y: 7, label: '(2, 7)' }]
};`,
        language: 'javascript',
      },
    ],
    createdAt: '2024-10-10T10:00:00Z',
  },
  {
    id: 'ex5',
    courseId: 'c1',
    chapterId: 'ch1',
    title: '向量的几何意义',
    description: '理解向量在几何空间中的表示',
    type: 'choice',
    difficulty: 'medium',
    points: 15,
    content: '在三维空间中，向量 $\\vec{v} = (3, 4, 0)$ 的长度是多少？',
    options: ['3', '4', '5', '7'],
    correctAnswer: '5',
    explanation: '向量长度 $|\\vec{v}| = \\sqrt{3^2 + 4^2 + 0^2} = \\sqrt{9 + 16} = \\sqrt{25} = 5$',
    tags: ['向量', '几何', '长度'],
    source: 'teacher-created',
    authorId: 'u2',
    visualizations: [
      {
        id: 'viz3',
        type: 'image',
        title: '三维向量示意图',
        imageUrl: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400&h=300&fit=crop',
        description: '向量在三维坐标系中的表示',
      },
    ],
    createdAt: '2024-10-15T10:00:00Z',
  },
];

export const mockExerciseAttempts: ExerciseAttempt[] = [
  {
    id: 'att1',
    exerciseId: 'ex1',
    userId: 'u1',
    answer: '(5, 7, 9)',
    isCorrect: true,
    score: 10,
    timeSpent: 45,
    createdAt: '2024-10-16T14:00:00Z',
  },
  {
    id: 'att2',
    exerciseId: 'ex2',
    userId: 'u1',
    answer: '部分证明，但不完整',
    isCorrect: false,
    score: 15,
    timeSpent: 900,
    createdAt: '2024-10-17T15:00:00Z',
  },
  {
    id: 'att3',
    exerciseId: 'ex3',
    userId: 'u1',
    answer: '[[19, 22], [43, 50]]',
    isCorrect: true,
    score: 20,
    timeSpent: 180,
    createdAt: '2024-10-22T10:30:00Z',
  },
];

// 徽章系统
export const mockBadges: Badge[] = [
  {
    id: 'b1',
    name: '初学者',
    description: '完成第一个章节',
    icon: 'BookOpen',
    type: 'course',
    condition: '完成任意课程的第一章',
    rarity: 'common',
  },
  {
    id: 'b2',
    name: '习题达人',
    description: '连续答对10道题',
    icon: 'Target',
    type: 'exercise',
    condition: '在习题系统中连续答对10道题',
    rarity: 'rare',
  },
  {
    id: 'b3',
    name: '代码大师',
    description: '完成5个代码实训',
    icon: 'Code',
    type: 'codelab',
    condition: '成功完成5个代码实训任务',
    rarity: 'epic',
  },
  {
    id: 'b4',
    name: '全能学霸',
    description: '完成一门课程的所有内容',
    icon: 'Award',
    type: 'course',
    condition: '完成某门课程的所有章节和习题',
    rarity: 'legendary',
  },
  {
    id: 'b5',
    name: '乐于助人',
    description: '帮助其他同学答疑',
    icon: 'Heart',
    type: 'social',
    condition: '在问答区回答5个问题',
    rarity: 'rare',
  },
];

export const mockUserBadges: UserBadge[] = [
  {
    userId: 'u1',
    badgeId: 'b1',
    earnedAt: '2024-10-16T10:00:00Z',
  },
  {
    userId: 'u1',
    badgeId: 'b2',
    earnedAt: '2024-10-25T14:30:00Z',
  },
];

export const mockAchievements: Achievement[] = [
  {
    id: 'ach1',
    userId: 'u1',
    type: 'first_course',
    title: '开启学习之旅',
    description: '注册并选择了第一门课程',
    points: 10,
    earnedAt: '2024-10-01T10:00:00Z',
  },
  {
    id: 'ach2',
    userId: 'u1',
    type: 'complete_chapter',
    title: '首章告捷',
    description: '完成了第一个章节的学习',
    points: 20,
    earnedAt: '2024-10-16T10:00:00Z',
  },
  {
    id: 'ach3',
    userId: 'u1',
    type: 'exercise_master',
    title: '习题小能手',
    description: '累计完成10道习题',
    points: 30,
    earnedAt: '2024-10-25T14:30:00Z',
  },
];

// 认知诊断
export const mockCognitiveDiagnosis: CognitiveDiagnosis[] = [
  {
    userId: 'u1',
    courseId: 'c1',
    knowledgePoints: {
      'kp1': {
        name: '向量加法',
        mastery: 90,
        attempts: 5,
        correctRate: 0.9,
        lastAttempt: '2024-10-16T14:00:00Z',
      },
      'kp2': {
        name: '向量空间公理',
        mastery: 45,
        attempts: 3,
        correctRate: 0.33,
        lastAttempt: '2024-10-17T15:00:00Z',
      },
      'kp3': {
        name: '矩阵乘法',
        mastery: 85,
        attempts: 4,
        correctRate: 0.75,
        lastAttempt: '2024-10-22T10:30:00Z',
      },
      'kp4': {
        name: '矩阵运算性质',
        mastery: 70,
        attempts: 6,
        correctRate: 0.67,
        lastAttempt: '2024-10-23T11:00:00Z',
      },
    },
    overallMastery: 72,
    weakPoints: ['kp2'],
    strongPoints: ['kp1', 'kp3'],
    updatedAt: '2024-10-25T16:00:00Z',
  },
];

// 知识图谱
export const mockKnowledgeNodes: KnowledgeNode[] = [
  {
    id: 'kn1',
    courseId: 'c1',
    chapterId: 'ch1',
    name: '向量的定义',
    type: 'concept',
    description: '理解向量作为有方向的量的基本概念',
    prerequisites: [],
    relatedExercises: ['ex1'],
    masteryLevel: 90,
  },
  {
    id: 'kn2',
    courseId: 'c1',
    chapterId: 'ch1',
    name: '向量加法',
    type: 'method',
    description: '掌握向量加法的计算方法',
    prerequisites: ['kn1'],
    relatedExercises: ['ex1'],
    masteryLevel: 90,
  },
  {
    id: 'kn3',
    courseId: 'c1',
    chapterId: 'ch1',
    name: '向量空间公理',
    type: 'theorem',
    description: '理解向量空间必须满足的8条公理',
    prerequisites: ['kn1', 'kn2'],
    relatedExercises: ['ex2'],
    masteryLevel: 45,
  },
  {
    id: 'kn4',
    courseId: 'c1',
    chapterId: 'ch2',
    name: '矩阵的定义',
    type: 'concept',
    description: '理解矩阵作为数的矩形阵列',
    prerequisites: ['kn1'],
    relatedExercises: [],
    masteryLevel: 80,
  },
  {
    id: 'kn5',
    courseId: 'c1',
    chapterId: 'ch2',
    name: '矩阵乘法',
    type: 'method',
    description: '掌握矩阵乘法的计算规则',
    prerequisites: ['kn4'],
    relatedExercises: ['ex3'],
    masteryLevel: 85,
  },
  {
    id: 'kn6',
    courseId: 'c1',
    chapterId: 'ch2',
    name: '矩阵乘法的性质',
    type: 'theorem',
    description: '理解矩阵乘法的结合律、分配律，但不满足交换律',
    prerequisites: ['kn5'],
    relatedExercises: ['ex3'],
    masteryLevel: 70,
  },
];

// 试卷系统
export const mockExams: Exam[] = [
  {
    id: 'exam1',
    courseId: 'c1',
    title: '线性代数基础 - 第一次测验',
    description: '涵盖向量空间、矩阵运算等内容，共5道题目，满分100分',
    creatorId: 'u2',
    creatorName: '李教授',
    totalPoints: 100,
    duration: 90, // 90分钟
    passingScore: 60,
    status: 'published',
    allowReview: true,
    shuffleQuestions: false,
    shuffleOptions: true,
    createdAt: '2024-10-20T10:00:00Z',
    updatedAt: '2024-10-20T10:00:00Z',
  },
  {
    id: 'exam2',
    courseId: 'c1',
    title: '线性代数基础 - 期中考试',
    description: '期中综合测试，涵盖第1-4章内容',
    creatorId: 'u2',
    creatorName: '李教授',
    totalPoints: 150,
    duration: 120,
    passingScore: 90,
    status: 'published',
    startTime: '2024-11-10T09:00:00Z',
    endTime: '2024-11-10T11:00:00Z',
    allowReview: false,
    shuffleQuestions: true,
    shuffleOptions: true,
    createdAt: '2024-10-25T10:00:00Z',
    updatedAt: '2024-10-25T10:00:00Z',
  },
  {
    id: 'exam3',
    courseId: 'c2',
    title: '微积分I - 自测练习卷',
    description: '极限与导数练习题',
    creatorId: 'u2',
    creatorName: '李教授',
    totalPoints: 80,
    duration: 60,
    passingScore: 48,
    status: 'published',
    allowReview: true,
    shuffleQuestions: false,
    shuffleOptions: false,
    createdAt: '2024-10-28T10:00:00Z',
    updatedAt: '2024-10-28T10:00:00Z',
  },
  {
    id: 'exam4',
    courseId: 'c1',
    title: '矩阵运算专项练习',
    description: '草稿 - 正在组卷中',
    creatorId: 'u2',
    creatorName: '李教授',
    totalPoints: 0,
    duration: 60,
    passingScore: 60,
    status: 'draft',
    allowReview: true,
    shuffleQuestions: false,
    shuffleOptions: false,
    createdAt: '2024-11-05T08:00:00Z',
    updatedAt: '2024-11-05T08:00:00Z',
  },
];

export const mockExamQuestions: ExamQuestion[] = [
  // exam1 的题目
  {
    id: 'eq1',
    examId: 'exam1',
    exerciseId: 'ex1',
    order: 1,
    points: 15,
  },
  {
    id: 'eq2',
    examId: 'exam1',
    exerciseId: 'ex5',
    order: 2,
    points: 20,
  },
  {
    id: 'eq3',
    examId: 'exam1',
    exerciseId: 'ex3',
    order: 3,
    points: 25,
  },
  {
    id: 'eq4',
    examId: 'exam1',
    exerciseId: 'ex2',
    order: 4,
    points: 40,
  },
  // exam2 的题目
  {
    id: 'eq5',
    examId: 'exam2',
    exerciseId: 'ex1',
    order: 1,
    points: 20,
  },
  {
    id: 'eq6',
    examId: 'exam2',
    exerciseId: 'ex3',
    order: 2,
    points: 30,
  },
  {
    id: 'eq7',
    examId: 'exam2',
    exerciseId: 'ex5',
    order: 3,
    points: 25,
  },
  {
    id: 'eq8',
    examId: 'exam2',
    exerciseId: 'ex2',
    order: 4,
    points: 75,
  },
  // exam3 的题目
  {
    id: 'eq9',
    examId: 'exam3',
    exerciseId: 'ex4',
    order: 1,
    points: 80,
  },
];

export const mockExamAttempts: ExamAttempt[] = [
  {
    id: 'ea1',
    examId: 'exam1',
    userId: 'u1',
    userName: '张三',
    startTime: '2024-10-26T14:00:00Z',
    submitTime: '2024-10-26T15:15:00Z',
    duration: 4500, // 75分钟 = 4500秒
    status: 'graded',
    score: 75,
    aiScore: 35,
    manualScore: 40,
    gradedBy: 'u2',
    gradedAt: '2024-10-27T09:00:00Z',
    answers: [
      {
        questionId: 'eq1',
        exerciseId: 'ex1',
        answer: '(5, 7, 9)',
        isCorrect: true,
        score: 15,
        aiScore: 15,
        gradingType: 'auto',
      },
      {
        questionId: 'eq2',
        exerciseId: 'ex5',
        answer: '5',
        isCorrect: true,
        score: 20,
        aiScore: 20,
        gradingType: 'auto',
      },
      {
        questionId: 'eq3',
        exerciseId: 'ex3',
        answer: '[[19, 22], [43, 50]]',
        isCorrect: false,
        score: 0,
        aiScore: 0,
        feedback: '计算错误，请检查矩阵乘法规则',
        gradingType: 'ai',
      },
      {
        questionId: 'eq4',
        exerciseId: 'ex2',
        answer: '证明过程：逐一验证8条公理...(部分完成)',
        isCorrect: false,
        score: 40,
        manualScore: 40,
        feedback: '证明思路正确，但部分步骤不够严谨。加法公理验证完整(30分)，数乘公理部分验证(10分)。',
        gradingType: 'manual',
      },
    ],
  },
  {
    id: 'ea2',
    examId: 'exam1',
    userId: 'u4',
    userName: '李四',
    startTime: '2024-10-26T15:00:00Z',
    submitTime: '2024-10-26T16:25:00Z',
    duration: 5100, // 85分钟
    status: 'graded',
    score: 95,
    aiScore: 55,
    manualScore: 40,
    gradedBy: 'u2',
    gradedAt: '2024-10-27T09:30:00Z',
    answers: [
      {
        questionId: 'eq1',
        exerciseId: 'ex1',
        answer: '(5, 7, 9)',
        isCorrect: true,
        score: 15,
        aiScore: 15,
        gradingType: 'auto',
      },
      {
        questionId: 'eq2',
        exerciseId: 'ex5',
        answer: '5',
        isCorrect: true,
        score: 20,
        aiScore: 20,
        gradingType: 'auto',
      },
      {
        questionId: 'eq3',
        exerciseId: 'ex3',
        answer: '[[19, 22], [43, 50]]',
        isCorrect: true,
        score: 20,
        aiScore: 20,
        gradingType: 'ai',
      },
      {
        questionId: 'eq4',
        exerciseId: 'ex2',
        answer: '详细证明：1. 加法封闭性... 2. 加法交换律... (完整证明)',
        isCorrect: true,
        score: 40,
        manualScore: 40,
        feedback: '证明完整严谨，逻辑清晰。满分！',
        gradingType: 'manual',
      },
    ],
  },
  {
    id: 'ea3',
    examId: 'exam1',
    userId: 'u5',
    userName: '王五',
    startTime: '2024-10-26T16:00:00Z',
    submitTime: undefined,
    duration: 3600,
    status: 'in-progress',
    answers: [
      {
        questionId: 'eq1',
        exerciseId: 'ex1',
        answer: '(5, 7, 9)',
      },
      {
        questionId: 'eq2',
        exerciseId: 'ex5',
        answer: '4',
      },
    ],
  },
  {
    id: 'ea4',
    examId: 'exam3',
    userId: 'u1',
    userName: '张三',
    startTime: '2024-11-02T10:00:00Z',
    submitTime: '2024-11-02T10:55:00Z',
    duration: 3300,
    status: 'submitted',
    answers: [
      {
        questionId: 'eq9',
        exerciseId: 'ex4',
        answer: '对于任意ε>0，取δ=ε/3...',
      },
    ],
  },
];

export const mockExamAnswers: ExamAnswer[] = [
  {
    id: 'ea1',
    examId: 'exam1',
    userId: 'u1',
    userName: '张三',
    startTime: '2024-10-26T14:00:00Z',
    submitTime: '2024-10-26T15:15:00Z',
    duration: 4500, // 75分钟 = 4500秒
    status: 'graded',
    score: 75,
    aiScore: 35,
    manualScore: 40,
    gradedBy: 'u2',
    gradedAt: '2024-10-27T09:00:00Z',
    answers: [
      {
        questionId: 'eq1',
        exerciseId: 'ex1',
        answer: '(5, 7, 9)',
        isCorrect: true,
        score: 15,
        aiScore: 15,
        gradingType: 'auto',
      },
      {
        questionId: 'eq2',
        exerciseId: 'ex5',
        answer: '5',
        isCorrect: true,
        score: 20,
        aiScore: 20,
        gradingType: 'auto',
      },
      {
        questionId: 'eq3',
        exerciseId: 'ex3',
        answer: '[[19, 22], [43, 50]]',
        isCorrect: false,
        score: 0,
        aiScore: 0,
        feedback: '计算错误，请检查矩阵乘法规则',
        gradingType: 'ai',
      },
      {
        questionId: 'eq4',
        exerciseId: 'ex2',
        answer: '证明过程：逐一验证8条公理...(部分完成)',
        isCorrect: false,
        score: 40,
        manualScore: 40,
        feedback: '证明思路正确，但部分步骤不够严谨。加法公理验证完整(30分)，数乘公理部分验证(10分)。',
        gradingType: 'manual',
      },
    ],
  },
  {
    id: 'ea2',
    examId: 'exam1',
    userId: 'u4',
    userName: '李四',
    startTime: '2024-10-26T15:00:00Z',
    submitTime: '2024-10-26T16:25:00Z',
    duration: 5100, // 85分钟
    status: 'graded',
    score: 95,
    aiScore: 55,
    manualScore: 40,
    gradedBy: 'u2',
    gradedAt: '2024-10-27T09:30:00Z',
    answers: [
      {
        questionId: 'eq1',
        exerciseId: 'ex1',
        answer: '(5, 7, 9)',
        isCorrect: true,
        score: 15,
        aiScore: 15,
        gradingType: 'auto',
      },
      {
        questionId: 'eq2',
        exerciseId: 'ex5',
        answer: '5',
        isCorrect: true,
        score: 20,
        aiScore: 20,
        gradingType: 'auto',
      },
      {
        questionId: 'eq3',
        exerciseId: 'ex3',
        answer: '[[19, 22], [43, 50]]',
        isCorrect: true,
        score: 20,
        aiScore: 20,
        gradingType: 'ai',
      },
      {
        questionId: 'eq4',
        exerciseId: 'ex2',
        answer: '详细证明：1. 加法封闭性... 2. 加法交换律... (完整证明)',
        isCorrect: true,
        score: 40,
        manualScore: 40,
        feedback: '证明完整严谨，逻辑清晰。满分！',
        gradingType: 'manual',
      },
    ],
  },
  {
    id: 'ea3',
    examId: 'exam1',
    userId: 'u5',
    userName: '王五',
    startTime: '2024-10-26T16:00:00Z',
    submitTime: undefined,
    duration: 3600,
    status: 'in-progress',
    answers: [
      {
        questionId: 'eq1',
        exerciseId: 'ex1',
        answer: '(5, 7, 9)',
      },
      {
        questionId: 'eq2',
        exerciseId: 'ex5',
        answer: '4',
      },
    ],
  },
  {
    id: 'ea4',
    examId: 'exam3',
    userId: 'u1',
    userName: '张三',
    startTime: '2024-11-02T10:00:00Z',
    submitTime: '2024-11-02T10:55:00Z',
    duration: 3300,
    status: 'submitted',
    answers: [
      {
        questionId: 'eq9',
        exerciseId: 'ex4',
        answer: '对于任意ε>0，取δ=ε/3...',
      },
    ],
  },
];

export const mockExamGradings: ExamGrading[] = [
  {
    id: 'eg1',
    attemptId: 'ea1',
    questionId: 'eq4',
    graderId: 'u2',
    graderName: '李教授',
    score: 40,
    feedback: '证明思路正确，但部分步骤不够严谨。加法公理验证完整(30分)，数乘公理部分验证(10分)。',
    gradingType: 'manual',
    createdAt: '2024-10-27T09:00:00Z',
  },
  {
    id: 'eg2',
    attemptId: 'ea2',
    questionId: 'eq4',
    graderId: 'u2',
    graderName: '李教授',
    score: 40,
    feedback: '证明完整严谨，逻辑清晰。满分！',
    gradingType: 'manual',
    createdAt: '2024-10-27T09:30:00Z',
  },
];

export const mockNotifications: Notification[] = [
  {
    id: 'notif1',
    userId: 'u1',
    type: 'course',
    title: '新课程已上线',
    content: '《概率论与数理统计》课程现已开放，点击查看课程详情。',
    link: '/courses',
    isRead: false,
    priority: 'normal',
    createdAt: '2024-11-05T09:00:00Z',
  },
  {
    id: 'notif2',
    userId: 'u1',
    type: 'exam',
    title: '试卷已批阅',
    content: '你的"线性代数基础 - 第一次测验"已批阅完成，成绩：75分。',
    link: '/exams/exam1',
    isRead: false,
    priority: 'high',
    createdAt: '2024-10-27T09:00:00Z',
  },
  {
    id: 'notif3',
    userId: 'u1',
    type: 'achievement',
    title: '🎉 获得新徽章',
    content: '恭喜！你获得了"习题达人"徽章，累计答对10道习题。',
    link: '/profile',
    isRead: true,
    priority: 'normal',
    createdAt: '2024-10-25T14:30:00Z',
    readAt: '2024-10-25T15:00:00Z',
  },
  {
    id: 'notif4',
    userId: 'u1',
    type: 'qa',
    title: '问题有新回复',
    content: '李教授回复了你的问题"向量空间的公理具体是哪些？"',
    link: '/qa',
    isRead: true,
    priority: 'normal',
    createdAt: '2024-10-16T15:00:00Z',
    readAt: '2024-10-16T16:00:00Z',
  },
  {
    id: 'notif5',
    userId: 'u1',
    type: 'codelab',
    title: '代码实训通过',
    content: '你的"矩阵运算实现"代码实训已通过所有测试用例！',
    link: '/code-labs',
    isRead: true,
    priority: 'normal',
    createdAt: '2024-10-25T14:30:00Z',
    readAt: '2024-10-25T14:35:00Z',
  },
  {
    id: 'notif6',
    userId: 'u1',
    type: 'system',
    title: '系统维护通知',
    content: '系统将于11月10日凌晨2:00-4:00进行维护升级，期间部分功能可能暂时不可用。',
    isRead: false,
    priority: 'high',
    createdAt: '2024-11-04T10:00:00Z',
  },
  {
    id: 'notif7',
    userId: 'u1',
    type: 'proof',
    title: '证明世界新关卡解锁',
    content: '恭喜！你已解锁"自然数世界"的第5关卡。',
    link: '/proof-worlds/world1',
    isRead: false,
    priority: 'low',
    createdAt: '2024-11-03T16:20:00Z',
  },
  {
    id: 'notif8',
    userId: 'u1',
    type: 'course',
    title: '课程章节更新',
    content: '线性代数基础课程新增"特征值与特征向量"章节。',
    link: '/courses/c1',
    isRead: true,
    priority: 'normal',
    createdAt: '2024-10-20T10:00:00Z',
    readAt: '2024-10-20T11:00:00Z',
  },
];

export const mockClasses: Class[] = [
  {
    id: 'class1',
    name: '线性代数A班',
    description: '2024秋季学期线性代数基础班级',
    courseId: 'c1',
    courseName: '线性代数基础',
    teacherId: 'u2',
    teacherName: '李教授',
    semester: '2024秋季',
    studentCount: 3,
    createdAt: '2024-09-01T10:00:00Z',
    updatedAt: '2024-09-01T10:00:00Z',
  },
  {
    id: 'class2',
    name: '微积分精英班',
    description: '2024秋季学期微积分I精英班级',
    courseId: 'c2',
    courseName: '微积分I',
    teacherId: 'u2',
    teacherName: '李教授',
    semester: '2024秋季',
    studentCount: 2,
    createdAt: '2024-09-01T10:00:00Z',
    updatedAt: '2024-09-01T10:00:00Z',
  },
  {
    id: 'class3',
    name: '概率论基础班',
    description: '2024秋季学期概率论与数理统计班级',
    courseId: 'c3',
    courseName: '概率论与数理统计',
    teacherId: 'u2',
    teacherName: '李教授',
    semester: '2024秋季',
    studentCount: 1,
    createdAt: '2024-09-15T10:00:00Z',
    updatedAt: '2024-09-15T10:00:00Z',
  },
];

export const mockClassMembers: ClassMember[] = [
  {
    id: 'cm1',
    classId: 'class1',
    userId: 'u1',
    userName: '张三',
    userEmail: 'zhangsan@example.com',
    studentNumber: '2024001',
    joinedAt: '2024-09-05T10:00:00Z',
    status: 'active',
  },
  {
    id: 'cm2',
    classId: 'class1',
    userId: 'u4',
    userName: '李四',
    userEmail: 'lisi@example.com',
    studentNumber: '2024002',
    joinedAt: '2024-09-05T10:00:00Z',
    status: 'active',
  },
  {
    id: 'cm3',
    classId: 'class1',
    userId: 'u5',
    userName: '王五',
    userEmail: 'wangwu@example.com',
    studentNumber: '2024003',
    joinedAt: '2024-09-10T10:00:00Z',
    status: 'active',
  },
  {
    id: 'cm4',
    classId: 'class2',
    userId: 'u1',
    userName: '张三',
    userEmail: 'zhangsan@example.com',
    studentNumber: '2024001',
    joinedAt: '2024-09-05T10:00:00Z',
    status: 'active',
  },
  {
    id: 'cm5',
    classId: 'class2',
    userId: 'u4',
    userName: '李四',
    userEmail: 'lisi@example.com',
    studentNumber: '2024002',
    joinedAt: '2024-09-05T10:00:00Z',
    status: 'active',
  },
  {
    id: 'cm6',
    classId: 'class3',
    userId: 'u1',
    userName: '张三',
    userEmail: 'zhangsan@example.com',
    studentNumber: '2024001',
    joinedAt: '2024-09-20T10:00:00Z',
    status: 'active',
  },
];