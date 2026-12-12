/* Optional local playlist. No audio is fetched until the visitor interacts. */
'use strict';
(() => {
  const tracks = [
    {title: 'Water Lily', file: 'water-lily', isrc: 'USUAN1400035'},
    {title: 'Dream Culture', file: 'dream-culture', isrc: 'USUAN1300046'},
    {title: 'Floating Cities', file: 'floating-cities', isrc: 'USUAN1600018'},
    {title: 'Evening Fall (Harp)', file: 'evening-fall-harp', isrc: 'USUAN1100236'},
    {title: 'Carefree', file: 'carefree', isrc: 'USUAN1400037'}
  ];
  const byId = id => document.getElementById(id);
  const audio = byId('bgMusic');
  const play = byId('musicPauseBtn');
  if (!audio || !play) return;
  const compactPlay = byId('musicCompactPlay');
  const playLabel = byId('musicPlayLabel');
  const mute = byId('musicMute');
  const volume = byId('volumeSlider');
  const seek = byId('musicSeek');
  const current = byId('musicCurrent');
  const duration = byId('musicDuration');
  const status = byId('musicStatus');
  const selector = byId('musicTrack');
  const toggle = byId('musicToggle');
  let index = 0;
  let loadedIndex = -1;
  let wantsPlayback = false;
  let operation = 0;

  const formatTime = seconds => {
    if (!Number.isFinite(seconds)) return '--:--';
    const whole = Math.max(0, Math.floor(seconds));
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
  };
  const syncPlayback = () => {
    byId('musicWidget').classList.toggle('is-playing', wantsPlayback && !audio.paused && !audio.ended);
    const label = wantsPlayback ? 'Pause' : 'Play';
    play.setAttribute('aria-label', `${label} music`);
    compactPlay.setAttribute('aria-label', `${label} music`);
    playLabel.textContent = label;
    compactPlay.title = `${label} music`;
    compactPlay.querySelector('.play-symbol').toggleAttribute('hidden', wantsPlayback);
    compactPlay.querySelector('.pause-symbol').toggleAttribute('hidden', !wantsPlayback);
    play.querySelector('.play-symbol').toggleAttribute('hidden', wantsPlayback);
    play.querySelector('.pause-symbol').toggleAttribute('hidden', !wantsPlayback);
    status.textContent = wantsPlayback ? (audio.paused ? 'loading…' : 'playing') : 'paused';
  };
  const syncTime = () => {
    const ready = loadedIndex === index && Number.isFinite(audio.duration) && audio.duration > 0;
    seek.disabled = !ready;
    seek.max = ready ? audio.duration : 100;
    seek.value = ready ? audio.currentTime : 0;
    current.textContent = formatTime(ready ? audio.currentTime : 0);
    duration.textContent = ready ? formatTime(audio.duration) : '--:--';
    seek.setAttribute('aria-valuetext', `${current.textContent} of ${duration.textContent}`);
  };
  const syncVolume = () => {
    const silent = audio.muted || audio.volume === 0;
    mute.title = silent ? 'Unmute' : 'Mute';
    mute.querySelector('.volume-on').toggleAttribute('hidden', silent);
    mute.querySelector('.volume-off').toggleAttribute('hidden', !silent);
    mute.setAttribute('aria-label', `${silent ? 'Unmute' : 'Mute'} music`);
    mute.setAttribute('aria-pressed', String(silent));
    volume.value = Math.round(audio.volume * 100);
  };
  const ensureLoaded = () => {
    if (loadedIndex !== index) {
      loadedIndex = index;
      audio.preload = 'metadata';
      audio.src = `assets/music/${tracks[index].file}.mp3`;
      audio.load();
    } else if (audio.error) audio.load();
  };
  const start = async () => {
    const request = ++operation;
    wantsPlayback = true;
    ensureLoaded();
    syncPlayback();
    try { await audio.play(); }
    catch (error) {
      // Switching tracks or pausing cancels the previous play promise normally.
      if (request !== operation) return;
      wantsPlayback = false;
      syncPlayback();
      status.textContent = error.name === 'NotAllowedError' ? 'press play to continue' : 'unable to play — try again';
    }
  };
  const pause = () => {
    operation++;
    wantsPlayback = false;
    audio.pause();
    syncPlayback();
  };
  const togglePlayback = () => wantsPlayback ? pause() : start();
  const selectTrack = (next, autoplay = wantsPlayback) => {
    pause();
    index = (next + tracks.length) % tracks.length;
    selector.value = String(index);
    byId('musicTitle').textContent = tracks[index].title;
    byId('musicTrackNumber').textContent = `${index + 1} / ${tracks.length}`;
    byId('musicSource').href = `https://incompetech.com/music/royalty-free/index.html?isrc=${tracks[index].isrc}`;
    // Reset the timeline synchronously so it cannot show the previous duration.
    loadedIndex = -1;
    syncTime();
    ensureLoaded();
    if (autoplay) start();
  };
  let panelAnimation;
  const setCollapsed = collapsed => {
    panelAnimation?.cancel();
    byId('musicWidget').classList.toggle('is-collapsed', collapsed);
    byId('musicContent').hidden = collapsed;
    compactPlay.hidden = !collapsed;
    if (!collapsed && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      panelAnimation = byId('musicContent').animate([{opacity:0,translate:'0 -6px'},{opacity:1,translate:'0 0'}], {duration:220,easing:'ease-out'});
    }
    byId('musicToggleLabel').textContent = collapsed ? 'Music' : 'Hide';
    toggle.title = collapsed ? 'Show music player' : 'Hide music player';
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.setAttribute('aria-label', collapsed ? 'Show music player' : 'Hide music player');
    try { localStorage.setItem('jdkcube-player-hidden-v2', String(collapsed)); } catch (_) {}
  };

  audio.volume = Number(volume.value) / 100;
  play.addEventListener('click', togglePlayback);
  compactPlay.addEventListener('click', togglePlayback);
  byId('musicPrevious').addEventListener('click', () => selectTrack(index - 1));
  byId('musicNext').addEventListener('click', () => selectTrack(index + 1));
  selector.addEventListener('change', () => selectTrack(Number(selector.value)));
  toggle.addEventListener('click', () => setCollapsed(toggle.getAttribute('aria-expanded') === 'true'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !document.body.classList.contains('modal-open') && toggle.getAttribute('aria-expanded') === 'true') {
      setCollapsed(true);
      toggle.focus();
    }
  });
  mute.addEventListener('click', () => {
    if (audio.volume === 0) { audio.volume = 0.4; audio.muted = false; }
    else audio.muted = !audio.muted;
  });
  volume.addEventListener('input', () => {
    audio.volume = Number(volume.value) / 100;
    audio.muted = false;
  });
  seek.addEventListener('input', () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = Number(seek.value);
    current.textContent = formatTime(audio.currentTime);
  });
  audio.addEventListener('play', syncPlayback);
  audio.addEventListener('playing', syncPlayback);
  audio.addEventListener('waiting', () => byId('musicWidget').classList.remove('is-playing'));
  audio.addEventListener('emptied', () => byId('musicWidget').classList.remove('is-playing'));
  audio.addEventListener('pause', syncPlayback);
  audio.addEventListener('ended', () => selectTrack(index + 1, true));
  audio.addEventListener('timeupdate', syncTime);
  audio.addEventListener('loadedmetadata', syncTime);
  audio.addEventListener('durationchange', syncTime);
  audio.addEventListener('volumechange', syncVolume);
  audio.addEventListener('error', () => {
    operation++;
    wantsPlayback = false;
    syncPlayback();
    seek.disabled = true;
    status.textContent = 'track unavailable — try next';
  });
  let collapsed = true;
  try { collapsed = localStorage.getItem('jdkcube-player-hidden-v2') !== 'false'; } catch (_) {}
  setCollapsed(collapsed);
  syncPlayback(); syncTime(); syncVolume();
})();
