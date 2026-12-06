# LaTeX Live for DSH Web

English | [简体中文](README.zh.md) | [Русский](README.ru.md)

**Stunning LaTeX. No waiting for the reply to finish.**

Follow the math while your model is still writing. From a single fraction to a full derivation, read typeset equations right in your chat.

![Typeset equations in DSH Web while the reply is still streaming](assets/latex-live.png)

[Watch the 14-second demo](https://github.com/paranoidPhantom/dsh-latex-live/blob/HEAD/demo.mp4)

## Install

**DSH Web / Desktop:**

1. Open **Plugins → Add plugin**.
2. Enter `dsh-latex-live` and click **Install**.
3. Click **Enable now**.

**Command line (web profile):**

```sh
dsh plugin --profile web add dsh-latex-live
```

Restart `dsh web` if necessary. For a custom profile, replace `web` with its name. Use the in-app installation for Desktop.

Requires DSH `0.2.2-rc.5`. The package is prebuilt; no build scripts need to run during installation.

## Try it

Ask your model for a step-by-step derivation of the sum of squares, with each equation in a `math` or `latex` code block.

````markdown
```math
\sum_{i=1}^{n} i^2 = \frac{n(n+1)(2n+1)}{6}
```
````

The plugin renders fenced math without changing the transcript. Math outside code fences is unchanged.

## Build from source

Run `npm ci --ignore-scripts`, `npm test`, then `npm run build`.
