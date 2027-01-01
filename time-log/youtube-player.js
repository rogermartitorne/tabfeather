// Runs inside YouTube's page, because only there can the player be asked whose
// video it is. Ads and paused videos count as not playing.
(() => {
  function nowPlaying() {
    for (const id of ['movie_player', 'shorts-player']) {
      const player = document.getElementById(id);
      const video = player?.querySelector('video');
      if (!video || video.paused || video.ended || video.readyState < 3) continue;
      if (player.classList.contains('ad-showing')) continue;
      const details = player.getPlayerResponse?.()?.videoDetails;
      if (!details?.channelId || details.videoId !== player.getVideoData?.()?.video_id) continue;
      // While switching videos, the address can already be the next one.
      const inAddress = location.pathname === '/watch' ? new URLSearchParams(location.search).get('v')
        : location.pathname.match(/^\/shorts\/([^/]+)/)?.[1];
      const poppedOut = document.pictureInPictureElement || window.documentPictureInPicture?.window;
      return {
        id: details.channelId,
        name: details.author,
        settled: !inAddress || inAddress === details.videoId,
        visible: document.visibilityState === 'visible' || Boolean(poppedOut),
      };
    }
    return null;
  }
  const report = () => {
    let playing = null;
    try { playing = nowPlaying(); } catch { /* the player is still loading */ }
    document.dispatchEvent(new CustomEvent('time-log', { detail: JSON.stringify(playing) }));
  };
  setInterval(report, 1000);
  document.addEventListener('visibilitychange', report);
})();
