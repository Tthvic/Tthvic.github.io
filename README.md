# Jiasen Li · 李佳森

[Academic website](https://tthvic.github.io/) · [Publications](https://tthvic.github.io/#publications) · [Google Scholar](https://scholar.google.com/citations?user=n8RJ648AAAAJ&hl=en) · [Contact](https://tthvic.github.io/#contact)

This repository contains the source code for my academic website. I am a Ph.D. student at UCAS, based at the Institute of Information Engineering, Chinese Academy of Sciences.

## Site structure

A Node.js script builds the site from [HTML templates, CSS, and JavaScript](src/). The [profile](content/profile.json), [news](content/news.json), [publication records](content/publications.json), and [paper figures](assets/papers/) can be updated independently of the layout.

## Local development

With Node.js 20 or later, run `npm run dev` and open [the local preview](http://127.0.0.1:4173/). No package installation is required.

Run `npm run build` to generate the static site in `dist/`. [GitHub Actions](.github/workflows/deploy-pages.yml) builds and publishes the site to GitHub Pages on each push to `main`.
