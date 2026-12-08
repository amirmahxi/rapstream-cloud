import express from 'express';
import cors from 'cors';
import { JioSaavnClient } from 'jiosaavn-api-client';

const app = express();
app.use(cors());
const PORT = process.env.PORT || 10000;

// ساخت کلاینت JioSaavn با تنظیمات پایدار
const client = new JioSaavnClient({
    baseUrl: "https://www.jiosaavn.com/api.php",
    timeoutMs: 15000 
});

app.get('/', (req, res) => {
    res.send('🚀 RapStream Backend (JioSaavn Client) is Live!');
});

// تابع کمکی برای تبدیل خروجی کتابخانه به فرمت اپ ما
const formatSongs = (results) => {
    if (!results || !Array.isArray(results)) return [];
    return results.map(song => {
        // این کتابخانه خودش لینکهای دانلود رو از قبل رمزگشایی کرده
        const downloadUrl = song.downloadLinks?.find(d => d.quality === '320kbps') || song.downloadLinks?.[0];
        const image = song.images?.find(i => i.quality === '500x500') || song.images?.[0];

        return {
            id: song.id,
            title: song.title,
            artist: song.artistNames?.join(', ') || 'Unknown Artist',
            artistId: song.artists?.primary?.[0]?.id || '0',
            artworkUrl: image?.url || '',
            previewUrl: downloadUrl?.url || '',
            streamUrl: downloadUrl?.url || ''
        };
    }).filter(t => t.streamUrl);
};

// ۱. مسیر سرچ
app.get('/api/search', async (req, res) => {
    const query = req.query.q;
    if (!query) return res.status(400).json({ error: 'Query required' });

    try {
        const searchResult = await client.searchSongs({ query: query, limit: 20 });
        if (!searchResult.success) throw new Error(searchResult.message);
        
        const tracks = formatSongs(searchResult.data.results);
        res.json({ tracks, artists: [], albums: [] });
    } catch (error) {
        console.error("Search Error:", error.message);
        res.status(500).json({ error: 'Search failed' });
    }
});

// ۲. مسیر دیسکاور (صفحه اصلی)
app.get('/api/discover', async (req, res) => {
    try {
        const searchResult = await client.searchSongs({ query: 'Eminem', limit: 10 });
        if (!searchResult.success) return res.json({ tracks: [], albums: [] });

        const tracks = formatSongs(searchResult.data.results);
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
