# Dry Promise

Your crop failed. Would the insurance have paid?

Rainfall insurance pays a farmer when a season is dry. It never looks at the harvest. Dry Promise replays that kind of policy over real maize harvests in Africa and shows the years farmers lost their crop and got nothing.

![The map and one district](docs/app.png)

## Run it

Open `index.html` in a browser. There is nothing to install and nothing leaves your computer.

## What it found

The example policy pays in the driest 20% of seasons. A bad harvest is more than 25% below normal for that district.

| | |
|---|---|
| Harvests replayed | 19,554 in 645 districts and 22 countries, 1981 to 2026 |
| Bad harvests | 3,850 |
| Bad harvests that got nothing | 2,758 (72%) |
| Missed if it paid the same number of times at random | 82% |
| Payout money that followed a bad harvest | $30 of every $100 |

- **It holds up.** NASA's satellite rain gives 71%. Other choices of loss size and normal harvest give 67% to 74%. Resampling whole country years gives 67% to 76%. Changing how often it pays does move it, from 86% missed at the driest 10% to 61% at the driest 30%.
- **AI models didn't fix it.** A ridge regression and a boosted tree model used rain, soil moisture and heat from three parts of the season. On years they hadn't seen, they missed 66% and 67%, against 65% for the plain rain rule, and they paid out more often.
- **Checking harvests does more for less.** Paying in the driest 40% cuts the misses to 51%, at a fair price of $38 per $100 of cover. Paying in the driest 20% and weighing the harvest in the next driest 20% also misses 51%, at $23. That leaves out the cost of the visits, which would need to stay under about $79 per $100 of cover, and it assumes every check is right.

## Limits

- These are example policies, not any company's real product.
- Pests, floods and conflict ruin harvests too. Rain insurance isn't meant to cover those, but the farmer still loses the crop.
- Harvests are district averages, so they hide what happened on one farm.
- The rain trigger and the normal harvest use every year in the record.
- It is for learning, not financial advice.

## How it works

1. `study/1_match_weather.py` takes each district's maize harvests and reads NASA weather for up to 26 points inside its borders.
2. `study/2_analyse.py` averages the rain from planting to the month before harvest, sets normal as a straight line through each district's yields, and runs every test above.
3. `study/3_export.py` writes the data the page uses, plus reference totals counted separately in Python.
4. `engine.js` replays any rule in the browser. `node test/match.js` checks it against the Python totals for 16 rules.

To rebuild, run `sh study/get_data.sh`, then `pip install -r study/requirements.txt`, then the three scripts in order.

## Similar work

[AgriShield](https://devpost.com/software/agrishield-l09ibr) and [AgriWatch](https://devpost.com/software/agriwatch) offer weather insurance. This [Rwanda simulator](https://github.com/JokMaker/parametric-drought-simulator) checks missed losses in seven districts. Researchers at [UC Davis](https://basis.ucdavis.edu/news/new-tool-measures-real-value-agricultural-index-insurance) have a method for rating these policies, and have studied backing up the index with harvest checks. Dry Promise lets anyone test a rule across 645 districts at once.

## Credits

Harvests and borders from [HarvestStat Africa v1.2](https://github.com/HarvestStat/HarvestStat-Africa) (MIT). Weather from [NASA POWER](https://power.larc.nasa.gov/) (CC BY 4.0). Africa outline from Natural Earth (public domain). Archivo typeface (Open Font License).

AI help: Claude, an AI assistant, suggested the idea and wrote the code, analysis, text and video. Aarav Gulrajani chose the idea and directed the project.
