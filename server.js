import express from 'express';
import cors from 'cors';
import axios from 'axios';
import crypto from 'crypto';

const app = express();
app.use(cors());
const PORT = process.env.PORT || 10000;

app.get('/', (req, res) => {
    res.send('🚀 RapStream Backend (Direct JioSaavn API) is Live!');
});

// تابع رمزگشایی لینک (الگوریتم DES-ECB)
const decryptUrl = (encryptedUrl) => {
    if (!encryptedUrl) return '';
    try {
        const key = Buffer.from('38346591');
        const iv = Buffer.from('00000000');
        const decipher = crypto.createDecipheriv('des-ecb', key, iv);
        decipher.setAutoPadding(true);
        let decrypted = decipher.update(encryptedUrl, 'base64', 'utf8');
        decrypted += decipher.final('utf8');
        // ارتقا به کیفیت 320
        return decrypted.replace('_96.mp4', '_320.mp4').replace('preview.saavncdn.com', 'aac.saavncdn.com');
    } catch (e) {
        return '';
    }
};

// تابع کمکی برای فرمت کردن دیتا
const formatSongs = (results) => {
    if (!results || !Array.isArray(results)) return [];
    return results.map(song => {
        const downloadUrl = decryptUrl(song.encrypted_media_url);
        return {
            id: song.id,
            title: song.song,
            artist: song.primary_artists || 'Unknown Artist',
            artistId: song.artistMap?.primary_artists?.[0]?.id || '0',
            artworkUrl: song.image?.replace('150x150', '500x500') || '',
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
        const response = await axios.get(`https://www.jiosaavn.com/api.php?__call=autocomplete.get&_format=json&_marker=0&api_version=4&ctx=web6dot0&query=${encodeURIComponent(query)}`);
        const results = response.data?.songs?.data || [];
        const tracks = formatSongs(results);
        res.json({ tracks, artists: [], albums: [] });
    } catch (error) {
        console.error("Search Error:", error.message);
        res.status(500).json({ error: 'Search failed' });
    }
});

// ۲. مسیر دیسکاور
app.get('/api/discover', async (req, res) => {
    try {
        // از یه آهنگ معروف برای دیسکاور استفاده می‌کنیم
        const response = await axios.get(`https://www.jiosaavn.com/api.php?__call=autocomplete.get&_format=json&_marker=0&api_version=4&ctx=web6dot0&query=Eminem`);
        const results = response.data?.songs?.data || [];
        const tracks = formatSongs(results);
        res.json({ tracks, albums: [] });
    } catch (error) {
        console.error("Discover Error:", error.message);
        res.json({ tracks: [], albums: [] });
    }
});

// ۳. مسیرهای فیک
app.get('/api/artist/:id', (req, res) => res.json({ artist: {}, tracks: [], albums: [] }));
app.get('/api/album/:id', (req, res) => res.json({ album: {}, tracks: [] }));
app.get('/api/download/:id', (req, res) => res.status(400).json({ error: 'Use streamUrl directly.' }));

app.listen(PORT, () => console.log(`🚀 Backend running on port ${PORT}`));
