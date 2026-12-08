import express from 'express';
import cors from 'cors';
import axios from 'axios';
import gerdurPkg from 'gerdur-core';

const { initDeezerApi, getTrackInfo, downloadTrackBuffer, addTrackTags } = gerdurPkg;

// ⚠️ آدرس Cloudflare Worker خودت رو اینجا بذار (بدون علامت اسلش آخر)
const WORKER_URL = 'https://amirmahxi.michaelsco3440.workers.dev'; 

// 🪄 ترفند: رهگیری درخواست‌های Axios و فرستادنشون به کلادفلر
const originalAxiosGet = axios.get;
axios.get = function(url, config) {
    if (url.includes('api.deezer.com') || url.includes('cdns-preview') || url.includes('e-cdns')) {
        url = `${WORKER_URL}/?url=${encodeURIComponent(url)}`;
    }
    return originalAxiosGet(url, config);
};

const app = express();
app.use(cors());
const PORT = process.env.PORT || 10000;
const ARL_TOKEN = process.env.ARL_TOKEN;

app.get('/', (req, res) => {
    res.send('🚀 RapStream Backend is Running with Cloudflare Proxy!');
});

// لاگین به دیزر (حالا از طریق کلادفلر رد میشه)
if (ARL_TOKEN) {
    initDeezerApi(ARL_TOKEN)
        .then(() => console.log('✅ Deezer API initialized successfully via Proxy.'))
        .catch(err => console.error('❌ Deezer Init Failed:', err.message));
}

// ... (بقیه کدهای search و discover و artist و album بدون تغییر همون قبلیا باشن) ...

app.get('/api/download/:id', async (req, res) => {
    try {
        const track = await getTrackInfo(req.params.id);
        const audioBuffer = await downloadTrackBuffer(track, 1);
        if (!audioBuffer) throw new Error('Not available');
        const { buffer } = await addTrackTags(audioBuffer, track);
        
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Content-Disposition', `attachment; filename="${track.title}.mp3"`);
        res.send(buffer);
    } catch (error) {
        console.error("Download Error Details:", error.message);
        res.status(500).json({ error: 'Download failed', details: error.message });
    }
});

app.listen(PORT, () => console.log(`🚀 Backend running on port ${PORT}`));
