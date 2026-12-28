const musicFiles = import.meta.glob('../music/*/*', {
  eager: true,
  query: '?url',
  import: 'default',
})

const supportedAudio = /\.(?:mp3|m4a|mpeg|mp4|ogg|wav|aac)$/i

const songTitleOverrides = [
  [/^02 - Tose Naina/i, 'Tose Naina'],
  [/^128-Yeh Haseen Vadiyan/i, 'Yeh Haseen Vadiyan Yeh Khula Aasman'],
  [/^3 - Maine Khud Ko/i, 'Maine Khud Ko'],
  [/^Apna Bana Le/i, 'Apna Bana Le'],
  [/^Awari/i, 'Awari'],
  [/^Hasi Male Version/i, 'Hasi (Male Version)'],
  [/^Hurt/i, 'Hurt'],
  [/^Ishq - Lost Found/i, 'Ishq'],
  [/^Maanu, Annural Khalid/i, 'Jhol'],
  [/^Madhanya/i, 'Madhanya'],
  [/^Majaal/i, 'Majaal'],
  [/^Meri_Zindagi_Hai_Tu/i, 'Meri Zindagi Hai Tu'],
  [/^Pardesiya/i, 'Pardesiya'],
  [/^Phir Le Aya Dil/i, 'Phir Le Aya Dil (Reprise)'],
  [/^Saiyaara Title Song/i, 'Saiyaara'],
  [/^Zara Zara/i, 'Zara Zara Bahekta Hai'],
  [/^Alfaaz Hamza/i, 'Alfaaz'],
  [/^Ehsaas Faheem/i, 'Ehsaas'],
  [/^Kahani Suno/i, 'Kahani Suno 2.0'],
  [/^Main Jab Bhi Gira/i, 'Main Jab Bhi Gira Girne Na Diya'],
  [/^Mujhko Barsaat/i, 'Mujhko Barsaat Bana Lo'],
  [/^Pal Pal/i, 'Pal Pal'],
  [/^WhatsApp Audio 2026-12-25 at 20\.08\.23/i, 'Voice Note 20:08'],
  [/^WhatsApp Audio 2026-12-25 at 20\.11\.08/i, 'Voice Note 20:11'],
  [/^Tere Ishq Da Jaam/i, 'Tere Ishq Da Jaam Haseen Ae'],
  [/^Tu Hi Hai/i, 'Tu Hi Hai'],
]

function songsFromFolder(folder) {
  return Object.entries(musicFiles)
    .filter(([path]) => path.startsWith(`../music/${folder}/`) && supportedAudio.test(path))
    .map(([path, file]) => {
      const filename = path.split('/').pop()
      const cleanFilename = filename
        .replace(/\.[^.]+$/, '')
      const title = songTitleOverrides.find(([pattern]) => pattern.test(cleanFilename))?.[1]
        ?? cleanFilename
          .replace(/^\d+\s*-\s*/, '')
          .replace(/\s*\((?:KoshalWorld\.Com|SongsPk\.CC|DJJOhAL\.Com|RiskyJatt\.Com)\)/gi, '')
          .replace(/\s*\[[^\]]+\]/g, '')
          .replace(/\s*[-_]\s*(?:DownloadMing(?:\.SE)?|SongsPk(?:\.CC)?|KoshalWorld(?:\.Com)?).*$/i, '')
          .replace(/[_]+/g, ' ')
          .replace(/\s+\d+\s*Kbps.*$/i, '')
          .replace(/\s+/g, ' ')
          .trim()
      return { id: path, title, file }
    })
    .sort((a, b) => a.title.localeCompare(b.title))
}

export const playlists = [
  { id: 'sad', name: 'Sad', tag: 'Blue rain', color: '#b0b8ca', bg: '#131a2b',
    songs: songsFromFolder('sad') },
  { id: 'love', name: 'Love ❤️', tag: 'Made for love', color: '#ff91ad', bg: '#281329',
    songs: songsFromFolder('love') },
  { id: 'trip', name: 'Trip', tag: 'Open road', color: '#ffc477', bg: '#281329',
    songs: [
      { id: '/songs/trip/Grand Vista.mp3', title: 'Grand Vista', file: '/songs/trip/Grand Vista.mp3' },
      { id: '/songs/trip/WhatsApp Audio 2026-12-25 at 20.08.23.mpeg', title: 'WhatsApp Audio 20.08.23', file: '/songs/trip/WhatsApp Audio 2026-12-25 at 20.08.23.mpeg' },
    ] },
  { id: 'old', name: 'Old favourites', tag: 'Spinning record', color: '#e6a4d7', bg: '#211226',
    songs: [
      { id: '/songs/old-favourites/WhatsApp Audio 2026-12-25 at 20.11.08.mp4', title: 'WhatsApp Audio 20.11.08', file: '/songs/old-favourites/WhatsApp Audio 2026-12-25 at 20.11.08.mp4' },
    ] },
]
