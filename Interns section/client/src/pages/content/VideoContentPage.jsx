import { useParams } from 'react-router-dom'
import { useEffect, useRef, useState, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useWeekDetail, useTopicProgress, curriculumKeys } from '../../hooks/useCurriculum'
import { curriculumAPI } from '../../api'
import { parseVideoUrl } from '../../utils/videoUtils'
import ContentLayout from '../../components/shared/ContentLayout'
import { Play, ExternalLink, Clock, AlertCircle, CheckCircle, Loader2 } from 'lucide-react'

const HEARTBEAT_INTERVAL = 5000

function mergeSegments(segments) {
  if (!segments || segments.length === 0) return []
  const sorted = [...segments].sort((a, b) => a.start - b.start)
  const merged = [sorted[0]]
  for (let i = 1; i < sorted.length; i++) {
    const last = merged[merged.length - 1]
    const cur = sorted[i]
    if (cur.start <= last.end) {
      last.end = Math.max(last.end, cur.end)
    } else {
      merged.push(cur)
    }
  }
  return merged
}

function getProgressState(progress, threshold) {
  if (progress?.completed) return 'completed'
  if ((progress?.watchedPercentage || 0) > 0) return 'in_progress'
  return 'not_started'
}

function ProgressIndicator({ state, percentage, threshold }) {
  const label = state === 'completed' ? 'Completed'
    : state === 'in_progress' ? `${percentage}% watched`
    : 'Not Started'
  const colors = state === 'completed'
    ? 'text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
    : state === 'in_progress'
    ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/20 border-brand-200 dark:border-brand-800'
    : 'text-gray-400 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'

  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border ${colors}`}>
      {state === 'completed' ? <CheckCircle size={14} /> : state === 'in_progress' ? <Loader2 size={14} className="animate-spin" /> : <Clock size={14} />}
      <span>{label}</span>
      {state === 'in_progress' && threshold && (
        <span className="opacity-60">(threshold: {threshold}%)</span>
      )}
    </div>
  )
}

export default function VideoContentPage() {
  const { weekId, topicId } = useParams()
  const qc = useQueryClient()
  const { data: week } = useWeekDetail(weekId)
  const { data: progress } = useTopicProgress(topicId)

  const playerRef = useRef(null)
  const heartbeatRef = useRef(null)
  const segmentsRef = useRef([])
  const lastTimeRef = useRef(0)
  const playingRef = useRef(false)
  const [ytReady, setYtReady] = useState(false)
  const [videoDuration, setVideoDuration] = useState(null)
  const [currentTime, setCurrentTime] = useState(0)

  const topics = week?.topics || []
  const topic = topics.find(t => t.id === topicId)
  const videoInfo = topic?.content?.url ? parseVideoUrl(topic.content.url) : null
  const threshold = topic?.content?.completionThreshold ?? 80
  const progressState = getProgressState(progress, threshold)

  const sendHeartbeat = useCallback(async () => {
    const segments = segmentsRef.current
    if (segments.length === 0 && currentTime === 0) return

    try {
      const res = await curriculumAPI.trackVideoProgress(topicId, {
        currentTime,
        totalDuration: videoDuration,
        watchedSegments: segments,
      })
      segmentsRef.current = []
      if (res.data.autoCompleted) {
        qc.invalidateQueries({ queryKey: curriculumKeys.all })
        qc.invalidateQueries({ queryKey: ['intern', 'stats'] })
      }
      qc.setQueryData(curriculumKeys.topicProgress(topicId), res.data)
    } catch (e) {
      // silently retry on next heartbeat
    }
  }, [topicId, currentTime, videoDuration, qc])

  useEffect(() => {
    if (!videoInfo?.embeddable) return
    if (videoInfo.platform === 'youtube') {
      const onReady = () => setYtReady(true)
      if (window.YT && window.YT.Player) {
        onReady()
        return
      }
      const tag = document.createElement('script')
      tag.src = 'https://www.youtube.com/iframe_api'
      tag.onload = () => {
        window.onYouTubeIframeAPIReady = onReady
      }
      document.head.appendChild(tag)
      return () => {
        const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]')
        if (existing) existing.remove()
      }
    }
    if (videoInfo.platform === 'vimeo') {
      if (window.Vimeo) { setYtReady(true); return }
      const tag = document.createElement('script')
      tag.src = 'https://player.vimeo.com/api/player.js'
      tag.onload = () => setYtReady(true)
      document.head.appendChild(tag)
      return () => { if (tag.parentNode) tag.remove() }
    }
    setYtReady(true)
  }, [videoInfo?.platform, videoInfo?.embeddable])

  const handleTimeUpdate = useCallback((time) => {
    if (!playingRef.current) return
    const now = Math.floor(time)
    setCurrentTime(now)
    if (now > lastTimeRef.current) {
      segmentsRef.current.push({ start: lastTimeRef.current, end: now })
      lastTimeRef.current = now
    }
  }, [])

  const setupYouTubePlayer = useCallback((containerId) => {
    if (!window.YT?.Player) return
    const player = new window.YT.Player(containerId, {
      height: '100%',
      width: '100%',
      videoId: videoInfo.id,
      playerVars: {
        autoplay: 0,
        rel: 0,
        enablejsapi: 1,
      },
      events: {
        onReady: (e) => {
          playerRef.current = e.target
          setVideoDuration(e.target.getDuration())
        },
        onStateChange: (e) => {
          if (e.data === window.YT.PlayerState.PLAYING) {
            playingRef.current = true
            lastTimeRef.current = Math.floor(e.target.getCurrentTime())
          } else if (e.data === window.YT.PlayerState.PAUSED || e.data === window.YT.PlayerState.ENDED) {
            playingRef.current = false
            const t = Math.floor(e.target.getCurrentTime())
            handleTimeUpdate(t)
            sendHeartbeat()
          }
        },
      },
    })
  }, [videoInfo?.id, handleTimeUpdate, sendHeartbeat])

  const setupVimeoPlayer = useCallback((containerId) => {
    if (!window.Vimeo?.Player) return
    const player = new window.Vimeo.Player(containerId, {
      id: videoInfo.id,
      autoplay: false,
    })
    playerRef.current = player
    player.getDuration().then((d) => setVideoDuration(d))
    player.on('play', () => {
      playingRef.current = true
      player.getCurrentTime().then((t) => { lastTimeRef.current = Math.floor(t) })
    })
    player.on('pause', () => {
      playingRef.current = false
      player.getCurrentTime().then((t) => {
        handleTimeUpdate(t)
        sendHeartbeat()
      })
    })
    player.on('timeupdate', (data) => {
      handleTimeUpdate(data.seconds)
    })
  }, [videoInfo?.id, handleTimeUpdate, sendHeartbeat])

  useEffect(() => {
    if (!ytReady || !videoInfo?.embeddable) return
    if (videoInfo.platform === 'youtube') {
      setupYouTubePlayer('youtube-player')
    } else if (videoInfo.platform === 'vimeo') {
      setupVimeoPlayer('vimeo-player')
    }
  }, [ytReady, videoInfo, setupYouTubePlayer, setupVimeoPlayer])

  useEffect(() => {
    if (progressState === 'completed') {
      if (heartbeatRef.current) clearInterval(heartbeatRef.current)
      return
    }
    heartbeatRef.current = setInterval(() => {
      if (playingRef.current) sendHeartbeat()
    }, HEARTBEAT_INTERVAL)
    return () => {
      if (heartbeatRef.current) clearInterval(heartbeatRef.current)
    }
  }, [progressState, sendHeartbeat])

  useEffect(() => {
    return () => {
      playingRef.current = false
      if (heartbeatRef.current) clearInterval(heartbeatRef.current)
    }
  }, [])

  const handleVideoTimeUpdate = (e) => {
    if (e.target) handleTimeUpdate(e.target.currentTime)
  }

  const handleVideoPause = (e) => {
    playingRef.current = false
    const t = Math.floor(e.target?.currentTime || 0)
    handleTimeUpdate(t)
    sendHeartbeat()
  }

  if (!topic) return null

  const renderVideoEmbed = () => {
    if (videoInfo.platform === 'youtube') {
      return (
        <div className="aspect-video rounded-xl overflow-hidden bg-black border border-gray-200 dark:border-gray-700 shadow-md" id="youtube-player" />
      )
    }
    if (videoInfo.platform === 'vimeo') {
      return (
        <div className="aspect-video rounded-xl overflow-hidden bg-black border border-gray-200 dark:border-gray-700 shadow-md" id="vimeo-player" />
      )
    }
    if (videoInfo.platform === 'self') {
      return (
        <div className="aspect-video rounded-xl overflow-hidden bg-black border border-gray-200 dark:border-gray-700 shadow-md">
          <video
            ref={playerRef}
            className="w-full h-full"
            src={videoInfo.watchUrl}
            controls
            onTimeUpdate={handleVideoTimeUpdate}
            onPause={handleVideoPause}
            onPlay={() => {
              playingRef.current = true
              if (playerRef.current) {
                lastTimeRef.current = Math.floor(playerRef.current.currentTime)
                setVideoDuration(playerRef.current.duration)
              }
            }}
            onEnded={() => {
              playingRef.current = false
              if (playerRef.current) {
                handleTimeUpdate(playerRef.current.currentTime)
                sendHeartbeat()
              }
            }}
            onLoadedMetadata={() => {
              if (playerRef.current) setVideoDuration(playerRef.current.duration)
            }}
          />
        </div>
      )
    }
    if (videoInfo.embeddable) {
      // Loom, GoogleDrive, Dailymotion, Wistia, Facebook, Twitch — iframe without tracking
      return (
        <div className="aspect-video rounded-xl overflow-hidden bg-black border border-gray-200 dark:border-gray-700 shadow-md">
          <iframe src={videoInfo.embedUrl}
            className="w-full h-full" allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen title={topic.title} />
        </div>
      )
    }
    return null
  }

  return (
    <ContentLayout weekId={weekId} topicId={topicId}>
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Clock size={16} className="text-gray-400" />
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {topic.duration ? `${topic.duration} minutes` : 'No duration set'}
            </span>
          </div>
          <ProgressIndicator state={progressState} percentage={progress?.watchedPercentage} threshold={threshold} />
        </div>

        {videoInfo?.embeddable ? (
          renderVideoEmbed()
        ) : videoInfo ? (
          <div className="aspect-video rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center">
            <div className="text-center p-6">
              {videoInfo.thumbnailUrl ? (
                <img src={videoInfo.thumbnailUrl} alt=""
                  className="w-full h-full object-cover absolute inset-0" onError={(e) => e.target.style.display='none'} />
              ) : (
                <Play size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
              )}
              <div className="relative z-10">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Video hosted on {videoInfo.platformLabel}
                </p>
                <a href={videoInfo.watchUrl} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition-colors active:scale-95">
                  <ExternalLink size={16} /> Open on {videoInfo.platformLabel}
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-6 text-center">
            <AlertCircle size={32} className="mx-auto text-amber-500 mb-2" />
            <p className="text-sm font-medium text-amber-800 dark:text-amber-300">No video URL provided</p>
          </div>
        )}

        {topic.content?.description && (
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
            <p className="text-sm text-gray-600 dark:text-gray-300 whitespace-pre-wrap">{topic.content.description}</p>
          </div>
        )}

        {progressState === 'completed' && (
          <div className="flex items-center gap-3 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-800 p-4">
            <CheckCircle size={20} className="text-green-600 dark:text-green-400 shrink-0" />
            <div>
              <p className="text-sm font-medium text-green-800 dark:text-green-300">Video Completed</p>
              <p className="text-xs text-green-600 dark:text-green-400">
                Watched {progress?.watchedPercentage}% — threshold was {threshold}%
              </p>
            </div>
          </div>
        )}
      </div>
    </ContentLayout>
  )
}
