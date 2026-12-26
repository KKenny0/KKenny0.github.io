// src/data/projects.ts, src/data/writings.json
export const projects = [
  {
    icon: "E6",
    steps: ["会话", "提取决策", "追溯来源"],
    stepsEn: ["Sessions", "Extract Decisions", "Trace Source"],
    name: "Tracework",
    descriptionZh:
      "记录工作里的决定、被放弃的路径和风险边界。从会话捕获到带出处的决策查询，再到日报、周报与月度回顾，让后来的自己能沿着证据还原当时的判断。",
    descriptionEn:
      "Captures engineering decisions, discarded alternatives, and risk boundaries. Moves from session capture to provenance-backed decision search and daily, weekly, and monthly reviews so future you can reconstruct why a call was made.",
    url: "https://github.com/KKenny0/Tracework",
    language: "Python",
  },
  {
    icon: "E1",
    steps: ["剧本", "拆分镜头", "视频提示词"],
    stepsEn: ["Script", "Shot Split", "Video Prompts"],
    name: "Script-Weaver",
    descriptionZh:
      "由 Agent 驱动的剧本与分镜引擎，提供网页工作台和 CLI，生成可编辑的剧本、分镜及 AI 视频提示词。",
    descriptionEn:
      "An agent-driven script and storyboard engine with both a web workbench and CLI, producing editable scripts, shot lists, and AI video prompts.",
    url: "https://github.com/KKenny0/script-weaver",
    language: "Python",
  },
  {
    icon: "S3",
    steps: ["笔记", "版式", "日夜阅读"],
    stepsEn: ["Notes", "Typography", "Day & Night"],
    name: "Kami Reader",
    descriptionZh:
      "为长时间阅读和写作设计的 Obsidian 主题。以暖纸色、墨蓝层级和衬线正文，让笔记回到内容本身，同时提供完整的浅色与深色外观。",
    descriptionEn:
      "An Obsidian theme crafted for long reading and writing sessions. Warm parchment tones, ink-blue hierarchy, and serif prose keep attention on the text, with complete light and dark modes.",
    url: "https://github.com/KKenny0/obsidian-kami",
    language: "CSS",
  },
  {
    icon: "S2",
    steps: ["长文", "分组排版", "导出卡片"],
    stepsEn: ["Longform", "Layout", "Export Card"],
    name: "card-skill",
    descriptionZh:
      "把文章、笔记和技术决策，做成可直接发布的卡片：封面、海报、解释图、白板、手绘笔记与长文笔记。每种模式只保留一种个人纸感样式，每次导出前都做视觉检查。",
    descriptionEn:
      "Turns articles, notes, and technical decisions into ready-to-share cards: covers, posters, explainers, whiteboards, sketchnotes, and longform cards—each with a restrained paper look and visual checks before export.",
    url: "https://github.com/KKenny0/card-skill",
    language: "JavaScript",
  },
  {
    icon: "E3",
    steps: ["本地检测", "人工复核", "清理画面"],
    stepsEn: ["Local Detect", "Human Review", "Clean Frame"],
    name: "VideoWipe",
    descriptionZh:
      "已经烧录进画面里的字幕和水印，会影响素材的再次使用。VideoWipe 将本地检测、人工复核与清理串成工作流，并提供 Python API、网页界面和命令行入口。",
    descriptionEn:
      "Burned-in subtitles and watermarks get in the way of reusing footage. VideoWipe chains local detection, human review, and frame restoration into one workflow with a Python API, web UI, and CLI.",
    url: "https://github.com/KKenny0/videowipe",
    language: "Python",
  },
  {
    icon: "S5",
    steps: ["材料", "组织证据", "写作初稿"],
    stepsEn: ["Sources", "Organize Evidence", "Draft"],
    name: "weave",
    descriptionZh:
      "面向 Claude Code 和 Codex 的目标驱动研究与写作技能。围绕问题和混合材料补足证据，写成重点清楚、适合目标读者的初稿，保留来源、分歧与结论边界。",
    descriptionEn:
      "A goal-driven research and writing skill for Claude Code and Codex. Fills evidence gaps across mixed sources and drafts focused pieces for the target reader while preserving citations, disagreements, and conclusion boundaries.",
    url: "https://github.com/KKenny0/weave",
    language: "PowerShell",
  },
];
export const articles = [
  {
    id: "2067243428048532935",
    title: "伴读 · AI 智能体上下文工\u2060程：Manus 构建实践与启示",
    url: "https://zhuanlan.zhihu.com/p/2067243428048532935",
    date: "2026-08",
    teaser:
      "从 Manus 的构建实践出发，理解为何利用前沿模型的上下文学习、把工程重心放在模型外部，是打造可靠 AI 智能体的关键路线。",
    teaserEn:
      "Drawing from Manus's engineering lessons on why leaning into in-context learning and focusing engineering effort outside model weights builds more reliable AI agents.",
    source: "知乎",
    topic: "context",
  },
  {
    id: "2072291792742098269",
    title: "伴读：Perplexity 团队如何设计 Agent\u00a0Skill？",
    url: "https://zhuanlan.zhihu.com/p/2072291792742098269",
    date: "2026-08",
    teaser:
      "Perplexity Agents 团队把 Skill 质量视作代码质量，但指出软件工程惯例未必适用于 Skill 开发，并总结上下文效率与例外处理的设计取舍。",
    teaserEn:
      "How the Perplexity Agents team treats skill quality like code quality while noting where traditional software habits diverge—covering context efficiency and exception handling.",
    source: "知乎",
    topic: "agents",
  },
  {
    id: "2060715503174341318",
    title:
      "Codex 为什么要和 ChatGPT 融合：实现成本下降之后，知识工作的中心变成了什么",
    url: "https://zhuanlan.zhihu.com/p/2060715503174341318",
    date: "2026-07",
    teaser:
      "当实现想法的成本持续下降，产品与知识工作的瓶颈会从执行转向选择、取舍、协调和判断，这也解释了 Codex 与 ChatGPT 融合的方向。",
    teaserEn:
      "As implementation costs keep dropping, the bottleneck in knowledge work shifts from execution to selection, trade-offs, coordination, and judgment.",
    source: "知乎",
    topic: "agents",
  },
  {
    id: "2062215260971521921",
    title: "Anthropic 提出的 J-space 真正证明了什么？",
    url: "https://zhuanlan.zhihu.com/p/2062215260971521921",
    date: "2026-07",
    teaser:
      "Anthropic 的实验显示，模型直接续写一种语言与回答语言类别时，可能调用不同的内部路径，由此重新审视 J-space 真正证明了什么。",
    teaserEn:
      "A closer look at Anthropic's J-space experiments showing how continuing text in a language versus naming that language can take different internal circuits.",
    source: "知乎",
    topic: "context",
  },
  {
    id: "2064505443020493922",
    title: "伴读：你能读懂的强化学习",
    url: "https://zhuanlan.zhihu.com/p/2064505443020493922",
    date: "2026-07",
    teaser:
      "从 ChatGPT、AlphaGo 到 DeepSeek-R1，解释强化学习为何不只依赖海量数据，更通过奖励反馈让模型在试错中学习。",
    teaserEn:
      "An accessible walkthrough from AlphaGo and ChatGPT to DeepSeek-R1 on how reward feedback lets models learn through trial and error beyond raw pretraining data.",
    source: "知乎",
    topic: "agents",
  },
  {
    id: "2062205073929852736",
    title: "Anthropic 提出的 J-space 又是个什么东西？",
    url: "https://zhuanlan.zhihu.com/p/2062205073929852736",
    date: "2026-07",
    teaser:
      "一个语言模型识别出文本是西班牙语，可以直接续写，也可以回答语言类别。Anthropic 的实验发现，这两种任务可能经过不同的内部路径。",
    teaserEn:
      "Introducing Anthropic's J-space concept through a concrete case: why recognizing Spanish to continue writing vs. stating its name can follow separate internal paths.",
    source: "知乎",
    topic: "context",
  },
  {
    id: "2060032007506334292",
    title: "Agent Memory Systems：用四个控制面看懂长期记忆",
    url: "https://zhuanlan.zhihu.com/p/2060032007506334292",
    date: "2026-07",
    teaser:
      "把 Agent 记忆从容器清单重新画成四个控制面，解释相同存储组件为何会形成完全不同的长期记忆系统。",
    teaserEn:
      "Reframing agent memory from a list of storage buckets into four control planes to explain why identical databases produce very different long-term memory behavior.",
    source: "知乎",
    topic: "memory",
  },
  {
    id: "2058836696989430641",
    title: "文件系统即新数据库：我为 AI 智能体构建个人操作系统之路【译·读】",
    url: "https://zhuanlan.zhihu.com/p/2058836696989430641",
    date: "2026-07",
    teaser:
      "从文件系统出发构建 AI 智能体的个人操作系统，让跨会话的记忆、声音与判断不再随着一次对话结束而消失。",
    teaserEn:
      "Annotated translation on using a plain filesystem as a personal OS substrate so an agent's memory, voice, and judgment survive across sessions.",
    source: "知乎",
    topic: "memory",
  },
  {
    id: "2056779362637197627",
    title: "Hermes Agent 深度解析",
    url: "https://zhuanlan.zhihu.com/p/2056779362637197627",
    date: "2026-07",
    teaser:
      "沿着源码拆解 Hermes Agent 从提示词拼接、上下文压缩到多平台网关的完整技术链路，并对应到实际实现。",
    teaserEn:
      "A source-code walkthrough of Hermes Agent from prompt assembly and context compaction to its multi-platform gateway.",
    source: "知乎",
    topic: "agents",
  },
  {
    id: "2049593726360721196",
    title: "Agent 搜索系统的盲区",
    url: "https://zhuanlan.zhihu.com/p/2049593726360721196",
    date: "2026-06",
    teaser:
      "以智能体检索历史对话为例，解析依赖 grep 的搜索方案为何会在海量记录、语义改写和跨会话查询中暴露盲区。",
    teaserEn:
      "Using conversation history retrieval to show where grep-based agent search breaks down under scale, paraphrasing, and cross-session queries.",
    source: "知乎",
    topic: "agents",
  },
  {
    id: "2046699626565219617",
    title: "ChatGPT 的 Dreaming 记忆做了什么",
    url: "https://zhuanlan.zhihu.com/p/2046699626565219617",
    date: "2026-06",
    teaser:
      "以 ChatGPT 记忆功能为起点，分析 AI 记忆系统面临的三重困境：存储、检索与遗忘的工程挑战。",
    teaserEn:
      "Starting from ChatGPT's memory design to unpack the three core engineering tensions in AI memory: storage, retrieval, and forgetting.",
    source: "知乎",
    topic: "memory",
  },
  {
    id: "2044166992513520802",
    title: "Beyond the Prompt：Claude Code 深度指南",
    url: "https://zhuanlan.zhihu.com/p/2044166992513520802",
    date: "2026-05",
    teaser:
      "从验证、规划、配置三个维度整理 Claude Code 进阶使用模式，覆盖日常开发到团队协作的完整工作流。",
    teaserEn:
      "Practical patterns for Claude Code across verification, planning, and configuration—from solo development to team workflows.",
    source: "知乎",
    topic: "agents",
  },
  {
    id: "2036754568097296982",
    title: "Claude Code: Session, Context 和 Memory 管理机制深度解析",
    url: "https://zhuanlan.zhihu.com/p/2036754568097296982",
    date: "2026-05",
    teaser:
      "基于源码分析 Claude Code 的 Session/Context/Memory 三层架构设计，理解 AI 编程助手如何管理工作状态。",
    teaserEn:
      "Source-based breakdown of Claude Code's three-layer Session, Context, and Memory architecture for managing working state.",
    source: "知乎",
    topic: "context",
  },
  {
    id: "2031687123431051328",
    title: "Claude Code Compact 机制研究：从上下文压缩到可恢复代理记忆",
    url: "https://zhuanlan.zhihu.com/p/2031687123431051328",
    date: "2026-05",
    teaser:
      "拆解 Claude Code 如何在上下文窗口接近极限时进行压缩，以及恢复会话时如何从摘要重建工作记忆。",
    teaserEn:
      "How Claude Code compacts near-full context windows and reconstructs working memory from summaries when resuming a session.",
    source: "知乎",
    topic: "context",
  },
  {
    id: "2026240034802528822",
    title: "为什么同样的模型在 Hermes 上比在 OpenClaw 上更聪明？",
    url: "https://zhuanlan.zhihu.com/p/2026240034802528822",
    date: "2026-04",
    teaser:
      "相同模型、不同平台，输出质量差异背后的系统性原因：工具链设计、系统提示策略、以及上下文管理的隐性影响。",
    teaserEn:
      "Why the same underlying model performs differently across platforms: tool design, system prompt strategy, and hidden context-management choices.",
    source: "知乎",
    topic: "agents",
  },
  {
    id: "2023716322018619767",
    title: "Claude Code 完全拆解：从 52\u00a0万行源码看 AI 编程助手的架构设计",
    url: "https://zhuanlan.zhihu.com/p/2023716322018619767",
    date: "2026-04",
    teaser:
      "逐层拆解 Claude Code 的架构：从 CLI 入口到 Agent 循环，从工具调用到上下文管理，还原一个 AI 编程助手的完整设计。",
    teaserEn:
      "A layer-by-layer architectural breakdown of Claude Code—from CLI entrypoint and agent loop to tool invocation and context management.",
    source: "知乎",
    topic: "agents",
  },
];
