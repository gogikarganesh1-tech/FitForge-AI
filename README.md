# FitForge AI

Track food, training, weight and water. Plan a day or find an affordable snack using a catalogue of 180 foods. The app runs without paid services or API keys. Forge Coach uses local rules and the selected day's journal.

## Live website

**[Open FitForge AI](https://gogikarganesh1-tech.github.io/FitForge-AI/)**

The hosted version runs in your browser on GitHub Pages without installing Python. Personal entries use browser storage. For the local Flask and SQLite edition, follow the Windows setup below.

Direct app link: [FitForge AI web app](https://gogikarganesh1-tech.github.io/FitForge-AI/dist/).

## Run on Windows (local Flask edition)

1. Extract the ZIP to a new folder. Keep your previous folder intact.
2. Install Python 3.10 or newer if needed. Double-click **Start-FitForge.bat**. On first use the launcher builds a virtual environment and downloads Flask. Leave the terminal open.
3. The browser should open [the local application](http://127.0.0.1:5051). If the browser opens too early, wait for Flask to start and refresh.
4. Press Ctrl+C in the terminal to stop the server. Use the launcher again next time.

In VS Code you can also open the extracted project folder and run these commands in PowerShell.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

On macOS or Linux use python3 and .venv/bin/python. For a port conflict run the virtual environment's Python with -m flask --app app run --port 5052. For the local SQLite edition, open the Flask URL rather than the HTML file directly. The hosted web version uses browser storage.

## Your first session

- Select **Set up profile** on Home to choose targets and optionally record your weight for today. You can skip this step.
- On Home, tap a date in the seven-day strip to view it. In **Settings → Customize dashboard**, move cards up or down and uncheck any you want to hide. Hiding Steps also disables automatic counting in the personal journal.
- Under **Train → Build workout**, pick up to 12 movements from the 24 exercises and adjust sets and targets. Save before starting. Select **Reuse last** on a different day to copy a previous plan. Editing is locked during active and completed sessions.

- New visits start with an empty personal journal. **Settings → Explore sample data** opens the optional demo.
- **Steps → Enable auto** remembers your preference and estimates steps across visible FitForge screens for today. Counting pauses in the background and resumes on return when motion access is available. Turn off disables automatic counting. **Set total** replaces the selected day’s count. There is no automatic Health sync. Sample edits stay in the current browser tab. Resetting the example leaves the personal journal alone.
- In your profile enter your own daily targets. The example goals are illustrative. The macro check uses 4 kcal per gram of protein and carbohydrates and 9 per gram of fat. Use **Calculate kcal from macros** to resolve a mismatch.
- Select the calendar to view or edit another day. **Log entry** opens food, water, weight and workout actions. Recent meals lists the last three foods added. Select a row to edit it.
- In **Nutrition** use search or category, choose a food and set the quantity. For example, choose Soya chunks, select Grams and enter 50 for 50 g dry. Select **Custom** to enter a different label or recipe.
- In **Meal Planner** choose **Extra snacks** for supplements to home meals. The ₹20 budget is independent of **Full day**. Enter local prices under Ingredients & local prices. Uncheck unavailable items. Set the price to ₹0 for pantry items you already own. Apply changes with Find combinations. The same prices and exclusions apply to day plans. Diet filters apply to new suggestions.
- **Full day** scores sets of four template meals by relative difference from the selected protein and calorie goals. A result can fall short of or exceed either target. Select Another to review alternatives. Log a meal once you eat it. A missing combination indicates a template, price or ingredient constraint.
- **Workouts** provides five routines. Filter by place or difficulty. Select a routine, start it and check completed sets after entering your actual reps or time. Auto rest starts between checked sets. Choose Off, 30, 60, 90 or 120 seconds. Personal records show the best completed single sets. Tap the countdown to cancel it. Pause freezes both timers. Unpaused sessions continue after leaving the page. Only checked sets are committed. Finish after all sets are checked. You may reopen the summary to undo completion. One session is supported per journal date.
- **Progress** uses the selected date as the end of the 7, 30 or 90 day range. Select a weight point to edit a measurement. Weight lines join recorded values across any gaps. Weekly totals and calendar use logged entries. Averages use days with meals. Goal markers use the current profile, including on past dates.
- Use **Forge Coach** to check logged calories, protein, hydration, your workout or the snack budget. Chat is temporary.

## Upgrade and backups

1. In your old installation use **Settings → Download journal (.json)** on the device with your history. Keep that file and your existing installation.
2. Open FitForge AI and enter your personal journal. Close the profile if restoring another profile. In **Settings** export any existing entries first.
3. Choose **Restore a JSON backup** and select your exported file. Review its profile and number of days before confirming. Restore replaces the personal journal. There is no merge. Files are limited to 4 MiB. You can undo the most recent replacement in Settings before switching books or reloading.
4. Check dates, weights, meal totals, custom foods and prices. Older journals sometimes combined examples and personal data. The importer preserves them together with a warning when the old example flag is present. Remove unwanted items manually. A past workout with no recorded duration displays Time unavailable.
5. In the desktop edition, an alternative is to stop both apps and copy a backup of the old instance/fitforge.db into a fresh instance folder. Never point both versions at the same database. Use JSON when moving between browsers or devices.

## Storage and privacy

- Desktop Flask runs on your computer only at port 5051. A single journal lives in instance/fitforge.db. Anyone with access to this computer and local service may access its data. Keep it on loopback. No hosting or account system is needed.
- The hosted version keeps personal entries in this browser's local storage. Devices, browser profiles, separate app installations and older installations do not sync. Clearing storage removes entries. Keep backups private. Use the HTTPS link on a phone and select Add to Home Screen or Install app if supported. The web interface caches its local assets for repeat visits where service workers are available. First access and any private site sign-in need a connection.
- If a save fails, keep the page open and retry after restoring storage or connectivity. On a conflict export current edits before reloading the latest saved copy. A retry cannot overwrite a newer revision. Prefer one editing tab.
- Samples provide interface examples. Prices and nutrient values are estimates. Verify preparation, weight, labels and allergens. Exercise examples and targets are not medical advice.

## Developer guide

The Flask client serves dist and sets a SQLite mode flag on the root page. GET /api/journal retrieves the current revision. PUT requires JSON and the latest revision in If-Match. The same HTML, CSS and JS also run as a static PWA with browser storage.

| Path | Responsibility |
| --- | --- |
| app.py | Loopback server, validation, revision checks and SQLite |
| dist/data.js | Append-only food IDs, portion metadata, plans and workouts |
| dist/journal.js | Journal decoder, sample switching, save queue and imports |
| dist/training.js | Workout library, sets, timers and summaries |
| dist/insights.js | Calendar, daily charts, quantities and settings |
| dist/app.js | Navigation, dashboard, dialogs, rules and event handlers |
| dist/app.css and dist/premium.css | Core layout, glass styles and adaptive motion |
| dist/sw.js and dist/manifest.webmanifest | Web app cache and installation |
| RELEASE.md | Changelog, fixes and testing scope |

Run Python tests inside the Flask environment with **python -m unittest -v**. For optional JavaScript tests use Node 20 or newer, run **npm install** then **npm test**. No Node runtime is required for normal use. Browser controls are also covered by DOM simulations with jsdom. See [release notes](RELEASE.md) for changes.

## Sources

- 90 catalogue entries use selected measurements from Longvah et al., [Indian Food Composition Tables 2017](https://nin.res.in/ebooks/IFCT2017_16122024.pdf), ICMR–National Institute of Nutrition, Hyderabad. Each carries an IFCT food code. The data was accessed through [@ifct2017/compositions 2.0.9](https://www.npmjs.com/package/@ifct2017/compositions). Values were scaled from 100 g, using kJ divided by 4.184 for kcal and available carbohydrate for the carb field. Prices and serving sizes were set for this app.
- The remaining 90 items include the original 27 records plus recipe estimates. Prepared recipes and serving weights vary. For specific products use the packet labels. The dry soya item uses rounded [Nutrela nutrition information](https://www.bigbasket.com/pd/257382/nutrela-soya-chunks-1-kg-pouch/). Refer to the [Indian Nutrient Databank](https://www.anuvaad.org.in/indian-nutrient-databank/) for recipe comparisons.
- Generated workout and meal photography. DM Sans, Lucide and composition dataset licenses are included in dist.
