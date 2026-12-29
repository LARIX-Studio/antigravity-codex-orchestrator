name: Feature Request / 功能建议
description: 提出新的交互体验、模型适配、工作流或跨平台优化建议
title: "[Feature]: "
labels: ["enhancement"]
body:
  - type: textarea
    id: problem
    attributes:
      label: 使用场景与痛点 / Problem Statement
      placeholder: 描述你在什么场景下需要这个能力...
    validations:
      required: true
  - type: textarea
    id: proposal
    attributes:
      label: 期望方案 / Proposed Solution
      placeholder: 你希望插件如何表现或交互？
    validations:
      required: true
  - type: textarea
    id: extra
    attributes:
      label: 补充参考 / Additional Context
      placeholder: 截图、草图或其他参考项目链接（可选）
