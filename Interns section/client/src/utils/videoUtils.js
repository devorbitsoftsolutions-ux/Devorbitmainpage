/* Video URL parser — auto-detect platform, extract ID, thumbnail, embed URL */

const platforms = {
  youtube: {
    detect: (url) => {
      const m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/)
      return m ? m[1] : null
    },
    embed: (id) => `https://www.youtube.com/embed/${id}`,
    thumbnail: (id) => `https://img.youtube.com/vi/${id}/hqdefault.jpg`,
    watch: (id) => `https://www.youtube.com/watch?v=${id}`,
    embeddable: true,
    label: 'YouTube',
  },
  vimeo: {
    detect: (url) => {
      const m = url.match(/vimeo\.com\/(\d+)/)
      return m ? m[1] : null
    },
    embed: (id) => `https://player.vimeo.com/video/${id}`,
    thumbnail: (id) => `https://vumbnail.com/${id}.jpg`,
    watch: (id) => `https://vimeo.com/${id}`,
    embeddable: true,
    label: 'Vimeo',
  },
  loom: {
    detect: (url) => {
      const m = url.match(/loom\.com\/(?:share|embed)\/([a-zA-Z0-9]+)/)
      return m ? m[1] : null
    },
    embed: (id) => `https://www.loom.com/embed/${id}`,
    thumbnail: () => null,
    watch: (id) => `https://www.loom.com/share/${id}`,
    embeddable: true,
    label: 'Loom',
  },
  googleDrive: {
    detect: (url) => {
      const m = url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([a-zA-Z0-9_-]+)/)
      return m ? m[1] : null
    },
    embed: (id) => `https://drive.google.com/file/d/${id}/preview`,
    thumbnail: (id) => `https://drive.google.com/thumbnail?id=${id}`,
    watch: (id) => `https://drive.google.com/file/d/${id}/view`,
    embeddable: true,
    label: 'Google Drive',
  },
  dailymotion: {
    detect: (url) => {
      const m = url.match(/dailymotion\.com\/(?:video|embed\/video)\/([a-zA-Z0-9]+)/)
      return m ? m[1] : null
    },
    embed: (id) => `https://www.dailymotion.com/embed/video/${id}`,
    thumbnail: (id) => `https://www.dailymotion.com/thumbnail/video/${id}`,
    watch: (id) => `https://www.dailymotion.com/video/${id}`,
    embeddable: true,
    label: 'Dailymotion',
  },
  wistia: {
    detect: (url) => {
      const m = url.match(/(?:wistia\.com\/|fast\.wistia\.com\/)(?:embed\/)?(?:medias\/)?([a-zA-Z0-9]+)/)
      return m ? m[1] : null
    },
    embed: (id) => `https://fast.wistia.com/embed/medias/${id}`,
    thumbnail: () => null,
    watch: (id) => `https://wistia.com/medias/${id}`,
    embeddable: true,
    label: 'Wistia',
  },
  facebook: {
    detect: (url) => {
      const m = url.match(/facebook\.com\/(?:watch\/?\?v=|[^/]+\/videos\/)(\d+)/)
      return m ? m[1] : null
    },
    embed: (id) => `https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Ffacebook.com%2Fwatch%3Fv%3D${id}`,
    thumbnail: () => null,
    watch: (id) => `https://facebook.com/watch?v=${id}`,
    embeddable: true,
    label: 'Facebook',
  },
  twitch: {
    detect: (url) => {
      const m = url.match(/twitch\.tv\/(?:videos\/)?(\d+|[a-zA-Z0-9_]+)/)
      return m ? m[1] : null
    },
    embed: (id) => `https://player.twitch.tv/?${isNaN(id) ? `channel=${id}` : `video=${id}`}&parent=${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}`,
    thumbnail: () => null,
    watch: (id) => `https://twitch.tv/videos/${id}`,
    embeddable: true,
    label: 'Twitch',
  },
}

export function parseVideoUrl(url) {
  if (!url || typeof url !== 'string') return null
  const trimmed = url.trim()
  for (const [key, platform] of Object.entries(platforms)) {
    const id = platform.detect(trimmed)
    if (id) {
      return {
        platform: key,
        platformLabel: platform.label,
        id,
        embedUrl: platform.embed(id),
        thumbnailUrl: platform.thumbnail ? platform.thumbnail(id) : null,
        watchUrl: platform.watch(id),
        embeddable: platform.embeddable,
        originalUrl: trimmed,
      }
    }
  }

  // Generic fallback — treat any URL that looks like a video embed
  if (trimmed.match(/\.(mp4|webm|ogg|mov|avi|mkv)(\?|$)/i)) {
    return {
      platform: 'self',
      platformLabel: 'Self-hosted',
      id: null,
      embedUrl: trimmed,
      thumbnailUrl: null,
      watchUrl: trimmed,
      embeddable: false,
      originalUrl: trimmed,
    }
  }

  // Any other URL — try embed, fallback to link
  return {
    platform: 'link',
    platformLabel: 'Video Link',
    id: null,
    embedUrl: trimmed,
    thumbnailUrl: null,
    watchUrl: trimmed,
    embeddable: false,
    originalUrl: trimmed,
  }
}

export function isVideoUrl(url) {
  return parseVideoUrl(url) !== null
}
