# My lightweight browser extensions

Small extensions I made for my own daily browsing, for Brave, Chrome and other Chromium browsers. Plain JavaScript, no build step, no dependencies. None of them sends any data anywhere.

| | Extension | What it does |
|---|---|---|
| <img src="time-log/icons/128.png" width="48" alt=""> | [Time log](#time-log) | Time spent on each site, and on each YouTube channel, week by week, with optional limits |
| <img src="youtube-clean/icons/128.png" width="48" alt=""> | [YouTube clean](#youtube-clean) | Hides Shorts, Playables, suggestions and promos on YouTube |
| <img src="volume-pip/icons/128.png" width="48" alt=""> | [Volume + PiP](#volume--pip) | Boosts a tab's volume up to 500% and pops out its video |
| <img src="tab-tidy/icons/128.png" width="48" alt=""> | [Tab tidy](#tab-tidy) | Closes duplicate tabs and groups the rest by site |

## Install

1. Download this repository (**Code → Download ZIP**) and unzip it somewhere permanent.
2. Open `brave://extensions` (or `chrome://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder of the extension you want, for example `time-log`.

Time log needs Chromium 120 or newer, the others 116. After installing Time log or YouTube clean, refresh any YouTube tabs that are already open.

## Time log

Click the icon to open the weekly report.

![Weekly report with sample data](docs/time-log.png)

- **Sites** count while their tab is in front and the browser is the window in use. Counting stops after 2 minutes without mouse or keyboard input, unless the tab is playing sound, and whenever the computer is locked or asleep.
- **YouTube channels** count only while a video is playing. Ads, paused videos and browsing are listed separately.
- A YouTube video that is visible on a second screen counts too. The day's total never counts the same minute twice.
- YouTube playing in a hidden tab is shown as background time and is not part of the totals.

### Limits

The **Limits** button in the report opens optional limits. None are set at first.

![Limits page with sample data](docs/limits.png)

- Give a site or a YouTube channel any number of daily limits and blocked hours, each for the weekdays you pick: 30 minutes on weekdays and an hour at the weekend, for example. A limit on a site also covers its subdomains.
- Once a limit is reached, the page is replaced by a notice. This can take up to about 30 seconds. You choose how much extra time a limit allows once a day, or none.
- Channels on the always-allowed list don't use up YouTube's limit and aren't blocked by it. While that list has any channel, browsing YouTube stays possible after the limit, and only videos from other channels are blocked.

The history is kept in the browser's local storage. Removing the extension deletes it.

## YouTube clean

Each item has its own switch in the popup: Shorts, Playables, suggested videos, end screen suggestions, merch and promos, the home page feed, and comments. The last two are off by default.

## Volume + PiP

Runs only when you click it. The volume goes from 0 to 500% for the current tab; loud settings can distort the sound and hurt your ears, so go up slowly.

## Tab tidy

One click tidies the current window. Duplicates must have exactly the same address. Pinned tabs, tabs playing sound, and groups you made yourself are left alone.

## Permissions

| Extension | Permission | Why |
|---|---|---|
| Time log | `tabs`, `idle`, `alarms`, `storage`, youtube.com | See which site is in front, notice when you are away, check regularly, save the times, and read the channel of the playing video |
| YouTube clean | `storage`, youtube.com | Save your switches and hide things on the page |
| Volume + PiP | `activeTab`, `scripting`, `tabCapture`, `offscreen` | Change the clicked tab's sound and pop out its video |
| Tab tidy | `tabs`, `tabGroups` | Find duplicates and make groups |

## Tests

The counting and limit rules of Time log have tests. With Node.js 22 or newer:

```
node --test tests/time-log.test.mjs tests/limits.test.mjs
```

## License

[MIT](LICENSE). Not affiliated with YouTube, Google or Brave.
