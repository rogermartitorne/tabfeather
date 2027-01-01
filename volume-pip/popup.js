const $ = (id) => document.getElementById(id);
const slider = $('volume');
const send = (message) => chrome.runtime.sendMessage({ target: 'audio', ...message });
const show = (percent) => { slider.value = percent; $('level').textContent = `${percent}%`; };
const fail = (error) => { $('status').textContent = error.message || String(error); };

const audioPageOpen = () => chrome.offscreen.hasDocument();

async function currentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function setVolume(percent) {
  const tab = await currentTab();
  const open = await audioPageOpen();
  const active = open && (await send({ type: 'get', tabId: tab.id })) !== null;

  if (percent === 100) {
    // Back to normal: release the tab, and close the audio page if it was the last one.
    if (active && (await send({ type: 'stop', tabId: tab.id })) === 0) {
      await chrome.offscreen.closeDocument();
    }
    return;
  }
  if (active) {
    await send({ type: 'set', tabId: tab.id, percent });
    return;
  }
  if (!open) {
    await chrome.offscreen.createDocument({
      url: 'audio.html',
      reasons: ['USER_MEDIA'],
      justification: 'Change the volume of the tab you chose.',
    });
  }
  const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id });
  const result = await send({ type: 'start', tabId: tab.id, streamId, percent });
  if (result?.error) throw new Error(result.error);
}

// Runs inside the page, only after the button is clicked.
async function togglePip() {
  if (document.pictureInPictureElement) {
    await document.exitPictureInPicture();
    return 'ok';
  }
  const videos = [...document.querySelectorAll('video')]
    .filter((v) => v.readyState > 0 && v.videoWidth > 0)
    .sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight);
  if (!videos.length) return 'none';
  videos[0].disablePictureInPicture = false;
  try {
    await videos[0].requestPictureInPicture();
    return 'ok';
  } catch (error) {
    return error.message;
  }
}

// Apply slider changes one at a time, skipping straight to the newest value.
let wanted = null;
let busy = false;
async function apply(percent) {
  show(percent);
  wanted = percent;
  if (busy) return;
  busy = true;
  try {
    while (wanted !== null) {
      const next = wanted;
      wanted = null;
      await setVolume(next);
    }
    $('status').textContent = '';
  } catch (error) {
    fail(error);
  } finally {
    busy = false;
  }
}

slider.addEventListener('input', () => apply(Number(slider.value)));
$('reset').addEventListener('click', () => apply(100));
$('pip').addEventListener('click', async () => {
  try {
    const tab = await currentTab();
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: togglePip,
    });
    const answers = results.map((r) => r.result);
    if (answers.includes('ok')) window.close();
    else fail(answers.find((a) => a && a !== 'none') || 'No playing video found on this page.');
  } catch (error) {
    fail(error);
  }
});

(async () => {
  if (!(await audioPageOpen())) return;
  const tab = await currentTab();
  show((await send({ type: 'get', tabId: tab.id })) ?? 100);
})().catch(fail);
