name: Bug Report / 问题反馈
description: 反馈插件安装、面板渲染、底部胶囊或 Codex 调度异常
title: "[Bug]: "
labels: ["bug"]
body:
  - type: markdown
    attributes:
      value: 感谢反馈！请尽量补充环境和复现步骤，方便快速定位问题。
  - type: textarea
    id: description
    attributes:
      label: 问题描述 / What happened?
      placeholder: 简明描述你遇到的现象，以及原本预期的行为...
    validations:
      required: true
  - type: textarea
    id: steps
    attributes:
      label: 复现步骤 / Steps to reproduce
      placeholder: |
        1. 打开 Antigravity 并开启力工开关
        2. 选择模型与思考档位...
        3. 发送指令后出现...
    validations:
      required: true
  - type: textarea
    id: env
    attributes:
      label: 环境信息 / Environment
      placeholder: |
        - OS: Windows 11 / macOS / Linux
        - Antigravity Version:
        - Python Version:
        - Node.js Version:
        - Codex CLI Version (`codex --version`):
        - ChatGPT Plan: Plus / Pro 100 / Pro 200 / Team
    validations:
      required: true
  - type: textarea
    id: logs
    attributes:
      label: 报错日志或截图 / Logs or Screenshots
      placeholder: 粘贴报错信息或直接拖入截图（请先遮挡个人敏感信息）
