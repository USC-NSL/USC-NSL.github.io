# NSL Website <a href="https://nsl.usc.edu/"><img src="images/logopic/nsl_logo_3_Raj.png" width="4%" alt="NSL Logo"></a>

This is the website of the Networked Systems Laboratory (NSL) at the University of Southern California.

We thank [Allan lab](http://www.allanlab.org/aboutwebsite.html) for the template.

## Local preview and review

Use Ruby 3.3 to match CI. Install [Jekyll prerequisites](https://jekyllrb.com/docs/installation/) and Bundler, then run these commands from the repository root.

```sh
bundle install
bundle exec jekyll serve
```

Preview at [localhost:4000](http://localhost:4000/). Restart the server after changing `_config.yml`. Keep local design experiments in `_design/` and leave generated files in `_site/` out of commits.

Run `bin/cibuild` before committing. It builds the site and checks local links and assets, headings, IDs, news counts, homepage selections and research paper references.

Work on a branch and open a pull request against `main`. GitHub Actions checks the build for pull requests and publishes changes from `main` to `gh-pages`.

## Editing the site

| Change | Source |
| --- | --- |
| Lab name, founding year, navigation, address and map | `_data/lab.yml` |
| Homepage section titles, selected papers, news count and banner duration in seconds | `_pages/home.md` |
| Research summaries, topic descriptions and related papers | `_pages/research/*.md` |
| People section labels and introductory text | `_pages/team.md` |
| Faculty, students and visitors | `_data/team.yml` |
| Alumni names, URLs and current roles | `_data/alumni.yml` |
| News | `_data/news.yml`, newest first. Use a quoted Markdown string for each headline. |
| Publications | `_bibliography/papers.bib` |
| Existing project descriptions | `_pages/projects/*.md` |

### Research and publications

The homepage and research pages share the same Markdown front matter. Edit an area's `description` for the summary, `order` for its position, and `topics` for the detailed page. Keep the permalink and pattern stable when reordering. The four drawing patterns are `networking`, `systems`, `distributed` and `mobile`.

Each topic references the keys of existing entries in `papers.bib`. For example, a topic in the networking file looks like this.

```yaml
  - title: Routing and traffic engineering
    description: How should a network divide traffic among paths as demand changes?
    papers: [OnlineTE, Chitavisu23a]
```

In `_pages/home.md`, list BibTeX keys under `selected_papers` in display order. Add or remove keys to change the number of featured papers. Set `news_limit` to control how many entries appear from the top of `_data/news.yml`.

Jekyll Scholar generates the year headings and paper details. Use `abbr` for a short venue name and `url`, `doi` or `arxiv` for a paper link. Optional fields include `code`, `slides`, `abstract` and `bibtex_show`.

### People and personal pages

Use a plain name and `social.website` in the team file. The URL may be external or a local path such as `/people/chunyu-xia/`. Photos are relative to `images/teampic/`. Use a small web copy, ideally around 640 pixels across. Omit the photo to use initials. Alumni entries use `name`, `role` and an optional `url`. The directory displays alumni as text only.

To add a profile, copy `_pages/people/chunyu.md` and its matching `_data/people/chunyu.yml`. Set the page's `member` to the new YAML filename without the extension. Edit the biography and experience in Markdown, and keep contact details, education and awards in YAML. Set `papers: true` only when there is a matching `_bibliography/people/<member>.bib`. Set `alumnus: true` to link back to the alumni section. External profiles can use `redirect_to` as in `_pages/people/ramesh.md`.

### Design files

Shared markup lives in `_layouts/` and `_includes/`. The stylesheet is `css/main.scss`. Jekyll builds a complete HTML document at every URL. For internal navigation, `js/navigation.js` keeps the header and footer mounted and swaps the main content. Keep page-specific markup inside the main element and initialize interactive components in the navigation module. The homepage animation lives in `js/banner.js`, and static research diagrams live in `_includes/diagrams/`.

## Contact

- Rajrup (Raj): Reach out via Slack or email for any questions, access, etc.
- Ramesh
- Barath
