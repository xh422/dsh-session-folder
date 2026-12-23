# 新对话文件夹（@local/dsh-session-folder）

DSH 本地 Host 插件：每个新开始的对话自动在会话原工作区下新建一个独立文件夹，并把该会话的工作目录切换过去。

仓库：https://github.com/xh422/dsh-session-folder

## 行为

- 监听 Host 的 `agent/created` 事件；仅当 `source === 'startup'` 且属于普通新会话时触发。
- 跳过：`resume`（恢复）、`clear`、`compact`、子代理（`origin: 'subagent'`）、侧边会话（`origin: 'side'`）、回退分叉（`origin: 'rewind'`）以及带 `parentSession` 的分叉会话。
- 新建目录：`<会话原工作区>/<root>/<prefix>-YYYYMMDD-HHmmss-<会话ID前8位>`，默认 `root = 工作区`、`prefix = 会话`。
- 调用 `ctx.workingDirectory.set(agent, folder)` 切换工作目录。DSH 会把该变更持久化为 `workspace-root/change` 事件，并给模型注入一条工作目录变更通知。
- 任何失败只记录 `warn`，不会阻断新会话创建。

## 配置（`cordis.patch.yml` 的 `config`）

| 键 | 默认值 | 说明 |
| --- | --- | --- |
| `root` | `工作区` | 根目录。相对路径以会话原工作区（`header.cwd`）为基准；也可写绝对路径。 |
| `prefix` | `会话` | 文件夹名前缀，非法 Windows 文件名字符会被替换为 `-`。 |

## 限制

- 不按对话标题重命名：标题在会话开始后才异步生成，运行中改目录名可能打断正在进行的工具调用。因此文件夹采用时间 + 会话 ID 的稳定命名。
- 会话的原始 Workspace 归属（`SessionHeader.cwd`）保持不变，本插件只改变该会话自己的工作目录。
- 已存在的旧对话、以及插件卸载后新建的对话不受影响；回退请删除已生成的文件夹并在 Plugins 里禁用/卸载本插件。
