import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import type { SoundtrackTrackMode } from './MusicCircleButton';

const YOUTUBE_VOCAL_ID = 'knF-VcqW5kk';
const YOUTUBE_INSTRUMENTAL_ID = 'VO6ZfFuc8MM';
const TARGET_VOLUME = 85;

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  loadVideoById: (options: { videoId: string; startSeconds?: number }) => void;
  mute: () => void;
  unMute: () => void;
  isMuted?: () => boolean;
  setVolume: (volume: number) => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getPlayerState: () => number;
  getIframe?: () => HTMLIFrameElement | null;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    elementId: string | HTMLElement,
    options: {
      width?: string | number;
      height?: string | number;
      videoId?: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: (event: { target: YTPlayer }) => void;
        onStateChange?: (event: { data: number; target: YTPlayer }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayer;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface SoundtrackPlayerHandle {
  syncWithVideoStart: () => void;
  playFromGesture: () => void;
  switchToInstrumental: () => void;
  togglePlay: () => void;
  stop: () => void;
}

interface SoundtrackPlayerProps {
  onPlayingChange: (playing: boolean) => void;
  onTrackModeChange: (mode: SoundtrackTrackMode) => void;
  onNeedsUnlockChange: (needsUnlock: boolean) => void;
}

export const SoundtrackPlayer = forwardRef<
  SoundtrackPlayerHandle,
  SoundtrackPlayerProps
>(({ onPlayingChange, onTrackModeChange, onNeedsUnlockChange }, ref) => {
  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const readyRef = useRef(false);

  const activeDeckRef = useRef<SoundtrackTrackMode>('vocal');
  const loadedVideoIdRef = useRef<string>(YOUTUBE_VOCAL_ID);
  const shouldPlayRef = useRef(true);
  const userPausedRef = useRef(false);
  const confirmedPlayingRef = useRef(false);
  const unexpectedPauseRetriesRef = useRef(0);
  const checkTimerRef = useRef<number | null>(null);
  const nudgeTimerRef = useRef<number | null>(null);

  const [isPlayingState, setIsPlayingState] = useState(false);

  const onPlayingChangeRef = useRef(onPlayingChange);
  onPlayingChangeRef.current = onPlayingChange;
  const onTrackModeChangeRef = useRef(onTrackModeChange);
  onTrackModeChangeRef.current = onTrackModeChange;
  const onNeedsUnlockChangeRef = useRef(onNeedsUnlockChange);
  onNeedsUnlockChangeRef.current = onNeedsUnlockChange;

  const updatePlaying = useCallback((playing: boolean) => {
    confirmedPlayingRef.current = playing;
    setIsPlayingState(playing);
    onPlayingChangeRef.current(playing);
    if (playing) {
      unexpectedPauseRetriesRef.current = 0;
      onNeedsUnlockChangeRef.current(false);
    }
  }, []);

  const setActiveDeck = useCallback((mode: SoundtrackTrackMode) => {
    activeDeckRef.current = mode;
    onTrackModeChangeRef.current(mode);
  }, []);

  const clearTimers = useCallback(() => {
    if (checkTimerRef.current !== null) {
      window.clearTimeout(checkTimerRef.current);
      checkTimerRef.current = null;
    }
    if (nudgeTimerRef.current !== null) {
      window.clearTimeout(nudgeTimerRef.current);
      nudgeTimerRef.current = null;
    }
  }, []);

  const schedulePlaybackVerification = useCallback(
    (player: YTPlayer, delayMs: number, remainingBufferPolls = 2) => {
      if (checkTimerRef.current !== null) {
        window.clearTimeout(checkTimerRef.current);
      }
      checkTimerRef.current = window.setTimeout(() => {
        if (!shouldPlayRef.current || userPausedRef.current) return;
        try {
          const state = player.getPlayerState();
          const muted = typeof player.isMuted === 'function' ? player.isMuted() : false;

          if (state === 1 && !muted) {
            updatePlaying(true);
            return;
          }

          if (state === 1 && muted) {
            try {
              player.unMute();
              player.setVolume(TARGET_VOLUME);
            } catch {
              // ignore
            }
          }

          if ((state === 3 || state === -1) && remainingBufferPolls > 0) {
            schedulePlaybackVerification(player, 1100, remainingBufferPolls - 1);
            return;
          }

          // Browser blocked unmuted autoplay until user taps: leave unmuted & surface unlock cue
          onNeedsUnlockChangeRef.current(true);
          updatePlaying(false);
        } catch {
          onNeedsUnlockChangeRef.current(true);
          updatePlaying(false);
        }
      }, delayMs);
    },
    [updatePlaying]
  );

  const startActivePlayback = useCallback(
    (fromUserGesture: boolean) => {
      if (fromUserGesture) {
        userPausedRef.current = false;
      } else if (userPausedRef.current) {
        return;
      }

      shouldPlayRef.current = true;
      const targetVideoId =
        activeDeckRef.current === 'vocal'
          ? YOUTUBE_VOCAL_ID
          : YOUTUBE_INSTRUMENTAL_ID;
      const player = playerRef.current;

      if (!player || !readyRef.current) {
        return;
      }

      try {
        player.unMute();
        player.setVolume(TARGET_VOLUME);

        if (loadedVideoIdRef.current !== targetVideoId) {
          loadedVideoIdRef.current = targetVideoId;
          player.loadVideoById({ videoId: targetVideoId, startSeconds: 0 });
        } else {
          const state = player.getPlayerState();
          const muted = typeof player.isMuted === 'function' ? player.isMuted() : false;
          if (state === 1 && !muted) {
            updatePlaying(true);
            return;
          }
          player.playVideo();
        }
      } catch {
        onNeedsUnlockChangeRef.current(true);
        updatePlaying(false);
        return;
      }

      if (fromUserGesture) {
        clearTimers();
        onNeedsUnlockChangeRef.current(false);
        // Verify playback actually started unmuted rather than assuming before YT confirms
        schedulePlaybackVerification(player, 900, 2);
      } else {
        if (nudgeTimerRef.current !== null) {
          window.clearTimeout(nudgeTimerRef.current);
        }
        nudgeTimerRef.current = window.setTimeout(() => {
          if (!shouldPlayRef.current || userPausedRef.current) return;
          try {
            const state = player.getPlayerState();
            const muted = typeof player.isMuted === 'function' ? player.isMuted() : false;
            if (state === 1 && !muted) {
              updatePlaying(true);
              return;
            }
            if (state === -1 || state === 5 || state === 2) {
              player.unMute();
              player.setVolume(TARGET_VOLUME);
              player.playVideo();
            }
          } catch {
            // ignore
          }
        }, 400);

        schedulePlaybackVerification(player, 2000, 2);
      }
    },
    [clearTimers, schedulePlaybackVerification, updatePlaying]
  );

  const switchToInstrumental = useCallback(() => {
    clearTimers();
    setActiveDeck('instrumental');

    if (userPausedRef.current) {
      shouldPlayRef.current = false;
      return;
    }

    shouldPlayRef.current = true;
    const player = playerRef.current;
    if (player && readyRef.current) {
      try {
        player.unMute();
        player.setVolume(TARGET_VOLUME);
        if (loadedVideoIdRef.current !== YOUTUBE_INSTRUMENTAL_ID) {
          loadedVideoIdRef.current = YOUTUBE_INSTRUMENTAL_ID;
          player.loadVideoById({
            videoId: YOUTUBE_INSTRUMENTAL_ID,
            startSeconds: 0,
          });
        } else {
          player.playVideo();
        }
        onNeedsUnlockChangeRef.current(false);
        schedulePlaybackVerification(player, 1100, 2);
      } catch {
        onNeedsUnlockChangeRef.current(true);
        updatePlaying(false);
      }
    }
  }, [clearTimers, schedulePlaybackVerification, setActiveDeck, updatePlaying]);

  const pauseAll = useCallback(() => {
    userPausedRef.current = true;
    shouldPlayRef.current = false;
    clearTimers();
    try {
      playerRef.current?.pauseVideo();
    } catch {
      // ignore
    }
    updatePlaying(false);
    onNeedsUnlockChangeRef.current(false);
  }, [clearTimers, updatePlaying]);

  useImperativeHandle(
    ref,
    () => ({
      syncWithVideoStart: () => {
        if (!userPausedRef.current && shouldPlayRef.current && !confirmedPlayingRef.current) {
          startActivePlayback(false);
        }
      },
      playFromGesture: () => {
        if (!userPausedRef.current) {
          startActivePlayback(true);
        }
      },
      switchToInstrumental: () => {
        switchToInstrumental();
      },
      togglePlay: () => {
        if (confirmedPlayingRef.current) {
          pauseAll();
        } else {
          startActivePlayback(true);
        }
      },
      stop: () => {
        pauseAll();
      },
    }),
    [pauseAll, startActivePlayback, switchToInstrumental]
  );

  // Unlock music automatically on the first real user activation (click/touchend/keydown)
  // Never tear down on pointerdown/touchstart because iOS Safari requires click or touchend for audio activation
  useEffect(() => {
    if (isPlayingState) return;

    const handleGlobalGesture = (event: Event) => {
      if (!shouldPlayRef.current || userPausedRef.current || confirmedPlayingRef.current) {
        return;
      }
      const target = event.target;
      if (target instanceof Element && target.closest('[data-music-toggle="true"]')) {
        return;
      }
      startActivePlayback(true);
    };

    const handleIframeMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (
        event.data &&
        typeof event.data === 'object' &&
        (event.data as { type?: string }).type === 'rsvp-portal-gesture' &&
        shouldPlayRef.current &&
        !userPausedRef.current &&
        !confirmedPlayingRef.current
      ) {
        startActivePlayback(true);
      }
    };

    const events = ['touchend', 'click', 'keydown'] as const;
    for (const evt of events) {
      window.addEventListener(evt, handleGlobalGesture, {
        capture: true,
        passive: true,
      });
    }
    window.addEventListener('message', handleIframeMessage);

    return () => {
      for (const evt of events) {
        window.removeEventListener(evt, handleGlobalGesture, {
          capture: true,
        });
      }
      window.removeEventListener('message', handleIframeMessage);
    };
  }, [isPlayingState, startActivePlayback]);

  // Mount YouTube IFrame Player with >=0.03 opacity so browser autoplay/visibility checks never suppress playback
  useEffect(() => {
    let cancelled = false;
    let pollTimerId: number | null = null;

    const mountPlayer = () => {
      if (cancelled || !window.YT?.Player || !playerHostRef.current || playerRef.current) {
        return;
      }

      if (pollTimerId !== null) {
        window.clearInterval(pollTimerId);
        pollTimerId = null;
      }

      const initialVideoId =
        activeDeckRef.current === 'vocal'
          ? YOUTUBE_VOCAL_ID
          : YOUTUBE_INSTRUMENTAL_ID;
      loadedVideoIdRef.current = initialVideoId;

      playerRef.current = new window.YT.Player(playerHostRef.current, {
        width: 200,
        height: 113,
        videoId: initialVideoId,
        playerVars: {
          autoplay: 1,
          mute: 0,
          playsinline: 1,
          controls: 0,
          rel: 0,
          modestbranding: 1,
          enablejsapi: 1,
          origin: typeof window !== 'undefined' ? window.location.origin : '',
        },
        events: {
          onReady: ({ target }) => {
            if (cancelled) return;
            readyRef.current = true;
            playerRef.current = target;
            try {
              const iframe = target.getIframe?.();
              if (iframe) {
                iframe.setAttribute(
                  'allow',
                  'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share'
                );
              }
            } catch {
              // ignore
            }
            if (shouldPlayRef.current && !userPausedRef.current) {
              startActivePlayback(false);
            }
          },
          onStateChange: (event) => {
            if (cancelled) return;
            const player = event.target ?? playerRef.current;
            const muted =
              player && typeof player.isMuted === 'function' ? player.isMuted() : false;

            if (event.data === 1 && !muted) {
              clearTimers();
              updatePlaying(true);
            } else if (event.data === 0 && shouldPlayRef.current && !userPausedRef.current) {
              try {
                player?.seekTo(0, true);
                player?.playVideo();
              } catch {
                // ignore
              }
            } else if (event.data === 2) {
              if (userPausedRef.current || !shouldPlayRef.current) {
                updatePlaying(false);
              } else if (unexpectedPauseRetriesRef.current < 3) {
                // Keep playing seamlessly across stage/iframe focus changes unless user paused
                unexpectedPauseRetriesRef.current += 1;
                try {
                  player?.unMute();
                  player?.setVolume(TARGET_VOLUME);
                  player?.playVideo();
                } catch {
                  updatePlaying(false);
                }
              } else {
                onNeedsUnlockChangeRef.current(true);
                updatePlaying(false);
              }
            }
          },
          onError: () => {
            if (cancelled) return;
            if (
              activeDeckRef.current === 'vocal' &&
              shouldPlayRef.current &&
              !userPausedRef.current
            ) {
              switchToInstrumental();
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      mountPlayer();
    } else {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existing) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(script);
      }
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        mountPlayer();
      };

      let attempts = 0;
      pollTimerId = window.setInterval(() => {
        attempts += 1;
        if (window.YT?.Player) {
          mountPlayer();
        } else if (attempts >= 50 && pollTimerId !== null) {
          window.clearInterval(pollTimerId);
          pollTimerId = null;
        }
      }, 100);
    }

    return () => {
      cancelled = true;
      if (pollTimerId !== null) {
        window.clearInterval(pollTimerId);
      }
      clearTimers();
      readyRef.current = false;
      confirmedPlayingRef.current = false;
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, [clearTimers, startActivePlayback, switchToInstrumental, updatePlaying]);

  return (
    <div
      aria-hidden="true"
      className="fixed bottom-0 right-0 w-[200px] h-[113px] opacity-[0.03] pointer-events-none overflow-hidden z-[70]"
    >
      <div ref={playerHostRef} id="yt-soundtrack-player" className="w-[200px] h-[113px]" />
    </div>
  );
});

SoundtrackPlayer.displayName = 'SoundtrackPlayer';
