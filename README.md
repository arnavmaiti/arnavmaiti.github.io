# arnavmaiti.com

Source for my personal website, **[arnavmaiti.com](https://arnavmaiti.com)**,
served with GitHub Pages.

## Pages

| Page | Content |
| --- | --- |
| `index.html` | Home |
| `portfolio.html` | Work history and projects |
| `blogs.html`, `blog.html` | Blog pages; posts live in `blogs/` |
| `souvenirs.html` | Souvenirs |

Content data (work history, portfolio entries, the list of blog posts) lives in
`js/data.js`, and the page logic in `js/script.js`. Styles are in `css/style.css`.

## Writing a blog post

Copy `blogs/template.html` to `blogs/<YYYY-MM-DD>.html`, fill it in, and add an
entry for it in `js/data.js` with `"link": "blogs/<YYYY-MM-DD>.html"`.

## Run locally

It is a static site. From the repository root:

```bash
python -m http.server 8000
```

Then open <http://localhost:8000>.

## Deploy

Pushing to `master` publishes the site through GitHub Pages; `CNAME` points it
at the custom domain.
