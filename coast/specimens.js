// @ts-check
// Dual-track 12-specimen ledger (E1-E6 Engineering Rationality x S1-S6 Self-Custody)
// with 12 distinct 16x16 multi-tone pixel item icons built for pixelcore's UiBatch.

import { makeIcon } from './engine/ui/ui.js';

// Shared palette colors for crisp 16x16 pixel icons (hue-shifted dark -> mid -> light -> highlight)
const IC = {
  '#': 0x171418, // deep warm ink outline
  'k': 0x2d2730, // slate dark
  'g': 0x626b7c, // steel mid
  's': 0xa8b4c4, // steel light
  'w': 0xf6efe2, // warm paper white
  'p': 0xdccaa8, // parchment mid
  'd': 0x9c8260, // parchment shade
  'B': 0x173a75, // cobalt dark
  'b': 0x2a62b5, // cobalt mid
  'c': 0x6ba6eb, // cobalt bright
  'R': 0x82261c, // terracotta dark
  'r': 0xc84b31, // terracotta mid
  'o': 0xf08a58, // coral light
  'G': 0x16544c, // teal dark
  't': 0x268a7d, // teal mid
  'm': 0x6fd4c0, // mint bright
  'A': 0x7a4814, // amber dark
  'a': 0xc88228, // amber mid
  'y': 0xf5cb6e, // gold light
  'v': 0x4ca662, // green ok
};

function icon16(rows) {
  return makeIcon(rows.join('/'), IC);
}

export const SPECIMEN_ICONS = {
  // E1: Control Loop Circuit Matrix
  E1: icon16([
    '................',
    '..############..',
    '.#BBBBBBBBBBBB#.',
    '.#BccccbbbbbbB#.',
    '.#Bc##b##b##bB#.',
    '.#Bb#y#bb#c#bB#.',
    '.#Bb###cc###bB#.',
    '.#BbbbbccbbbbB#.',
    '.#Bb###cc###bB#.',
    '.#Bb#c#bb#y#bB#.',
    '.#Bb##bbbb##bB#.',
    '.#BbbbbbbbbbbB#.',
    '.#BBBBBBBBBBBB#.',
    '..############..',
    '................',
    '................',
  ]),
  // S1: Bamboo Boat / Oar & Horizon (Musashi)
  S1: icon16([
    '................',
    '........##......',
    '.......#y#......',
    '......#ya#......',
    '.....#ywa#......',
    '....#ywwa#......',
    '...#ywwwa#......',
    '....###a##......',
    '.......#........',
    '.##############.',
    '.#AaaaaaaaaaaA#.',
    '..#AAaaaaaaAA#..',
    '...##########...',
    '.GGttmmttmmttGG.',
    '................',
    '................',
  ]),
  // E2: Brass State-Lock Padlock
  E2: icon16([
    '................',
    '.....######.....',
    '....#ssssss#....',
    '...#sk####ks#...',
    '...#sk#..#ks#...',
    '...#sk#..#ks#...',
    '..############..',
    '.#AyyyyyyyyyyA#.',
    '.#AyaaaaaaaayA#.',
    '.#Aaa##bb##aaA#.',
    '.#Aaa#bccb#aaA#.',
    '.#Aaa##bb##aaA#.',
    '.#Aaaa#bb#aaaA#.',
    '.#AAAAAAAAAAAA#.',
    '..############..',
    '................',
  ]),
  // S2: Vermilion Ink Seal Stamp
  S2: icon16([
    '................',
    '......####......',
    '.....#oooo#.....',
    '.....#rrrr#.....',
    '......#RR#......',
    '......#RR#......',
    '....########....',
    '...#RooooooR#...',
    '..#RrrrrrrrrR#..',
    '..#RrwrrrwrRR#..',
    '..#RrrrrrrrRR#..',
    '..#RrwrrwrrRR#..',
    '..#RRRRRRRRRR#..',
    '..############..',
    '................',
    '................',
  ]),
  // E3: Brass Optical Eraser Loupe
  E3: icon16([
    '................',
    '....######......',
    '...#AyyyyA#.....',
    '..#AyccwwyA#....',
    '..#Acwcccca#....',
    '..#Accbbbca#....',
    '..#Acbbbbba#....',
    '..#AabbbbaA#....',
    '...#AaaaaA##....',
    '....######A#....',
    '.........#Aa#...',
    '..........#Aa#..',
    '...........#Aa#.',
    '............##..',
    '................',
    '................',
  ]),
  // S3: Open Hand-Written Notebook
  S3: icon16([
    '................',
    '..#####..#####..',
    '.#wwwww##wwwww#.',
    '.#wdddw##wdddw#.',
    '.#wwwww##wwwww#.',
    '.#wdddw##wdddw#.',
    '.#wwwww##wrrww#.',
    '.#wdddw##wrrdw#.',
    '.#wwwww##wwwww#.',
    '.#wpppw##wpppw#.',
    '.#ddddd##ddddd#.',
    '.#RRRRRRRRRRRR#.',
    '..#####r######..',
    '.......r........',
    '................',
    '................',
  ]),
  // E4: 3.5-inch Checkpoint Floppy Disk
  E4: icon16([
    '................',
    '..###########...',
    '.#Bbb#ssss#bb#..',
    '.#Bbb#s##s#bb##.',
    '.#Bbb#ssss#bbb#.',
    '.#Bbb######bbb#.',
    '.#Bbbbbbbbbbbb#.',
    '.#Bb########bb#.',
    '.#Bb#wwwwww#bb#.',
    '.#Bb#wccccw#bb#.',
    '.#Bb#wwwwww#bb#.',
    '.#Bb#wvvvvv#bb#.',
    '.#BB########BB#.',
    '..############..',
    '................',
    '................',
  ]),
  // S4: Stone Column / Meditations Pillar
  S4: icon16([
    '................',
    '..############..',
    '.#wwwwwwwwwwww#.',
    '..#dddddddddd#..',
    '...#wppddppw#...',
    '...#wppddppw#...',
    '...#wppddppw#...',
    '...#wppddppw#...',
    '...#wppddppw#...',
    '...#wppddppw#...',
    '...#wppddppw#...',
    '..#pppppppppp#..',
    '.#dddddddddddd#.',
    '..############..',
    '................',
    '................',
  ]),
  // E5: Evidence Audit Scale & Tag
  E5: icon16([
    '................',
    '.......##.......',
    '......#yy#......',
    '..############..',
    '.#y#...##...#y#.',
    '.#.#...##...#.#.',
    '#r#r#..##..#b#b#',
    '#rrr#..##..#bbb#',
    '.###...##...###.',
    '.......##.......',
    '.......##.......',
    '.....######.....',
    '....#AyyyyA#....',
    '...##########...',
    '................',
    '................',
  ]),
  // S5: Razor Feather / Quill
  S5: icon16([
    '................',
    '..........####..',
    '........##wwww#.',
    '.......#wwpppw#.',
    '......#wwppdd#..',
    '.....#wwppdd#...',
    '....#wwppdd#....',
    '...#wwp#dd#.....',
    '..#wwp#dd#......',
    '..#wp#dd#.......',
    '..#p#dd#........',
    '..##dd#.........',
    '.#k##...........',
    '.##.............',
    '................',
    '................',
  ]),
  // E6: Layered File-System Drawer
  E6: icon16([
    '................',
    '..############..',
    '.#GttttttttttG#.',
    '.#GtmmmmmmmmtG#.',
    '.#Gt##yyyy##tG#.',
    '.#GttttttttttG#.',
    '.##############.',
    '.#GttttttttttG#.',
    '.#GtmmmmmmmmtG#.',
    '.#Gt##yyyy##tG#.',
    '.#GttttttttttG#.',
    '.#GGGGGGGGGGGG#.',
    '..############..',
    '................',
    '................',
  ]),
  // S6: Botanical Pressed Leaf (Rousseau)
  S6: icon16([
    '................',
    '.........####...',
    '.......##mmmm#..',
    '......#mmtttt#..',
    '.....#mmtGttt#..',
    '....#mmtGttt#...',
    '...#mmtGttt#....',
    '...#mtGttt#.....',
    '...#tGttt#......',
    '...#Gttt#.......',
    '..#G###.........',
    '.#G#............',
    '.##.............',
    '................',
    '................',
    '................',
  ]),
};

export const SPECIMEN_PAIRS = [
  {
    pairIndex: 1,
    theme: '全局控制与局部视野',
    e: {
      id: 'E1',
      short: '受控循环',
      title: '受控循环与客观证据矩阵',
      source: '2026-11-15 Agent Loop 与工作流架构边界',
      excerpt: '模型的主观陈述与系统的客观验收相互独立；宏观阶段流转与资源预算由确定性代码固化，动态 Agent Loop 收敛在局部节点探索未知路径。',
      location: '04_LIBRARY 书架',
      initial: true,
    },
    s: {
      id: 'S1',
      short: '观之眼',
      title: '观之眼与弃舟登岸（《五轮书》）',
      source: '2026-10-07 你不是不努力，你只是把工具当成了道',
      excerpt: '过度执迷局部技巧的人视线被见之眼锁死，紧盯刀刃翻飞却看不清脚下斜坡；工具只是渡河的船筏，渡过溪流后理应放下轻舟继续前行。',
      location: '04_LIBRARY 书架',
      initial: true,
    },
  },
  {
    pairIndex: 2,
    theme: '外部约束与反均值坍缩',
    e: {
      id: 'E2',
      short: '状态锁笼子',
      title: '搭笼子：把错题写成环境机制',
      source: '2026-04-05 AI 编程的新范式 + 互动剧系统卡 01',
      excerpt: '同一模型换一套工作环境（Harness），基准成功率从 42% 升至 78%；互动剧状态锁在落稿前拦截冲突，将多分支扩写交付率推进至 99.6%。',
      location: '00_DOSSIER 档案匣',
      initial: true,
    },
    s: {
      id: 'S2',
      short: '反均值坍缩',
      title: '拒绝正态分布均值坍缩与工具化',
      source: '2026-10-21 如何避免均值坍缩',
      excerpt: '默认用法拉高了及格线，同时用统计学引力把产出拉向同质化均值；工具无法替人类承担现实追责，保留必要难度与完全解释权是人的立身之本。',
      location: '04_LIBRARY 书架',
      initial: true,
    },
  },
  {
    pairIndex: 3,
    theme: '物理坐标校准与一手经验',
    e: {
      id: 'E3',
      short: '物理像素',
      title: '从语义 Token 到物理像素对齐',
      source: '2026-11-06 Computer-Use 实现 + VideoWipe',
      excerpt: '模型思维停留在离散语义符号，真实界面则是连续二维物理像素矩阵；消除隐式缩放失配与烧录噪声，动作才能落到实处。',
      location: '01_VIDEOWIPE 灯箱',
      initial: false,
    },
    s: {
      id: 'S3',
      short: '一手经验',
      title: '拆解旧模型，走出二手生活',
      source: '2026-09-15 余想：把生活重新变成自己的',
      excerpt: '借用现成说辞省去了从一手经验组织判断的成本；旧认知模型用顺手后会本能抹平异常，唯有直面事实与旧解释的冲突，判断力才开始更新。',
      location: '02_PROJECTS 手稿本',
      initial: false,
    },
  },
  {
    pairIndex: 4,
    theme: '中断自愈与自己站稳',
    e: {
      id: 'E4',
      short: '断点续跑',
      title: '分段持久化与断点幂等续跑',
      source: '2026-09-28 Resume Idempotency + 漫剧系统卡 02',
      excerpt: '长周期任务将阶段进度显式落盘，遭遇外部波动自动挂起，恢复后从最近检查点无缝接续，支撑 20 集 1,621 次请求完赛（问题率降至 9.53%）。',
      location: '00_DOSSIER 档案匣',
      initial: false,
    },
    s: {
      id: 'S4',
      short: '自己站稳',
      title: '收回外部依附，自己站稳（《沉思录》）',
      source: '2026-10-29 拆书：沉思录卷一至卷三',
      excerpt: '向师友学习是为了看清处事标尺，面对摩擦与有限时间时无人能代做决断；停止把安宁押在他人评价上，做好眼前分内之事。',
      location: '04_LIBRARY 书架',
      initial: false,
    },
  },
  {
    pairIndex: 5,
    theme: '记录弃选边界与自我限度',
    e: {
      id: 'E5',
      short: '证据边界',
      title: '报告靠标明自己停在哪里赢得信任',
      source: 'Tracework 与 weave 深度工程案例',
      excerpt: '同步保留被放弃的路径与风险边界；公开材料出现 84 讲与 87 讲差异时原样保留两数并划清核查范围，记录不足时明确报出证据缺口。',
      location: '02_PROJECTS 手稿本',
      initial: false,
    },
    s: {
      id: 'S5',
      short: '自我限度',
      title: '剃刀锋刃上的自我限度（《刀锋》）',
      source: '2026-11-03 拆书：刀锋',
      excerpt: '拉里放下度人执念，把财产散尽归于普通劳作；看清自我的限度并放弃强求改造他人，方能在纷繁人间守住内在清明。',
      location: '04_LIBRARY 书架',
      initial: false,
    },
  },
  {
    pairIndex: 6,
    theme: '跨会话记忆与存在之感',
    e: {
      id: 'E6',
      short: '文件记忆',
      title: '文件系统即跨会话长期记忆底座',
      source: '2026-07-09 文件系统与智能体记忆系统',
      excerpt: '将记忆重绘为四个控制面，以本地文件系统承载跨会话的声音、规则与上下文，配合跨集线索聚合（1,285s -> 24s）抵抗单次会话失忆。',
      location: '00_DOSSIER 档案匣',
      initial: false,
    },
    s: {
      id: 'S6',
      short: '存在之感',
      title: '脱离算法流的心灵漫步（晚年卢梭）',
      source: '2026-10-18 拆书：孤独漫步者的遐想',
      excerpt: '斩断对外界毁誉和注意力收割的依附，在非功利的漫步与植物观察中凝聚当下生命气息，抵达自足的存在之感。',
      location: '06_SANCTUARY 标本匣',
      initial: false,
    },
  },
];

export const ENGINEERING_SYSTEMS = [
  {
    id: 'sys-01',
    code: '01 · 2026',
    title: '多分支互动剧创作系统',
    metric: '99.6% 交付 · -76.8% 耗时',
    img: './assets/media/sys-01-story-light.webp',
    summary: '模型读写情节，代码显式维护分支状态并在落稿前校验冲突；对话编辑按需检索相关场景事实（完成度 94.25%）。',
    specimenId: 'E2',
    actionLabel: '复核状态锁闸门（收录 E2）',
  },
  {
    id: 'sys-02',
    code: '02 · 2026',
    title: 'AI 漫剧与多镜头生成',
    metric: '问题率 18% -> 9.53% · 20 集续跑',
    img: './assets/media/sys-02-storyboard-light.webp',
    summary: '固定样例集单镜头独立评测门禁，分段落盘检查点，支撑单次 1,621 请求长任务遇波动自动续跑完赛。',
    specimenId: 'E4',
    actionLabel: '触发断点续跑核验（收录 E4）',
  },
  {
    id: 'sys-03',
    code: '03 · 2025-2026',
    title: '短剧角色消歧与片段检索',
    metric: '1,285s -> 24s (~54×) · 授权专利',
    img: './assets/media/sys-03-identity-light.webp',
    summary: '10 集跨集联合核对角色身份线索，为候选片段组合检索与去重设计专用数据结构（第一发明人授权发明专利）。',
    specimenId: 'E6',
    actionLabel: '核验跨集线索索引（收录 E6）',
  },
  {
    id: 'sys-04',
    code: '04 · 2024',
    title: '结构化知识检索与引文溯源',
    metric: '~90% 准确率 · Kotaemon 贡献',
    img: './assets/media/sys-04-rag-light.webp',
    summary: '检索保留文档章节与表格层级并融合多路重排信号，问答结论逐处回指源文档证据位置（支撑算法备案与 Kotaemon 上游合并）。',
    specimenId: 'E5',
    actionLabel: '核查引文证据边界（收录 E5）',
  },
];
