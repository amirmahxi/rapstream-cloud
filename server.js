import express from 'express';
import cors from 'cors';
import { Song } from '@saavn-labs/sdk';

const app = express();
app.use(cors());
const PORT = process.env.PORT || 10000;

app.get('/', (req, res) => {
    res.send('🚀 RapStream Backend (Saavn SDK) is Live!');
});

// تابع کمکی برای تبدیل دیتای SDK به فرمت اپ ما
const formatSongs = (results) => {
    if (!results || !Array.isArray(results)) return [];
    return results.map(song => {
        // استخراج لینک پخش ۳۲۰ از خروجی SDK
        // SDK معمولاً لینک‌ها را در downloadUrl یا media_url قرار می‌دهد
        const downloadUrl = song.downloadUrl?.[0]?.url || song.media_url || '';
        
        return {
            id: song.id,
            title: song.title,
            artist: song.subtitle || 'Unknown Artist',
            artistId: song.artists?.[0]?.id || '0',
            artworkUrl: song.image || '',
            previewUrl: downloadUrl,
            streamUrl: downloadUrl
        };
    }).filter(t => t.streamUrl);
};

// ۱. مسیر سرچ
app.get('/api/search', async (req, res) => {
    const query = req.query.q;
    if (!query) return res.status(400).json({ error: 'Query required' });

    try {
        const results = await Song.search({ query: query, limit: 20 });
        const tracks = formatSongs(results.results);
        res.json({ tracks, artists: [], albums: [] });
    } catch (error) {
        console.error("Search Error:", error.message);
        res.status(500).json({ error: 'Search failed' });
    }
});

// ۲. مسیر دیسکاور (صفحه اصلی)
app.get('/api/discover', async (req, res) => {
    try {
        const results = await Song.search({ query: 'Eminem', limit: 10 });
        const tracks = formatSongs(results.results);
        res.json({ tracks, albums: [] });
    } catch (error) {
        console.error("Discover Error:", error.message);
        res.json({ tracks: [], albums: [] });
    }
});

// ۳. مسیرهای فیک برای جلوگیری از ارور
app.get('/api/artist/:id', (req, res) => res.json({ artist: {}, tracks: [], albums: [] }));
app.get('/api/album/:id', (req, res) => res.json({ album: {}, tracks: [] }));
app.get('/api/download/:id', (req, res) => res.status(400).json({ error: 'Use streamUrl directly.' }));

app.listen(PORT, () => console.log(`🚀 Backend running on port ${PORT}`));
