# 安装与认证

## 安装官方 CLI

此插件使用 WPS 官方发行的 `wps365-cli`，已按 v0.3.6 的命令接口编写。插件版本独立于 CLI 版本；更新插件不会替换 CLI 或用户凭证。

macOS / Linux：

```bash
curl -fsSL https://open-docs.wpscdn.cn/cli/install.sh | bash
```

默认安装目录为 `~/.local/bin`。如果当前进程找不到命令，使用 `~/.local/bin/wps365-cli`，或在当前 shell 中执行 `export PATH="$HOME/.local/bin:$PATH"`。Windows PowerShell：

```powershell
irm https://open-docs.wpscdn.cn/cli/install.ps1 | iex
```

需要复现指定版本时，macOS / Linux 使用安装器的版本参数：

```bash
curl -fsSL https://open-docs.wpscdn.cn/cli/install.sh | bash -s -- --version v0.3.6
```

安装器会校验发行包的 SHA-256；不要通过 `--insecure` 跳过校验。需要手动安装时使用 [官方 Releases](https://github.com/wps365-open/cli/releases)。安装后运行 `wps365-cli --version`。

## 应用绑定与用户登录

先运行 `wps365-cli auth status`，复用现有有效配置。仅在尚未绑定应用时执行：

```bash
wps365-cli config init
```

按命令给出的官方 URL / 二维码完成企业应用创建或绑定。CLI 会安全保存凭证；已有应用凭证需要手动配置时，使用交互式 `wps365-cli auth setup`，由用户在本机输入。

用户身份授权及确认：

```bash
wps365-cli auth login --device
wps365-cli auth status
wps365-cli -o json user me --token-type delegated
```

设备码流程可省略 `--scopes`。有明确权限需求时，先确认官方接口的 scope，再按 `auth login --help` 用逗号分隔传入。不要从示例猜 scope，也不要把 scopes 缺失或本地记录为空直接认定为服务端拒绝。

授权需要用户在浏览器中完成登录与确认。只在 CLI 返回成功后继续；超时或拒绝时保留准确错误，不把打印验证链接当作已登录。非设备码的授权码流程需要预先配置回调地址，默认是 `http://localhost:18365/callback`。

应用身份适合用户明确要求的服务端任务。CLI 可从安全存储或已配置的 `WPS365_CLIENT_ID` / `WPS365_CLIENT_SECRET` 取得凭证；不要要求用户把这些值粘贴到聊天中。`user me` 等用户态接口不适合验证应用身份。

## 升级与命令发现

```bash
wps365-cli update --check
wps365-cli spec status
```

用户需要升级时执行 `wps365-cli update`；升级后二进制已有新能力但命令仍缺失，检查并更新 spec：

```bash
wps365-cli spec update -y
wps365-cli --help
```

首次运行会自动下载官方 spec。使用 `wps365-cli config path` 获取实际配置目录，其中 `spec/api.yaml` 是接口定义，`spec/curated.yaml` 是精装命令定义。只读取当前任务相关的定义，不把整个 spec 或配置载入对话，也不覆盖用户自定义 spec。

## 常见错误

| 现象 | 处理 |
| --- | --- |
| 找不到 `wps365-cli` | 检查 PATH / 安装目录；按上面的方法安装官方发行版。 |
| 缺少 client credentials | 检查已有配置；首次使用执行 `config init`，已有凭证走交互式 `auth setup`。 |
| delegated token 失效、授权过期 | 使用 `auth login --device` 重新授权；不要改成 app 身份继续。 |
| `--dry-run` 仍提示未登录 | CLI 在构造预览时也会解析 token；先完成所选身份的认证，预览本身不会发送业务请求。 |
| 缺少 scope、权限未生效 | 核对企业应用能力权限、版本发布和管理员审批；获批后按需重新授权。 |
| 通讯录为空或只能看到部分用户 | 检查应用可用范围、数据权限及分页 token，不递归抓取企业组织树。 |
| `403000001` / `ErrPrivileges: interface_*` | 属于企业套餐权益问题；请企业管理员确认商业高级版 / 商业旗舰版等接口权益，重新 OAuth 登录不能修复。 |
| macOS 钥匙串写入失败 | 保留错误；确认需要切换后使用官方支持的 `WPS365_KEYRING_BACKEND=file` 加密后端，不采用明文凭证文件。 |
| 帮助只有父命令、参数不存在 | 对照实际 `Usage`、CLI 版本和 spec；新版本也未提供时查官方 API，不伪造子命令。 |
| 请求超时、写入结果未知 | 先查询实际状态；业务超时默认 30 秒，必要时用 `--timeout 2m`，不要盲目重试写入。 |

完整的企业应用权限与审批步骤见 [官方前置准备](https://github.com/wps365-open/cli/blob/main/docs/prerequisites.md)。
