# KC Billions site

The public site for KC Billions (formerly Singularity). Live at https://kc-billions.vercel.app

## Work on it

```bash
gh repo clone Sxivam/singularity-site
```

```bash
cd singularity-site
```

```bash
claude
```

Claude reads `CLAUDE.md` on its own. In the Claude desktop app, open the cloned folder in the Code tab instead.

To see the site on your machine:

```bash
python3 -m http.server 4173
```

Then open http://localhost:4173.

## Getting changes live

- Push to `main`: goes live.
- Push to any other branch: gets a preview URL, shown on the commit and the pull request.

Work on a branch, check the preview, then merge.
