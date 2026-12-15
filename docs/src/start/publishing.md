---
title: Publish to npm, Composer and PyPI
desc: For the vx-css maintainers. How to put the package on the npm registry so that npx and npm install work, and how to do the same for PHP and Python.
group: Maintainers
order: 90
---
This page is for **you, the person who owns vx-css**. Users never need it. Until you publish, `npx vx-css` and `npm install vx-css` cannot work for other people, because npx downloads from the npm registry.

::: danger Read this before you publish for the first time
Anything you publish to the **public** npm registry can be downloaded by anyone, for free. The package currently contains `js/vx-pro.js` and `css/pro.css`, which are the paid kits. If you plan to sell the kits, do **not** publish them in the public package. See [Free and paid packages](#free-and-paid-packages).
:::

## Part 1: npm (what `npx` uses)

### 1. One-time setup

1. Install Node.js (it includes npm). Check: `node -v` and `npm -v`.
2. Create a free account at npmjs.com.
3. **Turn on two-factor authentication** (Account settings). npm requires it to publish.
4. Log in from the terminal:

```bash
npm login
npm whoami          # prints your username if it worked
```

### 2. Choose and check the name

The name in `package.json` must be unique on npm.

```bash
npm view vx-css          # if this prints package details, the name is TAKEN
```

If you get an error "404 Not Found", the name is free. If it is taken, use a **scoped** name, which is always yours:

```json
{ "name": "@vionix/vx-css" }
```

(Create the organisation `vionix` on npmjs.com first, it is free for public packages.) Users then run `npx @vionix/vx-css build` and `npm install @vionix/vx-css`.

Both command names `vx` and `vx-css` are already set in the `bin` field, so `npx vx-css …` works with an unscoped name. With a scoped name, `npx @vionix/vx-css …` runs the command that matches the package name (`vx-css`).

### 3. Check what will be uploaded

The `files` list in `package.json` decides what is published. Look before you send:

```bash
npm pack --dry-run          # lists every file and the total size
npm pack                    # makes vx-css-0.1.0.tgz that you can inspect
```

Test the tarball as a user would, in an empty folder:

```bash
mkdir /tmp/try && cd /tmp/try && npm init -y
npm install /path/to/vx-css-0.1.0.tgz
npx vx-css help
npx vx-css init && npx vx-css build
```

The same steps have been run for this project and the build works from the installed package.

### 4. Publish

```bash
npm publish                     # unscoped name
npm publish --access public     # scoped name (scoped packages default to private)
```

npm asks for a one-time code from your authenticator app. When it finishes, test from anywhere:

```bash
npx vx-css@latest help
```

The CDN links in [Installation](installation.html#cdn) work a few minutes later.

### 5. Release a new version

Every release needs a new version number. Use [semantic versioning](https://semver.org): `patch` for fixes (0.1.0 → 0.1.1), `minor` for new features (0.1.1 → 0.2.0), `major` for breaking changes.

```bash
php tests/run.php && node tests/run.js && node tests/parity-build.js   # tests first
npm version patch                # edits package.json and makes a git tag
npm publish
```

Keep `composer.json`, `packages/python/pyproject.toml` and `VXPro.version` in step with the same number.

### Useful commands

| Goal | Command |
|---|---|
| Publish a test version | `npm publish --tag beta`, users install with `vx-css@beta` |
| See what is published | `npm view vx-css versions` |
| Warn users off a version | `npm deprecate vx-css@0.1.0 "use 0.1.1"` |
| Take a version down | `npm unpublish vx-css@0.1.0`. Only allowed in the first 72 hours, so prefer `deprecate` |

## Free and paid packages

You have three realistic ways to sell the kits. All keep the free core public.

| Way | How it works | Good for |
|---|---|---|
| **Two npm packages** | `vx-css` (public, core) and `@vionix/vx-kits` (private, paid). Customers get an access token after buying and put it in `.npmrc` | Developers who already use npm |
| **Private registry** | Run your own registry (Verdaccio) or use GitHub Packages. Same token idea, you control the server and the price | You want full control |
| **Licensed download** | Customer logs in on your site and downloads a zip. For PHP customers you can also use a private Composer repository | cPanel and PHP customers, no npm needed |

How a customer uses a private package:

```bash
# .npmrc in the customer's project (never commit the token)
@vionix:registry=https://registry.npmjs.org/
//registry.npmjs.org/:_authToken=${VX_TOKEN}
```

```bash
export VX_TOKEN=their-access-token
npm install @vionix/vx-kits
```

::: note Honest limits
Anything that runs in the browser can be copied by a paying customer. A token controls who can **download**. It cannot stop someone sharing the file afterwards. The usual answer is a clear licence, fast updates and support, not copy protection. We will plan the exact split and prices in the purchase step.
:::

To split the package: move `js/vx-pro.js`, `css/pro.css` and the `packages/*` helpers into a second folder with its own `package.json`, and remove them from the `files` list of the public one. Do this **before** the first public publish, because a published version cannot be taken back (other than within 72 hours).

## Part 2: PHP (Composer and Packagist)

Composer does not upload files. Packagist reads a **git repository** that contains `composer.json` (already included, name `vionix/vx-css`).

1. Put the project in a git repository on GitHub or GitLab (public for free packages).
2. Create a tag: `git tag v0.1.0 && git push --tags`.
3. On packagist.org, sign in, choose **Submit**, and paste the repository address.
4. Users then run `composer require vionix/vx-css`.

For **paid** PHP packages use a private repository: Private Packagist, or Satis on your own server. Customers add it to their `composer.json` under `repositories` and sign in with `composer config http-basic.your-host user password`.

Releases: create a new git tag. Packagist picks it up automatically after you set up its GitHub hook.

## Part 3: Python (PyPI)

The Python helpers live in `packages/python` and already have a `pyproject.toml`.

```bash
cd packages/python
python -m pip install --upgrade build twine
python -m build                         # creates dist/*.whl and dist/*.tar.gz
python -m twine check dist/*            # checks the description
python -m twine upload --repository testpypi dist/*   # try on test.pypi.org first
python -m twine upload dist/*           # the real upload
```

You need an account on pypi.org with two-factor authentication and an **API token** (use `__token__` as the username and the token as the password). Check that the name `vx-css` is free at `pypi.org/project/vx-css`. Users run `pip install vx-css`.

## Part 4: the other packages

| Package | Folder | Publish with |
|---|---|---|
| React helpers | `packages/react` | `npm publish --access public` from that folder (name `vx-css-react`) |
| Vue, Svelte | `packages/vue`, `packages/svelte` | Same. Give each a unique name first |
| Web components | `packages/web-components` | Ship inside the main package, or its own `npm publish` |

The examples in [Use it with your language](stacks.html) import from `vx-css/packages/react`, which works when the packages are inside the main npm package, as they are now. If you publish them separately, change those import lines to the new names.

## Release checklist

1. All tests pass (`php tests/run.php`, `node tests/run.js`, `node tests/parity-build.js`).
2. `node docs/build.js` and `node docs/check-classes.js` pass.
3. The version number is the same in `package.json`, `composer.json`, `pyproject.toml`.
4. `npm pack --dry-run` shows only what you intend to ship (no paid kits in the public package).
5. Publish npm, tag git for Composer, upload to PyPI.
6. Test in an empty folder: `npx vx-css@latest init && npx vx-css@latest build`.
7. Rebuild and upload the docs site.
