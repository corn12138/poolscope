export const comparisonMessages: Record<string, string> = {
  "快照无法比较。": "These snapshots cannot be compared.",
  快照对比: "Snapshot comparison",
  "比较两次观测 ↗": "Compare two observations ↗",
  "先导出两次查询结果，再选择较早的 A 和较新的 B。按同一 mint、同一来源、精确池地址比较。":
    "Export two observations, then choose an earlier A and later B. Compare the same mint and source, matching pools by exact address.",
  "本地导入 · 文件不会上传 · 未校验文件真实性":
    "Local files · Never uploaded · Authenticity not verified",
  "快照 A · 较早基线": "Snapshot A · Earlier baseline",
  "快照 B · 较新观测": "Snapshot B · Later observation",
  "选择两份兼容快照后显示逐池差异；相同查询时间的缓存结果不会被当作新观测。":
    "Choose two compatible snapshots to see changes. Cached results with the same retrieval time do not count as a new observation.",
  "单份 JSON，最大 1 MiB；仅在当前页面保留。":
    "One JSON file, up to 1 MiB. Kept only in this page.",
  清空: "Clear",
  "正在读取本地文件…": "Reading local file…",
  个样本池: "sampled pools",
  原始查询时间: "Original retrieval time",
  "此文件导出时已标记为旧数据。":
    "This file was already marked stale when exported.",
  "旧版导出未声明网络；按 PoolScope Solana 格式解读，未独立核验。":
    "Legacy export without a network declaration. Interpreted as PoolScope Solana data; not independently verified.",
  "原始数据提示（": "Original data notes (",
  两份样本共有: "Present in both samples",
  "仅 B 样本出现": "Only in sample B",
  "仅 A 样本出现": "Only in sample A",
  共有池: "Shared pools",
  "仅 B 出现": "Only in B",
  "仅 A 出现": "Only in A",
  "两份快照都没有收录池子，无法计算逐池变化。":
    "Neither snapshot contains indexed pools, so per-pool changes cannot be calculated.",
  "快照逐池差异表，可横向滚动":
    "Per-pool snapshot comparison, scroll horizontally",
  "快照 A 到 B 的样本池变化；百分比以 A 为基线":
    "Pool changes from snapshot A to B; percentages use A as the baseline",
  "池子 / 地址": "Pool / address",
  样本覆盖: "Sample coverage",
  "价格 A → B": "Price A → B",
  价格变化: "Price change",
  "池总流动性 A → B": "Pool liquidity A → B",
  流动性变化: "Liquidity change",
  "“仅 A / B 出现”表示第一页样本覆盖变化，不证明池子已创建或关闭。流动性变化不等于净资金流入；两次价格也不是可同时执行的报价。":
    "“Only in A / B” means a change in first-page coverage, not proof that a pool opened or closed. Liquidity change is not net capital flow, and the two prices are not simultaneous executable quotes.",
};
