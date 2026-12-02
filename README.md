# Lock Profile

Explore Ontario’s [Trent–Severn lock stations](https://coolcode.ca/lockprofile/). Drag the boat or move the slider to see the vertical change at the selected station. The route chart positions stations by their published distance from Trenton. The table includes both main-waterway stations and the Port Perry side branch.

<!-- coolcode:guide -->
At Peterborough, move the boat through a 19.8 m lift and compare it with Kirkfield. Select Big Chute to see a rail carriage carry the boat between levels. Each station has a shareable selection and a link to its Parks Canada record.
<!-- /coolcode:guide -->

## Data and interpretation

The metric columns come from the [Parks Canada navigation data chart](https://parks.canada.ca/lhn-nhs/on/trentsevern/visit/navigation/donnees-navigation-data). The downloadable JSON and its Dataset metadata identify the original chart. The JSON gives the date displayed on that source and the date of capture. Vertical scale is consistent across stations. The schematic represents an individual lift, with no implied travel direction or absolute water elevation. Flight locks use the combined figure in the source row. The chart counts Lindsay on the Port Perry branch. Bridge clearances refer to normal navigation-season levels. For current navigation conditions use Parks Canada.

All selections stay in the browser. Changing station updates its shareable URL. The shared CoolCode counter handles aggregate visits. The original station sources open only when followed.

## Expand or customize

Set the official chart URL, starting lock, featured station IDs and any verified spelling corrections in `config.json`. For example, add `"45"` to `featured_stops` to give Port Severn its own station page. The importer checks for duplicate or incomplete stations and unknown configured IDs. It writes the snapshot only after validation. The featured routes, navigation and sitemap are built from the retained data. To adopt a new source edition, run:

```sh
python3 scripts/collect.py
python3 -m unittest discover -s tests -v
node --test tests/*.test.mjs
python3 scripts/build.py
python3 tests/browser_smoke.py
```

Review the source change and commit the JSON with the tool. A normal push builds the committed snapshot offline. There is no scheduled collector for this reference table. The Pages workflow tests before publishing `dist/` from main. The browser smoke test uses Playwright and Chromium (`tests/browser-requirements.txt`).
