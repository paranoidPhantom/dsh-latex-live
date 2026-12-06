# LaTeX Live for DSH Web

English | [简体中文](README.zh.md) | [Русский](README.ru.md)

**Stunning LaTeX. No waiting for the reply to finish.**

Follow the math while your model is still writing. From a single fraction to a full derivation, read typeset equations right in your chat.

<img src="assets/latex-live.png">

https://github.com/user-attachments/assets/7e6cf016-a73d-4c7e-9881-a903ec660bd1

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

No fence needed in ordinary replies: `\(x^2\)` and `$x^2$` render inline; `\[x^2\]` and `$$x^2$$` render as display math. A price like `$2` stays literal. A digit-leading formula like `$2x$` renders when its closing `$` arrives. The transcript is unchanged.

## Build from source

Run `npm ci --ignore-scripts`, `npm test`, then `npm run build`.
