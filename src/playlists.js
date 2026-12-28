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

function cleanSongTitle(cleanFilename) {
  return songTitleOverrides.find(([pattern]) => pattern.test(cleanFilename))?.[1]
    ?? cleanFilename
      .replace(/^\d+\s*-\s*/, '')
      .replace(/\s*\((?:KoshalWorld\.Com|SongsPk\.CC|DJJOhAL\.Com|RiskyJatt\.Com)\)/gi, '')
      .replace(/\s*\[[^\]]+\]/g, '')
      .replace(/\s*[-_]\s*(?:DownloadMing(?:\.SE)?|SongsPk(?:\.CC)?|KoshalWorld(?:\.Com)?).*$/i, '')
      .replace(/[_]+/g, ' ')
      .replace(/\s+\d+\s*Kbps.*$/i, '')
      .replace(/\s+/g, ' ')
      .trim()
}

function songsFromFolder(folder) {
  return Object.entries(musicFiles)
    .filter(([path]) => path.startsWith(`../music/${folder}/`) && supportedAudio.test(path))
    .map(([path, file]) => {
      const filename = path.split('/').pop()
      const cleanFilename = filename
        .replace(/\.[^.]+$/, '')
      const title = cleanSongTitle(cleanFilename)
      return { id: path, title, file }
    })
    .sort((a, b) => a.title.localeCompare(b.title))
}

function mergeSongs(...songGroups) {
  const songsByFilename = new Map()
  for (const group of songGroups) {
    for (const song of group) {
      const filename = decodeURIComponent(song.id.split('/').pop()).toLowerCase()
      if (!songsByFilename.has(filename)) songsByFilename.set(filename, song)
    }
  }
  return [...songsByFilename.values()].sort((a, b) => a.title.localeCompare(b.title))
}

export const playlists = [
  { id: 'sad', name: 'Sad', tag: 'Blue rain', color: '#b0b8ca', bg: '#131a2b',
    songs: mergeSongs(songsFromFolder('sad'), [
      ...[
        'Alfaaz Hamza Malik x Zain Zohaib Official Visualiser.m4a',
        'Barbaad(KoshalWorld.Com).mp3',
        'Ehsaas Faheem Abdullah 320 Kbps.mp3',
        'Gehra Hua(KoshalWorld.Com).mp3',
        'Haseen - Talwiinder.mp3',
        'Humnava Mere(KoshalWorld.Com).mp3',
        'Ishq - Lost Found - Faheem Abdullah 320KBPS .mp3',
        'Kabhi Jo Baadal Barse(KoshalWorld.Com).mp3',
        'Maanu, Annural Khalid - Jhol (Visualizer).mp3',
        'Main Jab Bhi Gira Girne Na Diya - Krishna Jayanthi Song.mp3',
        'Meri_Zindagi_Hai_Tu_1.mp3',
        'Mujhko Barsaat Bana Lo(KoshalWorld.Com).mp3',
        'Pal Pal - Afusic.m4a',
        'Pardesiya Param Sundari 128 Kbps.mp3',
        'Ruposh.mp3',
        'Tere Bina(KoshalWorld.Com).mp3',
        'Tere Ishq Da Jaam Haseen Ae - Haseen _ Talwiinder.mp3',
        'Tu Hi Hai Dear Zindagi 128 Kbps.mp3',
        'WhatsApp Audio 2026-12-25 at 20.08.23.mpeg',
        'WhatsApp Audio 2026-12-25 at 20.11.08.mp4',
        'Zara Zara Bahekta Hai_320(PagalWorld.com.sb).mp3',
      ].map((filename) => {
        const cleanFilename = filename.replace(/\.[^.]+$/, '')
        const file = `/songs/sad/${encodeURI(filename)}`
        return { id: file, title: cleanSongTitle(cleanFilename), file }
      }),
    ]) },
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
