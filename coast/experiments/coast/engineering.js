import { isEn } from "./i18n.js";
import { careerUiEn, stagesEn } from "./career-en.js";

const stages = {
  comic: [
    "把单集剧情交给分镜流程，保留每段原文。",
    "拆分镜头，为每个镜头建立可恢复的生成任务。",
    "生成和评测分开执行，逐镜记录评测结果。",
    "记录依赖关系，节点故障后从中断的步骤恢复。",
  ],
  script: [
    "读取原作，整理人物关系与前文事实。",
    "按剧情选择规划分支，建立节点间的依赖。",
    "把上游已经发生的事件传给后续节点。",
    "在状态确定后同时扩写不同分支，检查生成结果。",
  ],
  editing: [
    "汇总来自不同集的角色和高光片段线索。",
    "按证据权重投票，合并同一角色的不同指代。",
    "比较候选组合的上下界，提前排除无效分支。",
    "通过动态规划，将对白字幕与镜头顺序对齐。",
  ],
  atlas: [
    "视频和剧本文本分别进入分析流程。",
    "根据场景语义生成镜头设计和素材引用。",
    "核对原片时间、剧本原句、人物和对白覆盖。",
    "导出带出处的镜头资产，支持逐镜校对和复用。",
  ],
  copy: [
    "以商品口播原文为改写输入。",
    "将风格画像与口播、改写样例配对。",
    "在 Qwen2.5-7B 上进行监督微调。",
    "分别评估五类风格的改写质量，反馈给下轮训练。",
  ],
  qa: [
    "按文档层级合并片段，保留检索所需的语境。",
    "合并多路检索结果，汇集候选内容。",
    "动态调整过滤阈值，筛选与问题匹配的片段。",
    "结合语义、规则和动态拒答审核生成的回答。",
  ],
  search: [
    "按数据库结构生成 SQL 模板与对应的口语化问法。",
    "通过细粒度对比学习改善句向量匹配效果。",
    "对尚未识别的问题做层级密度聚类。",
    "用多粒度咨询报表回查未识别的原因，更新问法库。",
  ],
};

export function drawing(article, work) {
  const en = isEn();
  const stageMap = en ? stagesEn : stages;
  const flow = article.querySelector(".flow");
  flow.setAttribute(
    "role",
    "group",
  );
  flow.setAttribute(
    "aria-label",
    en ? work.title + careerUiEn.flowLabelSuffix : work.title + "工程流程",
  );
  const note = document.createElement("output");
  note.className = "stage-note";
  flow.after(note);
  const nodes = work.steps.map((step, i) => {
    const button = document.createElement("button");
    const name = document.createElement("span");
    name.textContent = step;
    button.append(name);
    button.onclick = () => choose(i);
    flow.append(button);
    return button;
  });
  function choose(index) {
    for (const [i, node] of nodes.entries()) node.setAttribute("aria-pressed", i === index);
    note.textContent = stageMap[work.id][index];
  }
  choose(0);
  const plate = article.querySelector(".plate");
  if (!plate) return;
  const expand = document.createElement("button");
  expand.className = "drawing-toggle";
  expand.setAttribute("aria-expanded", false);
  expand.textContent = en ? careerUiEn.expandDrawing : "展开图纸";
  plate.before(expand);
  const scroll = document.createElement("div");
  scroll.className = "drawing";
  scroll.tabIndex = -1;
  scroll.setAttribute("role", "region");
  scroll.setAttribute(
    "aria-label",
    en ? work.title + careerUiEn.diagramSuffix : work.title + "流程图",
  );
  plate.replaceWith(scroll);
  scroll.append(plate);
  expand.onclick = () => {
    const wide = scroll.classList.toggle("large");
    scroll.tabIndex = wide ? 0 : -1;
    expand.setAttribute("aria-expanded", wide);
    expand.textContent = wide
      ? (en ? careerUiEn.collapseDrawing : "收起图纸")
      : (en ? careerUiEn.expandDrawing : "展开图纸");
    if (!wide) scroll.scrollLeft = 0;
  };
}
