import express from 'express';
import cors from 'cors';
import axios from 'axios';

const app = express();
app.use(cors());
const PORT = process.env.PORT || 10000;

app.get('/', (req, res) => {
    res.send('🚀 RapStream Backend (Saavn Direct API) is Live!');
});

// تابع کمکی برای تبدیل دیتای JioSaavn به فرمت اپ ما
const formatSongs = (results) => {
    if (!results || !Array.isArray(results)) return [];
    return results.map(song => {
        // پیدا کردن لینک دانلود ۳۲۰
        const downloadUrl = song.downloadUrl?.find(d => d.quality === '320kbps') || song.downloadUrl?.[song.downloadUrl?.length - 1];
        // پیدا کردن کاور ۵۰۰
        const image = song.image?.find(i => i.quality === '500x500') || song.image?.[song.image?.length - 1];
        
        return {
            id: song.id,
            title: song.name,
            artist: song.artists?.primary?.map(a => a.name).join(', ') || 'Unknown Artist',
            artistId: song.artists?.primary?.[0]?.id || '0',
            artworkUrl: image?.url || '',
            previewUrl: downloadUrl?.url || '',
            streamUrl: downloadUrl?.url || ''
        };
    }).filter(t => t.streamUrl);
};

// ۱. سرچ
app.get('/api/search', async (req, res) => {
    const query = req.query.q;
    if (!query) return res.status(400).json({ error: 'Query required' });

    try {
        const response = await axios.get(`https://jiosaavn-api.vercel.app/api/search/songs?query=${encodeURIComponent(query)}&limit=20`);
        const results = response.data?.data?.results || [];
        const tracks = formatSongs(results);
        res.json({ tracks, artists: [], albums: [] });
    } catch (error) {
        console.error("Search Error:", error.message);
        res.status(500).json({ error: 'Search failed' });
    }
});

// ۲. دیسکاور
app.get('/api/discover', async (req, res) => {
    try {
        const response = await axios.get(`https://jiosaavn-api.vercel.app/api/search/songs?query=Eminem&limit=10`);
        const results = response.data?.data?.results || [];
        const tracks = formatSongs(results);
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
