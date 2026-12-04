import { useEffect, useRef, useState } from "react";
import { shortAddress } from "./format";
import { useI18n } from "./i18n/I18n";

export function AddressActions({ address }: { address: string }) {
  const { t } = useI18n();
  const [feedback, setFeedback] = useState<{
    address: string;
    status: "copied" | "failed";
  } | null>(null);
  const active = useRef(0);
  useEffect(
    () => () => {
      active.current++;
    },
    [address],
  );
  async function copy() {
    const id = ++active.current;
    try {
      await navigator.clipboard.writeText(address);
      if (id === active.current) setFeedback({ address, status: "copied" });
    } catch {
      if (id === active.current) setFeedback({ address, status: "failed" });
    }
  }
  // Clipboard completion may arrive after the user queries another mint.
  // Keep feedback attached to its address rather than relabelling the new one.
  const current = feedback?.address === address ? feedback.status : null;
  return (
    <div className="address-actions">
      <code title={address}>{shortAddress(address)}</code>
      <span className="network-label">Solana</span>
      <button
        className="text-button"
        type="button"
        onClick={() => void copy()}
        aria-label={t("复制完整 mint 地址")}
      >
        {current === "copied" ? t("已复制") : t("复制地址")}
      </button>
      <details>
        <summary>{t("完整地址")}</summary>
        <code className="full-address">{address}</code>
      </details>
      <span
        role="status"
        className={current === "failed" ? "copy-feedback" : "sr-only"}
      >
        {current === "copied"
          ? t("地址已复制到剪贴板")
          : current === "failed"
            ? t("复制失败，请展开完整地址手动复制。")
            : ""}
      </span>
    </div>
  );
}
