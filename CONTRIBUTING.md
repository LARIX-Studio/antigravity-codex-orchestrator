# Contributing to Antigravity Codex Orchestrator

感谢你对本项目的关注与支持！欢迎通过 Issue 反馈问题、提出功能建议，或直接提交 Pull Request。

Thank you for your interest in contributing! Issues, feature ideas, and pull requests are all welcome.

---

## 开发环境 / Development Setup

1. **Python 3.10+**：用于运行 `hooks/inject_codex_state.py`、`server/codex_mcp_app.py` 与 `skills/codex-worker/scripts/codex_worker.py`
   ```bash
   pip install -r requirements.txt
   ```
2. **Node.js 18+**：用于运行底部胶囊 Sidecar (`sidecars/codex_capsule/server.mjs`) 及构建面板 UI
3. **修改前端面板 UI 后重新构建**：
   ```bash
   cd ui-src
   npm install
   npm run build
   ```
   构建产物会自动生成为单文件内联产物 `server/ui/panel.html`，提交 PR 时请同步包含更新后的 `server/ui/panel.html`。

## 代码检查 / Pre-PR Checklist

在提交 Pull Request 前，请确保完成以下检查：

- [ ] Python 语法检查通过：
  ```bash
  python -m py_compile hooks/inject_codex_state.py server/codex_mcp_app.py skills/codex-worker/scripts/codex_worker.py
  ```
- [ ] Node.js 语法检查通过：
  ```bash
  node --check sidecars/codex_capsule/server.mjs
  node --check ui-src/build.mjs
  ```
- [ ] 若修改了 `ui-src/`，已重新执行 `npm run build` 更新 `server/ui/panel.html`。
- [ ] 代码与文档中不包含任何本机绝对路径、个人账号信息、Token 或临时运行状态文件。
- [ ] 遵守第三方协议声明，任何引入的开源组件均在 `THIRD-PARTY-NOTICES.md` 中标明来源与许可证。

## 提交规范 / Commit Style

推荐使用清晰的语义化前缀：
- `feat:` 新功能
- `fix:` Bug 修复
- `docs:` 文档与截图更新
- `style:` UI/样式优化
- `refactor:` 重构（无行为变更）
- `chore:` 构建脚本、配置与杂项
