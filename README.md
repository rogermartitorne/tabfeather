<div align="center">

<img src="docs/logo.svg" width="88" alt="">

# tabfeather

**Find out which YouTubers get your week.**

Time log adds up your time on every site and every YouTube channel, and keeps it all in your browser.<br>
It comes with three more featherweight extensions for a calmer browser.

[![License: MIT](https://img.shields.io/badge/license-MIT-257de0)](LICENSE)
![Manifest V3](https://img.shields.io/badge/manifest-V3-257de0)
![No dependencies](https://img.shields.io/badge/dependencies-0-257de0)
![For Brave, Chrome and other Chromium browsers](https://img.shields.io/badge/for-Brave%20%7C%20Chrome%20%7C%20Chromium-257de0)

[**Download**](#pick-yours) · [**How to install**](#get-started)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/demo-dark.gif">
  <img src="docs/demo-light.gif" width="620" alt="Animation: three videos of 12, 25 and 18 minutes from one channel, then the Time log report, where that day shows 55 minutes for the channel">
</picture>

</div>

I made these for my own daily browsing. Each one does one job, stays out of the way, and works
without the others. Take one or take all four: together they are under 60 KB of code.

## Pick yours

| | | | |
|:-:|---|---|:-:|
| <img src="time-log/icons/128.png" width="40" alt=""> | [**Time log**](#time-log) | Time on every site and every YouTube channel, with limits if you want them | [![Download Time log](https://img.shields.io/badge/Download-257de0?style=for-the-badge)](https://github.com/rogermartitorne/tabfeather/releases/latest/download/time-log.zip) |
| <img src="youtube-clean/icons/128.png" width="40" alt=""> | [**YouTube clean**](#youtube-clean) | YouTube without Shorts, games, suggestions and promos | [![Download YouTube clean](https://img.shields.io/badge/Download-257de0?style=for-the-badge)](https://github.com/rogermartitorne/tabfeather/releases/latest/download/youtube-clean.zip) |
| <img src="volume-pip/icons/128.png" width="40" alt=""> | [**Volume + PiP**](#volume--pip) | Any tab at up to 500% volume, and its video in a floating window | [![Download Volume + PiP](https://img.shields.io/badge/Download-257de0?style=for-the-badge)](https://github.com/rogermartitorne/tabfeather/releases/latest/download/volume-pip.zip) |
| <img src="tab-tidy/icons/128.png" width="40" alt=""> | [**Tab tidy**](#tab-tidy) | One click closes duplicate tabs and groups the rest | [![Download Tab tidy](https://img.shields.io/badge/Download-257de0?style=for-the-badge)](https://github.com/rogermartitorne/tabfeather/releases/latest/download/tab-tidy.zip) |

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/hero-dark.png">
  <img src="docs/hero-light.png" width="720" alt="The weekly report of Time log, next to the panels of YouTube clean and Volume + PiP">
</picture>
</div>

## Light

| | Code | Runs |
|---|---|---|
| **Time log** | 35 KB | when you switch tabs or windows, every 30 seconds, and while YouTube is open |
| **YouTube clean** | 5 KB | on YouTube only |
| **Volume + PiP** | 7 KB | only after you click it |
| **Tab tidy** | 2 KB | only when you click it |

Plain JavaScript and CSS. No framework, no build step, no dependencies: the code you read here is the
code that runs. The downloads only add a fixed ID, so that updates keep your data.

## Private

- No accounts, no analytics, no servers. None of the extensions makes any network request.
- Time log saves the site, such as `github.com`, and the name of the YouTube channel. Full addresses
  and page titles are never saved.
- Everything stays in your browser. Removing an extension deletes its data.

<details>
<summary>What each permission is for</summary>

| Extension | Permission | Why |
|---|---|---|
| Time log | `tabs`, `idle`, `alarms`, `storage`, youtube.com | See which site is in front, notice when you are away, check regularly, save the times, and read the channel of the playing video |
| YouTube clean | `storage`, youtube.com | Save your switches and hide things on the page |
| Volume + PiP | `activeTab`, `scripting`, `tabCapture`, `offscreen` | Change the clicked tab's sound and pop out its video |
| Tab tidy | `tabs`, `tabGroups` | Find duplicates and make groups |

</details>

## Get started

1. [Download](#pick-yours) the extensions you want. Don't unzip them.
2. Open `brave://extensions` or `chrome://extensions` and turn on **Developer mode**.
3. Drag each ZIP onto that page.
4. Refresh any YouTube tabs that are already open.

**To update,** download the new ZIP and drag it onto the page again. Don't remove Time log first: that
deletes its history.

Tested with Brave. Time log needs Chromium 120 or later, the others 116.

<details>
<summary>Dragging doesn't work, or you want to run it from a folder</summary>

Unzip the download, or clone this repository, and keep the folder: the browser runs the extension from
there. Then click **Load unpacked** on the extensions page and choose the folder with `manifest.json`
in it.

A copy loaded from this repository counts as a different extension from the download, with its own
data. Use one or the other.

</details>

## Time log

**See where the week went.** Click the icon for a report by day, by site and by YouTube channel.

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/time-log-dark.png">
  <img src="docs/time-log-light.png" width="620" alt="The weekly report: total time, a chart of time per day, and a list of sites with YouTube split by channel">
</picture>
</div>

- **Honest numbers.** Time stops after two minutes without input, and when the computer is locked or
  asleep. A tab that is playing sound still counts.
- **YouTube by channel.** Only while a video is playing. Ads, pauses and browsing are listed apart.
- **Second screens included.** A YouTube video you can see counts while you work elsewhere. The day's total
  never counts the same minute twice.
- **Background listening** on YouTube is shown separately and stays out of the totals.

### Limits

**Then do something about it.** No limits are set until you add one.

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/limits-dark.png">
  <img src="docs/limits-light.png" width="620" alt="The limits page: daily minutes and blocked hours for a site and a YouTube channel, each with its own days">
</picture>
</div>

- **Your schedule.** Minutes a day and blocked hours, as many as you like, each for the days you pick.
- **Sites or single channels.** A limit on a site also covers its subdomains.
- **Always-allowed channels.** They don't use up YouTube's limit. With any on the list, you can still
  browse YouTube after the limit, and only videos from other channels are blocked.
- **As strict as you want.** Allow yourself some extra time once a day, or none.

A limit can take up to about 30 seconds to act. The page is replaced by a notice, so save what you are typing.

## YouTube clean

**Just the video you came for.** Every part has its own switch, and the home page feed and comments
stay until you hide them.

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/youtube-clean-dark.png">
  <img src="docs/youtube-clean-light.png" width="290" alt="Switches for Shorts, Playables, suggested videos, end screen suggestions, merch and promos, the home page feed and comments">
</picture>
</div>

## Volume + PiP

**For the video that is too quiet.** Set the current tab from 0 to 500%, or pop its video out into a
floating window. Go up slowly: loud settings can distort the sound and hurt your ears.

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/volume-pip-dark.png">
  <img src="docs/volume-pip-light.png" width="260" alt="A volume slider at 180%, with buttons to reset it and to start picture in picture">
</picture>
</div>

## Tab tidy

**One click, tidy window.** Duplicates close, and sites with two or more tabs become a group.

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/tab-tidy-dark.png">
  <img src="docs/tab-tidy-light.png" width="700" alt="Illustration: eight mixed tabs become six, grouped by site">
</picture>
</div>

Only tabs with exactly the same address count as duplicates. Pinned tabs, tabs playing sound and groups you
made yourself are left alone.

<div align="center"><sub>Screenshots and the animation use sample data. The video cards and the Tab tidy picture are illustrations.</sub></div>

## How it works

| File | What it does |
|---|---|
| [`tracker.js`](time-log/tracker.js) | The rules for what counts as time |
| [`limits.js`](time-log/limits.js) | The rules for when a page is blocked |
| [`background.js`](time-log/background.js) | Watches tabs, windows and idle time, and applies both |
| [`youtube-player.js`](time-log/youtube-player.js) | Asks YouTube's player which channel is playing |
| [`clean.css`](youtube-clean/clean.css) | Everything YouTube clean hides |
| [`audio.js`](volume-pip/audio.js) | Changes the volume of a tab |
| [`background.js`](tab-tidy/background.js) | All of Tab tidy |

The counting and limit rules have tests. With Node.js 22 or later:

```
node --test tests/time-log.test.mjs tests/limits.test.mjs
```

Something off? [Open an issue](https://github.com/rogermartitorne/tabfeather/issues).

Want the same for your whole PC? See [pctime](https://github.com/rogermartitorne/pctime), a tiny time
tracker for Windows.

## License

[MIT](LICENSE). Not affiliated with YouTube, Google or Brave.
