import 'global-agent/bootstrap.js'; // 👈 این خط باید همیشه اولین خط باشه
import express from 'express';
import cors from 'cors';
import axios from 'axios';
import gerdurPkg from 'gerdur-core';

const { initDeezerApi, getTrackInfo, downloadTrackBuffer, addTrackTags } = gerdurPkg;

const app = express();
app.use(cors());
const PORT = process.env.PORT || 5000;
const ARL_TOKEN = process.env.ARL_TOKEN;

app.get('/', (req, res) => {
    res.send('🚀 RapStream Backend is Running with Proxy!');
});

if (ARL_TOKEN) {
    initDeezerApi(ARL_TOKEN)
        .then(() => console.log('✅ Deezer API initialized.'))
        .catch(err => console.error('❌ Deezer Init Failed:', err.message));
}

// ... (بقیه کدهای مربوط به search و discover همون‌طور که قبلاً بود بمونن) ...

app.get('/api/download/:id', async (req, res) => {
    try {
        const track = await getTrackInfo(req.params.id);
        
        // آدرس پروکسی کلادفلر خودت (لینک ورکر رو اینجا بذار)
        const workerProxyUrl = 'https://amirmahxi.michaelsco3440.workers.dev/'; 
        
        // لینک مستقیم دانلود دیزر
        const directDeezerUrl = track.downloadUrl; 

        // درخواست دانلود از طریق پروکسی کلادفلر
        const proxyUrl = `${workerProxyUrl}?url=${encodeURIComponent(directDeezerUrl)}`;
        
        const response = await axios.get(proxyUrl, { 
            responseType: 'arraybuffer',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
            }
        });
        
        const buffer = Buffer.from(response.data);
        
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Content-Disposition', `attachment; filename="${track.title}.mp3"`);
        res.send(buffer);
    } catch (error) {
        console.error("Download Error Details:", error.message);
        res.status(500).json({ error: 'Download failed', details: error.message });
    }
});

app.listen(PORT, () => console.log(`🚀 Backend running on port ${PORT}`));
