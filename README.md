# Worldwide Climate Action Plans

**Live page:** https://complexity-group.github.io/database-worldwide-climate-action-plans/

A lightweight, client-side search and filter tool that pulls Climate Action Plan data from Google Sheets and displays searchable results, either on the page above or on a Squarespace website.

# Climate Action Plan Search Tool

This project provides a searchable and filterable interface for Climate Action Plans using data stored in Google Sheets.

The tool allows users to:
- Search plans using multiple keywords
- Filter by location, ecosystem, sector, challenge or response, and country
- Open linked Climate Action Plan PDFs
- Automatically update when the Google Sheet is modified

## How It Works
- Data is stored in a Google Sheet
- The page reads the data as a CSV
- JavaScript loads and parses the CSV
- Results are rendered dynamically on the page

## Files

| File | Contents |
|---|---|
| `index.html`, `app.js`, `styles.css` | The live page. No outside libraries. The Newsreader and Manrope typefaces are built in ([SIL Open Font License 1.1](https://openfontlicense.org)). |
| `data/climate_action_plans.csv` | The entries that have a document, copied from the "Worldwide Database of Climate Action Plans" Google Sheet on December 26, 2026 |
| `team/` | Photos of the development team, shown on the live page |
| `search.html` | The original search tool, made for embedding in Squarespace |
| `CITATION.cff` | Citation details |
| `LICENSE` | GNU General Public License v3.0 |

## Data source
The live page uses Complexity Group's "Worldwide Database of Climate Action Plans" Google Sheet and reads its `Database` tab live. The sheet must stay viewable by anyone with the link. If it cannot be read, the page uses the saved copy in `data/`. Rows without a PDF link are not shown. The page lists results only after a visitor types a word or picks a filter.

`search.html` still reads an earlier test sheet with 24 plans.

The live page merges a few spelling variants in the sheet, such as "Wetlands" and "Wetland", so that each tag appears once. The list is `SAME` in `app.js`.

## File names
Every PDF in the Drive folder follows one pattern, five parts joined by underscores:

`PLACE-CODE_Place_Document_Year_LANGUAGE.pdf`

For example, `KEN_Kenya_Nationally-Determined-Contribution_2025_EN.pdf` and `USA-CA_Kings-County_Regional-Climate-Action-Plan_2014_EN.pdf`.

- **Place code:** the three-letter ISO country code, plus the state for places in the United States
- **Year:** the publication year, or `nd` if the document has no known date
- **Language:** the two-letter ISO code of the document's language
- Words within a part are joined by hyphens, and only plain letters, digits, dots and hyphens are used

## Deployment of the embedded tool
`search.html` is designed to be embedded into a Squarespace site using a Code Block.

### Steps:
1. Publish the Google Sheet to the web as a CSV
2. Copy the Google Sheets CSV URL
3. Paste the contents of `search.html` into a Squarespace Code Block
4. Save and publish the site

## Updating Data
No website changes are needed to update the live page.
Simply edit the Google Sheet and ensure the column headers remain unchanged.

## Technologies Used
- HTML
- CSS
- JavaScript
- PapaParse (`search.html` only)
- Google Sheets
- Squarespace

## Database Development Team

**Principal Investigator:** [Dr. Garry Sotnik](https://www.linkedin.com/in/garry-sotnik/)

**Developers:** [Sedin Basic](https://www.linkedin.com/in/sedinbasic/), [Skyler Chan](https://www.linkedin.com/in/skylernchan/), [Matthew Guo](https://www.linkedin.com/in/matthewhguo/), [Ayanna Pizano](https://www.linkedin.com/in/ayanna-pizano-2169162a0/), [Leon Tang](https://www.linkedin.com/in/leontang822/)

## How to cite

> Complexity Group. (2026). *Worldwide Climate Action Plans* [Database]. https://complexity-group.github.io/database-worldwide-climate-action-plans/

## Research methods disclosure

During the preparation of this page, Complexity Group used Claude (Claude Opus 5.6, Anthropic) to assist with designing the page layout, writing the HTML, CSS and JavaScript code, finding documents online, reading them to add tags and publication years, naming the files, checking and correcting the spreadsheet's names and links, and drafting the explanatory text. After using this tool, Complexity Group reviewed, edited, and validated all code and outputs and takes full responsibility for the final product.

## License

GNU General Public License v3.0 only (SPDX: `GPL-3.0-only`). See `LICENSE`. The license does not cover the linked plans, which remain under their publishers' terms, the team photos, or the built-in typefaces.
