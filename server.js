import express from 'express';
import cors from 'cors';
import pkg from 'saavnapi';

const { SaavnAPI } = pkg;
const app = express();
app.use(cors());
const PORT = process.env.PORT || 10000;

app.get('/', (req, res) => {
    res.send('🚀 RapStream Backend (Saavn Edition) is Live!');
});

// ۱. مسیر سرچ
app.get('/api/search', async (req, res) => {
    const query = req.query.q;
    if (!query) return res.status(400).json({ error: 'Query required' });

    try {
        const results = await SaavnAPI.search.searchSongs({ query: query, page: 0, limit: 20 });
        
        if (!results || !results.data) return res.json({ tracks: [], artists: [], albums: [] });

        const tracks = results.data.map(song => {
            const artwork = song.images.find(img => img.quality === '500x500') || song.images[0];
            const downloadUrl = song.downloadUrls.find(d => d.quality === '320kbps') || song.downloadUrls[song.downloadUrls.length - 1];

            return {
                id: song.id,
                title: song.title,
                artist: song.artists.primary.map(a => a.name).join(', '),
                artistId: song.artists.primary[0]?.id || '0',
                artworkUrl: artwork ? artwork.url : '',
                previewUrl: downloadUrl ? downloadUrl.url : '', // برای پخش
                streamUrl: downloadUrl ? downloadUrl.url : ''    // برای دانلود مستقیم
            };
        }).filter(t => t.streamUrl);

        res.json({ tracks: tracks, artists: [], albums: [] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Search failed' });
    }
});

// ۲. مسیر صفحه اصلی (Discover)
app.get('/api/discover', async (req, res) => {
    try {
        const results = await SaavnAPI.search.searchSongs({ query: 'Eminem', page: 0, limit: 10 });
        const tracks = results.data.map(song => {
            const downloadUrl = song.downloadUrls.find(d => d.quality === '320kbps') || song.downloadUrls[song.downloadUrls.length - 1];
            return {
                id: song.id, title: song.title, artist: song.artists.primary.map(a => a.name).join(', '),
                artistId: song.artists.primary[0]?.id || '0', artworkUrl: song.images[1]?.url || song.images[0].url,
                previewUrl: downloadUrl.url, streamUrl: downloadUrl.url
            };
        });
        res.json({ tracks, albums: [] });
    } catch (error) {
        res.json({ tracks: [], albums: [] });
    }
});

// ۳. مسیرهای آرتیست و آلبوم (فعلاً خالی تا ارور ندن)
app.get('/api/artist/:id', (req, res) => res.json({ artist: {}, tracks: [], albums: [] }));
app.get('/api/album/:id', (req, res) => res.json({ album: {}, tracks: [] }));

// ۴. دانلود (دیگه نیازی به این مسیر نیست، ولی برای جلوگیری از ارور فرانت‌اند می‌ذاریم)
app.get('/api/download/:id', (req, res) => res.status(400).json({ error: 'Use streamUrl directly.' }));

app.listen(PORT, () => console.log(`🚀 Backend running on port ${PORT}`));
