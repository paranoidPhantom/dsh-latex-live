# LaTeX Live for DSH Web

[English](README.md) | 简体中文 | [Русский](README.ru.md)

**精美的 LaTeX 公式，无需等待回复结束。**

模型还在输出，你就能跟上推导过程。从一个分式到完整的数学推导，公式直接在对话中实时呈现。

![DSH 网页端实时渲染数学公式](assets/latex-live.png)

[观看 14 秒演示](https://github.com/paranoidPhantom/dsh-latex-live/blob/HEAD/demo.mp4)

## 安装

**DSH 网页端 / 桌面端：**

1. 打开 **插件 → 添加插件**。
2. 输入 `dsh-latex-live`，点击 **安装**。
3. 点击 **立即启用**。

**命令行（web 配置）：**

```sh
dsh plugin --profile web add dsh-latex-live
```

如有需要，重新启动 `dsh web`。如果使用自定义配置，请将 `web` 替换为对应的配置名称。桌面端请通过应用内的插件页面安装。

需要 DSH `0.2.2-rc.5`。插件已预构建，安装时无需运行构建脚本。

## 试一试

请模型逐步推导平方和公式，并将每个公式放入 `math` 或 `latex` 代码块中。

````markdown
```math
\sum_{i=1}^{n} i^2 = \frac{n(n+1)(2n+1)}{6}
```
````

插件实时渲染代码块中的数学公式，不修改对话记录。代码块之外的公式不受影响。

## 从源码构建

依次运行 `npm ci --ignore-scripts`、`npm test` 和 `npm run build`。
