# Nyx relay · 后台

手机上的 Nyx 页面和服务器上的 AI 之间传话的那一层，加上 Claude Code 那头的 channel 插件（在 `../channel`）。

**出处**：这一层是 [Tidal Echo](https://github.com/anhe2021212-spec/Tidal_Echo)（作者 anhe2021212-spec）的修改版。原作者已经停更，我们接着维护，改了哪些写在 [CHANGES.md](CHANGES.md)。
这一层按原作者的许可走 **GNU AGPL v3**（见 [LICENSE](LICENSE)、[NOTICE](NOTICE)）；仓库根目录的 Nyx 网页是另外一块，署名-非商业性使用 4.0（CC BY-NC 4.0，见根目录 LICENSE）。

> The relay and channel plugin are a modified version of Tidal Echo by anhe2021212-spec, licensed GNU AGPL v3.
> The Nyx web pages in the repository root are separate work under CC BY-NC 4.0 (see the root LICENSE).

## 里面有什么

| 文件 | |
|---|---|
| `app.py` | 原作者的后台：存聊天、两头 SSE 推送、上传、锁屏通知。改了三处，标着 `[Nyx]` |
| `nyx_extras.py` | Nyx 多出来的房间：阁楼、一起听、小螃蟹、额度 |
| `statusline-usage.sh` | Claude Code 状态栏脚本，把五小时 / 一周额度存下来给 `/app/usage` |
| `usage-plan/` | 实验性：问 `/usage` 拿分模型的周额度，给仪表多一行（见下面「分模型的周额度」） |
| `DEPLOY.md` | 原作者的部署说明（nginx 版）。我们的一行安装脚本做好以前，照它装 |

## 要设的环境变量

原作者那些照旧（`RELAY_SECRET` 必填，其余见 `DEPLOY.md`），Nyx 多加的都是可选：

| 变量 | 默认 | |
|---|---|---|
| `RELAY_NIGHT_MARK` | `【夜面】` | 夜里那面发的消息，AI 收到时开头带的记号；设成空就不加 |
| `RELAY_NCM_DIR` | `~/ncm` | 网易云小桥在哪（`docs/listen-netease.md`） |
| `ANTHROPIC_API_KEY` | 空 | 设了小螃蟹才会说话 |
| `RELAY_CLAWD_MODEL` | `claude-sonnet-5-5` | 小螃蟹用的模型 |
| `RELAY_CLAWD_PERSONA` | 一只像素小螃蟹 | 小螃蟹的人设 |
| `RELAY_USAGE_FILE` | `~/.claude/usage/latest.json` | 状态栏脚本存额度的地方 |

额度要在 `~/.claude/settings.json` 里接上状态栏：

```json
"statusLine": { "type": "command", "command": "/path/to/nyx/relay/statusline-usage.sh" }
```

### 分模型的周额度（实验性）

有的套餐除了一周总额，还给某个模型单独一份周额度。状态栏的 JSON 里没有这一项，`usage-plan/read-usage.mjs` 用 Agent SDK 问一下 `/usage`，把额度那几行存进 `~/.claude/usage/plan.json`，仪表就会在「这一周」前面多出一行「这一周 <模型>」。不装也没关系，文件不在时仪表跟以前一样。

> 通过 Agent SDK 拿 `/usage` 还是实验性的，SDK 升级后可能拿不到；拿不到时脚本不动旧文件，超过半小时没更新的那行只显示时间、不显示百分比。

| 变量 | 默认 | |
|---|---|---|
| `RELAY_PLAN_FILE` | `~/.claude/usage/plan.json` | 脚本写、后台读的地方（脚本也可以把路径当第一个参数） |

```bash
cd /path/to/nyx/relay/usage-plan && npm install
node read-usage.mjs          # 先手动跑一次，看 ~/.claude/usage/plan.json 有没有出来
```

要在已经登录 Claude Code 的那台机器上跑。每十分钟跑一次，cron：

```
*/10 * * * * cd /path/to/nyx/relay/usage-plan && /usr/bin/env node read-usage.mjs >> /tmp/usage-plan.log 2>&1
```

macOS 用 launchd，存成 `~/Library/LaunchAgents/nyx.usage-plan.plist`，再 `launchctl load ~/Library/LaunchAgents/nyx.usage-plan.plist`：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>nyx.usage-plan</string>
  <key>ProgramArguments</key><array>
    <string>/usr/local/bin/node</string>
    <string>/path/to/nyx/relay/usage-plan/read-usage.mjs</string>
  </array>
  <key>WorkingDirectory</key><string>/path/to/nyx/relay/usage-plan</string>
  <key>StartInterval</key><integer>600</integer>
  <key>RunAtLoad</key><true/>
  <key>StandardErrorPath</key><string>/tmp/usage-plan.log</string>
</dict></plist>
```

`node` 的路径用 `which node` 看一下填进去（Homebrew 在 Apple 芯片上是 `/opt/homebrew/bin/node`）。
