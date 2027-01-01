// Hidden page that exists only while at least one tab is off 100% volume.
const tabs = new Map(); // tabId -> { context, gain, stream, percent }

function stop(tabId) {
  const entry = tabs.get(tabId);
  if (entry) {
    tabs.delete(tabId);
    entry.stream.getTracks().forEach((track) => track.stop());
    entry.context.close();
  }
  return tabs.size;
}

async function start({ tabId, streamId, percent }) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: streamId } },
  });
  const context = new AudioContext();
  const gain = context.createGain();
  gain.gain.value = percent / 100;
  context.createMediaStreamSource(stream).connect(gain).connect(context.destination);
  tabs.set(tabId, { context, gain, stream, percent });
  // The tab was closed: clean up, and close this page if nothing is left.
  stream.getAudioTracks()[0].addEventListener('ended', () => {
    if (stop(tabId) === 0) window.close();
  });
  return {};
}

chrome.runtime.onMessage.addListener((message, _sender, reply) => {
  if (message.target !== 'audio') return;
  const entry = tabs.get(message.tabId);
  switch (message.type) {
    case 'get':
      reply(entry ? entry.percent : null);
      return;
    case 'set':
      entry.percent = message.percent;
      entry.gain.gain.value = message.percent / 100;
      reply({});
      return;
    case 'stop':
      reply(stop(message.tabId));
      return;
    case 'start':
      start(message).then(reply, (error) => reply({ error: error.message }));
      return true; // reply comes later
  }
});
