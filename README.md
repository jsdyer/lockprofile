# Lock Profile

Explore Ontario’s [Trent–Severn lock stations](https://coolcode.ca/lockprofile/). Play a crossing, step through it, or drag the progress slider. Go downhill to reverse the trip. The route chart positions stations by their published distance from Trenton. The table includes both main-waterway stations and the Port Perry side branch.

<!-- coolcode:guide -->
Press **Play crossing** or use **Next step** to watch a boat enter, change height and leave. Compare Trenton’s fixed chamber with Peterborough’s moving tank, the two chambers at Ranney Falls and the railway at Big Chute. Try the return trip with **Go downhill**. Each station has a shareable selection and a link to its Parks Canada record.
<!-- /coolcode:guide -->

## Data and interpretation

The metric columns come from the [Parks Canada navigation data chart](https://parks.canada.ca/lhn-nhs/on/trentsevern/visit/navigation/donnees-navigation-data). The downloadable JSON and its Dataset metadata identify the original chart. The JSON gives the date displayed on that source and the date of capture. Vertical scale is consistent across stations. The diagrams follow [Parks Canada’s explanation of the four mechanisms](https://parks.canada.ca/lhn-nhs/on/trentsevern/visit/navigation/ecluser-lock-through). They show the lower side on the left regardless of compass direction. Gates appear as orange barriers when closed and disappear when open. Hydraulic views show one tank of a counterbalanced pair. Flight locks split the combined lift equally for illustration. The railway shows a schematic ridge. Only the difference between outside levels uses the published lift. Gate movement, water depths, slopes, distances within the diagram and playback times are illustrative. The chart counts Lindsay on the Port Perry branch. Bridge clearances refer to normal navigation-season levels. For current navigation conditions use Parks Canada.

All selections stay in the browser. Changing station or direction updates the URL. For example, [ride downhill at Big Chute](https://coolcode.ca/lockprofile/?station=44&direction=down#explorer). A new visit starts at the entrance. The shared CoolCode counter handles aggregate visits. The original station sources open only when followed.

## Expand or customize

Set the official chart URL, starting lock, featured station IDs and any verified spelling corrections in `config.json`. For example, add `"45"` to `featured_stops` to give Port Severn its own station page. The importer checks for duplicate or incomplete stations and unknown configured IDs. It writes the snapshot only after validation. The featured routes, navigation and sitemap are built from the retained data. To adopt a new source edition, run:

```sh
python3 scripts/collect.py
python3 -m unittest discover -s tests -v
node --test tests/*.test.mjs
python3 scripts/build.py
python3 tests/browser_smoke.py
```

Review the source change and commit the JSON with the tool. A normal push builds the committed snapshot offline. On the ninth day of each month at 13:19 UTC, the Pages workflow retrieves the navigation chart. To run the same check sooner, open **Actions → Browser tool · Check and publish → Run workflow** on `main` and enable **Retrieve and validate the Parks Canada chart**. The job saves and publishes the capture after tests pass, including the Playwright browser check. If collection fails or the chart loses previously saved station IDs or bridge rows, review the source and the failure log before replacing the saved edition.

`data/status.json` reports the latest successful chart retrieval date in UTC and the date Parks Canada lists as last modified. The source date can stay the same across many successful checks. This collector checks the dimensions chart. For closures, operating hours or current levels, use the Parks Canada information linked from the explorer.

The separate [schedule guard](.github/workflows/schedule-guard.yml) checks the explicitly listed collector for GitHub inactivity suspension. CoolCode’s independent watchdog checks the public receipt and the monthly run.
