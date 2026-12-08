import express from 'express';
import cors from 'cors';
import SaavnAPI from 'saavnapi';

const { SaavnAPI } = pkg;
const app = express();
app.use(cors());
const PORT = process.env.PORT || 10000;

// مسیر روت برای تست
app.get('/', (req, res) => {
    res.send('🚀 RapStream Backend (Saavn Edition) is Running!');
});

// ۱. سرچ آهنگ
app.get('/api/search', async (req, res) => {
    const query = req.query.q;
    if (!query) return res.status(400).json({ error: 'Query required' });

    try {
        const results = await SaavnAPI.search.searchSongs({ query: query, page: 0, limit: 20 });
        
        if (!results || !results.data) return res.json({ tracks: [], artists: [], albums: [] });

        const tracks = results.data.map(song => {
            // پیدا کردن بهترین کیفیت عکس و صدا
            const artwork = song.images.find(img => img.quality === '500x500') || song.images[0];
            const downloadUrl = song.downloadUrls.find(d => d.quality === '320kbps') || song.downloadUrls[song.downloadUrls.length - 1];

            return {
                id: song.id,
                title: song.title,
                artist: song.artists.primary.map(a => a.name).join(', '),
                artistId: song.artists.primary[0]?.id || '0',
                artworkUrl: artwork ? artwork.url : '',
                previewUrl: downloadUrl ? downloadUrl.url : '', // از همین لینک برای پخش استفاده میشه
                streamUrl: downloadUrl ? downloadUrl.url : ''    // لینک کامل برای دانلود
            };
        }).filter(t => t.streamUrl);

        // برای اینکه با کدهای فرانت‌اند هماهنگ باشه، آرتیست و آلبوم رو خالی برمی‌گردونیم
        res.json({ tracks: tracks, artists: [], albums: [] });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Search failed' });
    }
});

// ۲. کشف آهنگ‌های داغ (چون Saavn چارت نداره، یه سری آهنگ ثابت برمی‌گردونیم)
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

// بقیه مسیرها (آرتیست و آلبوم) رو فعلاً خالی می‌ذاریم تا ارور ندن
app.get('/api/artist/:id', (req, res) => res.json({ artist: {}, tracks: [], albums: [] }));
app.get('/api/album/:id', (req, res) => res.json({ album: {}, tracks: [] }));

// ۳. مسیر دانلود (تغییر مهم: دیگه از رندر دانلود نمی‌کنه، بلکه لینک مستقیم رو به کاربر میده)
app.get('/api/download/:id', async (req, res) => {
    // این مسیر دیگه عملاً استفاده نمیشه، چون توی فرانت‌اند لینک مستقیم رو می‌ذاریم
    res.status(400).json({ error: 'Direct download is disabled, use streamUrl instead.' });
});

app.listen(PORT, () => console.log(`🚀 Backend running on port ${PORT}`));
