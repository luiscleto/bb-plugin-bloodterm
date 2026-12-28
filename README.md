# Bloodterm for bb

Draws [bb](https://github.com/get-bb/bb)'s terminals with [bloodterm](https://github.com/luiscleto/bloodterm), a terminal made for touchscreens.

![Three phone screens: selected text with handles and a Copy button, a tapped link with its address, and less](screenshots/phone.png)

## Install

```sh
bb plugin install https://github.com/luiscleto/bb-plugin-bloodterm
```

It needs a nightly of bb (0.52.1): the stable version doesn't let plugins draw terminals yet. Once installed, it is used for all terminals. To switch back, choose another one in Settings → Appearance → Terminal.

## What it does

See [PLUGIN_OVERVIEW.md](PLUGIN_OVERVIEW.md).

## Develop

```sh
npm ci
bb plugin install .
bb plugin dev
```

AI helped write this plugin. [MIT](LICENSE).
