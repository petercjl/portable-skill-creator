# 安装合同

用户入口：

> 请安装 @lumyne/portable-skill-creator。

当前 Agent 执行以下交接。完整安装包括引导包、创作器、解释器和宿主发现。

1. 识别当前宿主的命令、文件操作能力及自己的实际 Skill 发现目录；解析出绝对、精确的目标 Skill 目录和合法 Agent 标识。缺失目录信息时请求该信息，不选取其他宿主目录。
2. 安装 npm 包并读取 `capabilities --json` 和 `skill source --json`。npm 同时下载 `@lumyne/skill-flow-explainer`。如果宿主在 npm 安装前提供 `PORTABLE_SKILL_INSTALL_AGENT` 和 `PORTABLE_SKILL_INSTALL_TARGET`，安装脚本会自动开始同步。未提供目标或禁用 npm 脚本时，按第 4 步同步。
3. 预检目标。从旧 `@petercjl/portable-skill-creator` 迁移时使用[显式迁移流程](UPDATE.md#从旧-npm-scope-迁移)。其他非本包托管目录保持原样。托管文件的本地改动需先核对和保留。
4. 按合同调用 `skill install --agent <agent> --target <absolute exact directory> --json`。创作器和解释器使用各自独立的运行入口；解释器位于创作器旁的 `skill-flow-explainer` 目录。安装器同步所需版本，保留可用的较新版本，核实旧 scope 的托管内容后备份迁移。编辑或归属冲突会出现在结构化结果中，保留原文件。
5. 使用返回的目标专属入口核对 `version --json`、`doctor --json`、`skill status`。确认包、Skill 自述版本和回执一致，哈希 verified/current，物理资源与运行入口齐全。Node.js 22+、Python 3.10+ 为外部运行时；可用 `--python` 或 `PORTABLE_SKILL_PYTHON` 指定已验证的宿主管理 Python。
6. 当前 Agent 核对安装回执中的 `dependencies.skill-flow-explainer`，通过宿主目录或注册机制加载两个 Skill 的完整 SKILL.md，并按精确逻辑名解析基础 `skill-creator`。需要重开会话时明确报告 host discovery pending。解释器同步失败时，按结构化错误处理目标后，对原创作器目标重新执行 `skill update`。

包命令只负责确定性资源管理与校验；创作判断、授权和实际产物验收由 Skill 与当前 Agent 承接。缺少宿主能力或基础 Skill 时返回明确依赖错误。
