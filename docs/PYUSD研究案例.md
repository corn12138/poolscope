# PYUSD：报价接近，不代表流动性分散

这是一次可复算的产品案例，不是对 PYUSD 当前市场的判断。样本来自 2026-12-04 08:06:24.415479237 UTC 的 CoinGecko API 第一页。使用者是需要解释 Solana 代币流动性结构的研究者。

## 问题与观察

“价格看起来都接近 1 美元，是否说明流动性也足够分散？”这两个问题需要不同证据。

| 观察项 | 此次快照的结果 |
| --- | --- |
| mint | `2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo` |
| 已收录样本 | 20 个池，仅第一页 |
| 非负已知流动性 | 19 / 20；缺失的 1 个池不按零处理 |
| 已知流动性总额 | 34,357,473.2942 USD，索引商报告的整池值 |
| 最大池 | Orca 的 PYUSD / USDC，`9tXiuRRw7kbejLhZXtxDxYs2REe43uH2e7k1kocgdM9B` |
| 最大池报告流动性 | 17,909,054.1428 USD |
| 移除最大池这一条记录后 | 16,448,419.1514 USD，占原已知总额 47.8744% |
| 正价格覆盖 | 20 / 20 |
| 未加权价格中位数 | 1.0017828357 USD |
| 严格偏离中位数超过 10% | 0 / 20 |

本快照支持的结论：没有池触发这个报价筛查条件，但单个池占样本已知流动性约 52.13%。报价接近与单池依赖可以同时存在。研究者可以先检查最大池的来源，再决定是否需要更深入的储备、交易深度和时间序列调查。

它不支持“整个市场有 52.13% 集中在该池”“这些池都安全”“剩余流动性都能成交”或“出现套利机会”。没有完整市场覆盖，也没有独立验证池储备。10% 是当前透明的筛查参数，不是稳定币脱锚或安全判断阈值。

## 复算方法

仓库中的原始证据：`docs/evidence/stage5-preview-pyusd.json`。独立计算输出：`docs/evidence/stage6-pyusd-baseline-recomputed.json`。

从项目根目录运行（Python 3 标准库，无网络、无密钥）：

```bash
python3 scripts/reproduce-brief.py docs/evidence/stage5-preview-pyusd.json
```

流动性按非负、非空值求和；最大值同额时按地址排序。剩余比例为 `(sum - max) / sum * 100`，百分比四舍五入至四位小数。价格只取正值，排序后取中位数，偶数样本使用中间两项的精确平均值。筛查条件严格为 `abs(price - median) * 100 > median * 10`。

页面用 TypeScript BigInt，复算脚本用 Python Decimal，两者的实现独立。原始字符串保留在下载的 Markdown 与 JSON 中；这证明计算可复现，不证明索引商输入一定真实。文件是可编辑、未签名的证据材料。

## 链上核验怎样参与

对应响应记录了 Solana 主网、finalized、PYUSD Token-2022 mint 基础结构和独立取回时间。这有助于核对查询资产的身份与账户类型。它不证明上面的池储备或价格准确；Token-2022 扩展也未做安全审计。RPC 状态未知时应保留未知，不能把行情可用等同于链上核验成功。

## 怎样用作品重新做一次

在最新 Preview 输入相同 mint，阅读“研究简报”，点击“下载英文简报”和“导出快照”。原始时间与当时数值会进入导出；当前结果可能已经变化。用同一脚本重算新 JSON，再把旧、新两份文件放入“快照对比”。只比较同池观测，不把样本出现/消失当成池创建/关闭，也不把流动性差值当成资金净流入。

Data source: [Powered by CoinGecko API](https://www.coingecko.com/en/api/). [最大池来源页面](https://www.geckoterminal.com/solana/pools/9tXiuRRw7kbejLhZXtxDxYs2REe43uH2e7k1kocgdM9B).
