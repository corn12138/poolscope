import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { MintEvidencePanel } from "./MintEvidencePanel";
import type { MintEvidence } from "./model";

const base: MintEvidence = {
  status: "verified",
  reason: "只核验基础账户结构",
  network: "solana-mainnet",
  genesisHash: "mainnet",
  commitment: "finalized",
  slot: 123456,
  checkedAt: "2026-12-04T00:00:00Z",
  owner: "token",
  program: "Token Program",
  decimals: 9,
  supplyRaw: "0",
  mintAuthority: null,
  freezeAuthority: null,
  extensions: [],
};
describe("chain evidence boundaries", () => {
  it("shows revoked authorities only for verified mints", () => {
    render(<MintEvidencePanel evidence={base} demo={false} />);
    expect(screen.getByText("Mint 基础结构已核验")).toBeInTheDocument();
    expect(screen.getAllByText("已撤销")).toHaveLength(2);
    expect(screen.getByText("123,456")).toBeInTheDocument();
  });
  it("keeps unknown authorities unknown", () => {
    render(
      <MintEvidencePanel
        evidence={{ ...base, status: "unknown", reason: "RPC 超时" }}
        demo={false}
      />,
    );
    expect(screen.queryByText("已撤销")).not.toBeInTheDocument();
    expect(screen.getByText("链上核验结果未知")).toBeInTheDocument();
  });
  it("does not endorse Token-2022 extension rules", () => {
    render(
      <MintEvidencePanel
        evidence={{
          ...base,
          program: "Token-2022",
          extensions: ["transferFeeConfig"],
        }}
        demo={false}
      />,
    );
    expect(screen.getByText(/不验证扩展转账限制/)).toBeInTheDocument();
  });
  it("never labels demo data as RPC verified", () => {
    render(<MintEvidencePanel evidence={base} demo={true} />);
    expect(screen.queryByText("Mint 基础结构已核验")).not.toBeInTheDocument();
    expect(screen.getByText(/模拟样本不执行链上查询/)).toBeInTheDocument();
  });
});
