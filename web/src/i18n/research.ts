export const researchMessages: Record<string, string> = {
  可复核研究简报: "Reproducible research brief",
  "这些数字，支持什么结论？": "What do these observations tell us?",
  "↓ 下载英文简报": "↓ Download English brief",
  "模拟样本 · 以下结论仅用于展示方法":
    "Synthetic sample · Demonstrating the method only",
  "旧快照 · 请刷新后再使用结论，原取回时间未变":
    "Old snapshot · Refresh before using these findings; original retrieval time retained",
  "01 / 单池依赖": "01 / SINGLE-POOL DEPENDENCE",
  "移除最大池后，样本还剩": "Excluding the largest pool leaves",
  流动性: "of sample liquidity",
  最大池占已知总额的: "That pool contributes",
  "%。这是对单个池的依赖程度，不是提款或成交模拟。":
    "% of the known total. This measures dependence on one observation, not a withdrawal or trade simulation.",
  暂不能计算单池依赖: "Not enough data to measure dependence",
  "没有正的已知流动性总额；未知值没有被补成零。":
    "There is no positive known liquidity total. Unknown values have not been replaced with zero.",
  已知流动性覆盖: "Known liquidity:",
  "池 · 仅当前页样本": "pools · First-page sample only",
  "02 / 报价一致性": "02 / PRICE AGREEMENT",
  个有效报价偏离中位数超过: "usable prices differ from the median by more than",
  未加权中位数: "Unweighted median:",
  "先核查下面的池，再解释价格差。":
    "Check these source pools before interpreting the price difference.",
  "样本内未触发此筛查条件；不代表价格或池子安全。":
    "No pool triggered this screen. This does not verify prices or pool safety.",
  完整: "All",
  "个池的地址和偏差见下载简报。":
    "flagged pool addresses and deviations are included in the downloaded brief.",
  "报价样本不足，暂不判断一致性": "Not enough prices to assess agreement",
  "至少需要两个正价格；缺失和零价格不参与中位数计算。":
    "At least two positive prices are needed. Missing and zero prices are excluded from the median.",
  正价格覆盖: "Positive prices:",
  "池 · 10% 是筛查阈值，不是安全标准":
    "pools · 10% is a screening threshold, not a safety standard",
  查看计算方法与结论边界: "Calculation method and limits",
  "剩余比例 =（已知流动性总额 − 最大池流动性）/ 已知总额。仅移除该池的样本记录，不预测实际资金变化。":
    "Remaining share = (known liquidity total − largest pool liquidity) / known total. This removes one sample observation, not actual funds.",
  "价格按正值排序；偶数样本取中间两值的精确平均数。偏离 = |价格 − 中位数| / 中位数，严格大于 10% 才计入。小池与大池权重相同；同一索引商的多池数据不构成独立来源验证。":
    "Sort positive prices; for even samples, take the exact midpoint of the two middle values. Deviation = |price − median| / median, strictly above 10%. Thin and deep pools have equal weight. Agreement within one indexer is not independent-source confirmation.",
  只分析第一页最多: "Only the first page of up to",
  "个池。Mint 基础结构核验不能证明池储备或报价真实；未计入手续费、滑点和索引延迟。简报为确定性计算，原始值和时间保留在导出内。":
    "pools is analyzed. Mint verification does not attest reserves or prices. Fees, slippage and indexing delay are not modelled. Findings are deterministic; original values and timestamps are retained in the export.",
  "· 取回于": "· Retrieved at",
  "模拟池：": "Synthetic pool: ",
  "证据：": "Evidence: ",
};
