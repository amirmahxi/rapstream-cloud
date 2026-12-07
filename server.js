import express from 'express';
import cors from 'cors';
import axios from 'axios';
import gerdurPkg from 'gerdur-core';

const { initDeezerApi, getTrackInfo, downloadTrackBuffer, addTrackTags } = gerdurPkg;

const app = express();
app.use(cors());
const PORT = process.env.PORT || 5000;
const ARL_TOKEN = process.env.ARL_TOKEN;

// یک مسیر تست برای اینکه ببینیم سرور بالا اومده یا نه
app.get('/', (req, res) => {
    res.send('🚀 RapStream Backend is Running!');
});

// مقداردهی اولیه دیزر
if (ARL_TOKEN) {
    initDeezerApi(ARL_TOKEN)
        .then(() => console.log('✅ Deezer API initialized.'))
        .catch(err => console.error('❌ Deezer Init Failed:', err.message));
} else {
    console.error('❌ ARL_TOKEN is missing in Environment Variables!');
}

app.get('/api/search', async (req, res) => {
    const query = req.query.q;
    if (!query) return res.status(400).json({ error: 'Query required' });

    try {
        const [tracksRes, artistsRes, albumsRes] = await Promise.all([
            axios.get(`https://api.deezer.com/search?q=${encodeURIComponent(query)}&limit=30`),
            axios.get(`https://api.deezer.com/search/artist?q=${encodeURIComponent(query)}&limit=6`),
            axios.get(`https://api.deezer.com/search/album?q=${encodeURIComponent(query)}&limit=10`)
        ]);

        const tracks = tracksRes.data.data.map(t => ({ id: t.id, title: t.title, artist: t.artist.name, artistId: t.artist.id, artworkUrl: t.album.cover_medium, previewUrl: t.preview }));
        const artists = artistsRes.data.data.map(a => ({ id: a.id, name: a.name, picture: a.picture_medium }));
        const albums = albumsRes.data.data.map(a => ({ id: a.id, title: a.title, artist: a.artist.name, cover: a.cover_medium }));

        res.json({ tracks, artists, albums });
    } catch (error) {
        res.status(500).json({ error: 'Search failed' });
    }
});

app.get('/api/artist/:id', async (req, res) => {
    try {
        const [artistRes, topTracksRes, albumsRes] = await Promise.all([
            axios.get(`https://api.deezer.com/artist/${req.params.id}`),
            axios.get(`https://api.deezer.com/artist/${req.params.id}/top?limit=20`),
            axios.get(`https://api.deezer.com/artist/${req.params.id}/albums?limit=10`)
        ]);

        const tracks = topTracksRes.data.data.map(t => ({ id: t.id, title: t.title, artist: t.artist.name, artistId: t.artist.id, artworkUrl: t.album.cover_medium, previewUrl: t.preview }));
        const albums = albumsRes.data.data.map(a => ({ id: a.id, title: a.title, cover: a.cover_medium }));
        res.json({ artist: artistRes.data, tracks, albums });
    } catch (error) {
        res.status(500).json({ error: 'Artist fetch failed' });
    }
});

app.get('/api/album/:id', async (req, res) => {
    try {
        const albumRes = await axios.get(`https://api.deezer.com/album/${req.params.id}`);
        const tracks = albumRes.data.tracks.data.map(t => ({ id: t.id, title: t.title, artist: t.artist.name, artistId: t.artist.id, artworkUrl: albumRes.data.cover_medium, previewUrl: t.preview }));
        res.json({ album: albumRes.data, tracks });
    } catch (error) {
        res.status(500).json({ error: 'Album fetch failed' });
    }
});

app.get('/api/discover', async (req, res) => {
    try {
        const [chartTracksRes, chartAlbumsRes] = await Promise.all([
            axios.get(`https://api.deezer.com/chart/0/tracks?limit=15`),
            axios.get(`https://api.deezer.com/chart/0/albums?limit=10`)
        ]);
        const tracks = chartTracksRes.data.data.map(t => ({ id: t.id, title: t.title, artist: t.artist.name, artistId: t.artist.id, artworkUrl: t.album.cover_medium, previewUrl: t.preview }));
        const albums = chartAlbumsRes.data.data.map(a => ({ id: a.id, title: a.title, artist: a.artist.name, cover: a.cover_medium }));
        res.json({ tracks, albums });
    } catch (error) {
        res.status(500).json({ error: 'Discover fetch failed' });
    }
});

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
        console.error("Download Error Details:", error); // این خط رو اضافه کن
        res.status(500).json({ error: 'Download failed', details: error.message }); // اینجا details رو اضافه کردم
    }
});

app.listen(PORT, () => console.log(`🚀 Backend running on port ${PORT}`));
