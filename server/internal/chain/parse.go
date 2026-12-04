package chain

import (
	"encoding/json"
	"poolscope/internal/domain"
	"strconv"
)

type accountResult struct {
	Context struct {
		Slot *uint64 `json:"slot"`
	} `json:"context"`
	Value json.RawMessage `json:"value"`
}

func parseAccount(result accountResult, e domain.MintEvidence) domain.MintEvidence {
	if result.Context.Slot == nil || *result.Context.Slot == 0 || len(result.Value) == 0 {
		e.Reason = "RPC 缺少账户或 slot 字段，无法核验。"
		return e
	}
	e.Slot = result.Context.Slot
	if string(result.Value) == "null" {
		e.Status = "not_found"
		e.Reason = "该 RPC 在此 finalized slot 未查到账户；这不是全局不存在的证明。"
		return e
	}
	var account struct {
		Owner      string          `json:"owner"`
		Executable *bool           `json:"executable"`
		Data       json.RawMessage `json:"data"`
	}
	if json.Unmarshal(result.Value, &account) != nil || !domain.ValidAddress(account.Owner) || account.Executable == nil {
		e.Reason = "RPC 账户结构不完整，无法核验。"
		return e
	}
	e.Owner = account.Owner
	if *account.Executable || (account.Owner != TokenProgram && account.Owner != Token2022Program) {
		e.Status = "not_mint"
		e.Reason = "该账户不属于支持的 Token mint 类型。"
		return e
	}
	var data struct {
		Program string `json:"program"`
		Parsed  struct {
			Type string          `json:"type"`
			Info json.RawMessage `json:"info"`
		} `json:"parsed"`
	}
	// jsonParsed may fall back to base64 for an unsupported parser. Treat it as
	// unknown instead of interpreting raw bytes using the wrong token layout.
	if json.Unmarshal(account.Data, &data) != nil || data.Parsed.Type == "" {
		e.Reason = "RPC 未提供可用的账户解析，暂不能核验类型。"
		return e
	}
	expected := "spl-token"
	if account.Owner == Token2022Program {
		expected = "spl-token-2022"
	}
	if data.Program != expected {
		e.Reason = "Token 程序与解析器标识不一致，无法核验。"
		return e
	}
	// Only documented parser types establish a negative result. A new or
	// malformed parser type is not evidence that the address is not a mint.
	if data.Parsed.Type == "account" || data.Parsed.Type == "multisig" {
		e.Status = "not_mint"
		e.Reason = "该账户是持币账户或多签账户，不是 mint。"
		return e
	}
	if data.Parsed.Type != "mint" {
		e.Reason = "RPC 返回未支持的账户类型，无法核验。"
		return e
	}
	var info struct {
		Decimals        *uint8          `json:"decimals"`
		Supply          *string         `json:"supply"`
		Initialized     *bool           `json:"isInitialized"`
		MintAuthority   json.RawMessage `json:"mintAuthority"`
		FreezeAuthority json.RawMessage `json:"freezeAuthority"`
		Extensions      []struct {
			Extension string `json:"extension"`
		} `json:"extensions"`
	}
	if json.Unmarshal(data.Parsed.Info, &info) != nil || info.Decimals == nil || info.Supply == nil || info.Initialized == nil {
		e.Reason = "Mint 基础字段缺失，无法核验。"
		return e
	}
	if _, err := strconv.ParseUint(*info.Supply, 10, 64); err != nil {
		e.Reason = "Mint supply 字段异常，无法核验。"
		return e
	}
	if !*info.Initialized {
		e.Status = "uninitialized"
		e.Reason = "该 mint 尚未初始化。"
		return e
	}
	mintAuthority, mintOK := authority(info.MintAuthority)
	freezeAuthority, freezeOK := authority(info.FreezeAuthority)
	if !mintOK || !freezeOK {
		e.Reason = "Mint 权限字段不完整，无法核验。"
		return e
	}
	e.Status = "verified"
	e.Program = "Token Program"
	e.Reason = "已核对主网 mint 基础结构；不代表价格、资金或代币安全已验证。"
	e.Decimals = info.Decimals
	e.SupplyRaw = info.Supply
	e.MintAuthority = mintAuthority
	e.FreezeAuthority = freezeAuthority
	for _, extension := range info.Extensions {
		if extension.Extension != "" && len(extension.Extension) < 100 {
			e.Extensions = append(e.Extensions, extension.Extension)
		}
	}
	if account.Owner == Token2022Program {
		e.Program = "Token-2022"
		e.Reason = "已核对 Token-2022 基础 mint 结构，扩展转账规则未审计。"
	}
	return e
}

func authority(raw json.RawMessage) (*string, bool) {
	if len(raw) == 0 {
		return nil, false
	}
	if string(raw) == "null" {
		return nil, true
	}
	var value string
	if json.Unmarshal(raw, &value) != nil || !domain.ValidAddress(value) {
		return nil, false
	}
	return &value, true
}
