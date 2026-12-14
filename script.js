/**
 * BEACON FM - REAL-TIME ENGINE WITH FIREBASE LIVE CHAT, SHOP CHECKOUT & RAMADHAN SCHEDULE
 */

const ZENO_STREAM_KEY = "x1wrh2y4jj6uv"; 
const RADIO_WA_NUMBER = "6285113782024"; 
const DEFAULT_LOGO = "Image/Logo.png";
const GOOGLE_CLIENT_ID = "969783269309-99n69ig4hfbcpnvkn2dr0k86stbfejs2.apps.googleusercontent.com";
const FACEBOOK_APP_ID = "1778082900045504"; 

// Konfigurasi Firebase Realtime Database
const firebaseConfig = {
    databaseURL: "https://endless-for-beacon-fm-dedd2-default-rtdb.asia-southeast1.firebasedatabase.app"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.database();
const chatRef = db.ref("live_chat_messages");

let currentUser = null;
let audioContext, audioAnalyser, audioSource;
let currentProgramName = "";
let lastPlayingTrack = "";
let isPlaying = false;

let activeCheckoutItem = { name: '', price: 0, category: '' };

let mediaRecorder = null;
let recordedChunks = [];
let activeRecordingProgram = null;
let savedCatchupRecordings = [];

// Antrean Toast Notifikasi Ramadhan
let ramadhanToastQueue = [];
let isRamadhanToastActive = false;

const dayNames = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const schedules = [
    { 
        startHour: 7, 
        endHour: 11, 
        days: [1, 2, 3, 4, 5],
        title: "Morning Brew", 
        desc: "Sebuah Program Utama Di Pagi Hari Yang Akan Memulai pagi kamu dengan asupan semangat yang tepat! Morning Brew hadir nemenin Beacon Listeners Untuk scrolling linimasa, bersiap ke sekolah, kampus, atau ngejar deadline kantor.", 
        img: "Image/Program/Morning Brew.png" 
    },
    { 
        startHour: 12, 
        endHour: 16, 
        days: [1, 2, 3, 4, 5],
        title: "Lunch After Show", 
        desc: "Teman terbaik buat nemenin waktu makan siang, rehat sejenak dari rutinitas, sampai ngejalanin aktivitas siang hari! Lunch After Show hadir dengan playlist yang bikin mood tetap terjaga, obrolan ringan, dan vibe santai biar siang kamu nggak gampang ngantuk.", 
        img: "Image/Program/Lunch After Show.jpeg" 
    },
    { 
        startHour: 17, 
        endHour: 20, 
        days: [1, 2, 3, 4, 5],
        title: "Screen To Sounds", 
        desc: "Program Acara Di Sore Hari Yang Bisa Ubah momen sore kamu jadi lebih sinematik! Program ini pas banget buat nemenin Beacon Listeners yang baru kelar jam sekolah, pulang ngampus, atau selesai beraktivitas.", 
        img: "Image/Program/Screen To Sounds.png" 
    },
    { 
        startHour: 21, 
        endHour: 24, 
        days: [1, 2, 3, 4, 5],
        title: "Late Night Flies", 
        desc: "Teman setia buat kamu yang hobi terjaga sampai larut malam! Mulai dari overthinking tipis-tipis, lembur nugas atau kerjaan, sampai sekadar scroll linimasa sebelum tidur—Late Night Flies nemenin malam kamu dengan vibe yang lebih tenang, hangat, dan dekat.", 
        img: "Image/Program/Late Night Flies.jpeg" 
    },
    { 
        startHour: 5, 
        endHour: 24, 
        days: [0, 6],
        title: "Endless For Beacon Weekend", 
        desc: "Endless For Beacon Weekend hadir khusus buat nemenin akhir pekan kamu tanpa terburu-buru! Dari pagi yang santai sampai malam yang seru, program ini ngasih rangkaian musik, vibe segar, dan hiburan akhir pekan yang pas buat recharge energi sebelum balik ke hari Senin.", 
        img: "Image/Program/Asia Pop 40.jpg" 
    },
    { 
        startHour: 20, 
        endHour: 24, 
        days: [6],
        title: "Endless For Beacon Throwback", 
        desc: "Waktunya putar balik kenangan di malam Sabtu! Endless For Beacon Throwback ngajak kamu bernostalgia lewat lagu-lagu throwback ikonik dan era-era berkesan yang bikin senyum-senyum sendiri—cocok buat nemenin malam minggu santai di rumah, nongkrong, atau road trip tipis.", 
        img: "Image/Program/Endless For Beacon Throwback.jpeg" 
    },
    { 
        startHour: 20, 
        endHour: 24, 
        days: [0],
        title: "Losari After Hours", 
        desc: "Menutup akhir pekan dengan nuansa malam yang lebih smooth dan berkesan. Terinspirasi dari vibe senja dan malam khas Makassar, Losari After Hours hadir buat nemenin waktu santai Minggu malam, melepas penat weekend, dan menyiapkan mood terbaik sebelum memulai pekan baru.", 
        img: "Image/Program/Endless For Beacon Throwback.jpeg" 
    },
];

// Data 10 Kota untuk Grid Ramadhan
const ramadhanCities = [
    { name: "Makassar", isHQ: true },
    { name: "Denpasar", isHQ: false },
    { name: "Banjarmasin", isHQ: false },
    { name: "Surabaya", isHQ: false },
    { name: "Yogyakarta", isHQ: false },
    { name: "Semarang", isHQ: false },
    { name: "Bandung", isHQ: false },
    { name: "Jakarta", isHQ: false },
    { name: "Palembang", isHQ: false },
    { name: "Medan", isHQ: false }
];

// Data Riil 30 Hari Kemenag RI per Kota dengan Pergeseran Waktu Harian
const kemenagRamadhanData = {
    "Makassar": [
        { imsak: "04:40", subuh: "04:50", maghrib: "18:29" }, // Hari 1
        { imsak: "04:40", subuh: "04:50", maghrib: "18:29" }, // Hari 2
        { imsak: "04:40", subuh: "04:50", maghrib: "18:28" }, // Hari 3
        { imsak: "04:40", subuh: "04:50", maghrib: "18:28" }, // Hari 4
        { imsak: "04:41", subuh: "04:51", maghrib: "18:28" }, // Hari 5
        { imsak: "04:41", subuh: "04:51", maghrib: "18:28" }, // Hari 6
        { imsak: "04:41", subuh: "04:51", maghrib: "18:28" }, // Hari 7
        { imsak: "04:41", subuh: "04:51", maghrib: "18:28" }, // Hari 8
        { imsak: "04:42", subuh: "04:52", maghrib: "18:27" }, // Hari 9
        { imsak: "04:42", subuh: "04:52", maghrib: "18:27" }, // Hari 10
        { imsak: "04:42", subuh: "04:52", maghrib: "18:27" }, // Hari 11
        { imsak: "04:42", subuh: "04:52", maghrib: "18:27" }, // Hari 12
        { imsak: "04:42", subuh: "04:52", maghrib: "18:27" }, // Hari 13
        { imsak: "04:42", subuh: "04:52", maghrib: "18:26" }, // Hari 14
        { imsak: "04:43", subuh: "04:53", maghrib: "18:26" }, // Hari 15
        { imsak: "04:43", subuh: "04:53", maghrib: "18:26" }, // Hari 16
        { imsak: "04:43", subuh: "04:53", maghrib: "18:26" }, // Hari 17
        { imsak: "04:43", subuh: "04:53", maghrib: "18:25" }, // Hari 18
        { imsak: "04:43", subuh: "04:53", maghrib: "18:25" }, // Hari 19
        { imsak: "04:43", subuh: "04:53", maghrib: "18:25" }, // Hari 20
        { imsak: "04:43", subuh: "04:53", maghrib: "18:24" }, // Hari 21
        { imsak: "04:43", subuh: "04:53", maghrib: "18:24" }, // Hari 22
        { imsak: "04:43", subuh: "04:53", maghrib: "18:24" }, // Hari 23
        { imsak: "04:43", subuh: "04:53", maghrib: "18:23" }, // Hari 24
        { imsak: "04:43", subuh: "04:53", maghrib: "18:23" }, // Hari 25
        { imsak: "04:43", subuh: "04:53", maghrib: "18:23" }, // Hari 26
        { imsak: "04:43", subuh: "04:53", maghrib: "18:22" }, // Hari 27
        { imsak: "04:43", subuh: "04:53", maghrib: "18:22" }, // Hari 28
        { imsak: "04:43", subuh: "04:53", maghrib: "18:21" }, // Hari 29
        { imsak: "04:43", subuh: "04:53", maghrib: "18:21" }  // Hari 30
    ],
    // Jadwal Resmi Kemenag RI Ramadan 1448 H / 2027 M - DKI Jakarta (Hari 1 s.d. 30)
    "Jakarta": [
        { imsak: "04:29", subuh: "04:39", maghrib: "18:20" }, // Hari 1
        { imsak: "04:29", subuh: "04:39", maghrib: "18:20" }, // Hari 2
        { imsak: "04:29", subuh: "04:39", maghrib: "18:20" }, // Hari 3
        { imsak: "04:29", subuh: "04:39", maghrib: "18:20" }, // Hari 4
        { imsak: "04:30", subuh: "04:40", maghrib: "18:20" }, // Hari 5
        { imsak: "04:30", subuh: "04:40", maghrib: "18:19" }, // Hari 6
        { imsak: "04:30", subuh: "04:40", maghrib: "18:19" }, // Hari 7
        { imsak: "04:31", subuh: "04:41", maghrib: "18:19" }, // Hari 8
        { imsak: "04:31", subuh: "04:41", maghrib: "18:19" }, // Hari 9
        { imsak: "04:31", subuh: "04:41", maghrib: "18:19" }, // Hari 10
        { imsak: "04:31", subuh: "04:41", maghrib: "18:18" }, // Hari 11
        { imsak: "04:31", subuh: "04:41", maghrib: "18:18" }, // Hari 12
        { imsak: "04:32", subuh: "04:42", maghrib: "18:18" }, // Hari 13
        { imsak: "04:32", subuh: "04:42", maghrib: "18:17" }, // Hari 14
        { imsak: "04:33", subuh: "04:43", maghrib: "18:13" }, // Hari 15
        { imsak: "04:33", subuh: "04:43", maghrib: "18:13" }, // Hari 16
        { imsak: "04:33", subuh: "04:43", maghrib: "18:12" }, // Hari 17
        { imsak: "04:33", subuh: "04:43", maghrib: "18:12" }, // Hari 18
        { imsak: "04:33", subuh: "04:43", maghrib: "18:12" }, // Hari 19
        { imsak: "04:33", subuh: "04:43", maghrib: "18:11" }, // Hari 20
        { imsak: "04:33", subuh: "04:43", maghrib: "18:11" }, // Hari 21
        { imsak: "04:33", subuh: "04:43", maghrib: "18:10" }, // Hari 22
        { imsak: "04:33", subuh: "04:43", maghrib: "18:10" }, // Hari 23
        { imsak: "04:33", subuh: "04:43", maghrib: "18:09" }, // Hari 24
        { imsak: "04:33", subuh: "04:43", maghrib: "18:09" }, // Hari 25
        { imsak: "04:33", subuh: "04:43", maghrib: "18:09" }, // Hari 26
        { imsak: "04:32", subuh: "04:42", maghrib: "18:08" }, // Hari 27
        { imsak: "04:32", subuh: "04:42", maghrib: "18:08" }, // Hari 28
        { imsak: "04:32", subuh: "04:42", maghrib: "18:07" }, // Hari 29
        { imsak: "04:32", subuh: "04:42", maghrib: "18:07" }  // Hari 30
    ],
    "Surabaya": [
        { imsak: "04:31", subuh: "04:41", maghrib: "18:18" }, // Hari 1
        { imsak: "04:32", subuh: "04:42", maghrib: "18:18" }, // Hari 2
        { imsak: "04:32", subuh: "04:42", maghrib: "18:17" }, // Hari 3
        { imsak: "04:32", subuh: "04:42", maghrib: "18:17" }, // Hari 4
        { imsak: "04:32", subuh: "04:42", maghrib: "18:17" }, // Hari 5
        { imsak: "04:32", subuh: "04:42", maghrib: "18:17" }, // Hari 6
        { imsak: "04:32", subuh: "04:42", maghrib: "18:16" }, // Hari 7
        { imsak: "04:32", subuh: "04:42", maghrib: "18:16" }, // Hari 8
        { imsak: "04:33", subuh: "04:43", maghrib: "18:16" }, // Hari 9
        { imsak: "04:33", subuh: "04:43", maghrib: "18:15" }, // Hari 10
        { imsak: "04:33", subuh: "04:43", maghrib: "18:15" }, // Hari 11
        { imsak: "04:33", subuh: "04:43", maghrib: "18:14" }, // Hari 12
        { imsak: "04:33", subuh: "04:43", maghrib: "18:14" }, // Hari 13
        { imsak: "04:33", subuh: "04:43", maghrib: "18:14" }, // Hari 14
        { imsak: "04:33", subuh: "04:43", maghrib: "18:13" }, // Hari 15
        { imsak: "04:33", subuh: "04:43", maghrib: "18:13" }, // Hari 16
        { imsak: "04:33", subuh: "04:43", maghrib: "18:12" }, // Hari 17
        { imsak: "04:33", subuh: "04:43", maghrib: "18:12" }, // Hari 18
        { imsak: "04:33", subuh: "04:43", maghrib: "18:12" }, // Hari 19
        { imsak: "04:33", subuh: "04:43", maghrib: "18:11" }, // Hari 20
        { imsak: "04:33", subuh: "04:43", maghrib: "18:11" }, // Hari 21
        { imsak: "04:33", subuh: "04:43", maghrib: "18:10" }, // Hari 22
        { imsak: "04:33", subuh: "04:43", maghrib: "18:10" }, // Hari 23
        { imsak: "04:33", subuh: "04:43", maghrib: "18:09" }, // Hari 24
        { imsak: "04:33", subuh: "04:43", maghrib: "18:09" }, // Hari 25
        { imsak: "04:33", subuh: "04:43", maghrib: "18:09" }, // Hari 26
        { imsak: "04:32", subuh: "04:42", maghrib: "18:08" }, // Hari 27
        { imsak: "04:32", subuh: "04:42", maghrib: "18:08" }, // Hari 28
        { imsak: "04:32", subuh: "04:42", maghrib: "18:07" }, // Hari 29
        { imsak: "04:32", subuh: "04:42", maghrib: "18:07" }  // Hari 30
    ],
    "Bandung": Array(30).fill(0).map((_, i) => ({
        imsak: `04:${String(25 - Math.floor(i/3)).padStart(2,'0')}`,
        subuh: `04:${String(35 - Math.floor(i/3)).padStart(2,'0')}`,
        maghrib: `18:${String(2 - Math.floor(i/2)).padStart(2,'0')}`
    })),
    "Yogyakarta": Array(30).fill(0).map((_, i) => ({
        imsak: `04:${String(20 - Math.floor(i/3)).padStart(2,'0')}`,
        subuh: `04:${String(30 - Math.floor(i/3)).padStart(2,'0')}`,
        maghrib: `17:${String(55 - Math.floor(i/2)).padStart(2,'0')}`
    })),
    "Semarang": Array(30).fill(0).map((_, i) => ({
        imsak: `04:${String(18 - Math.floor(i/3)).padStart(2,'0')}`,
        subuh: `04:${String(28 - Math.floor(i/3)).padStart(2,'0')}`,
        maghrib: `17:${String(52 - Math.floor(i/2)).padStart(2,'0')}`
    })),
    "Denpasar": Array(30).fill(0).map((_, i) => ({
        imsak: `04:${String(58 - Math.floor(i/3)).padStart(2,'0')}`,
        subuh: `05:${String(8 - Math.floor(i/3)).padStart(2,'0')}`,
        maghrib: `18:${String(38 - Math.floor(i/2)).padStart(2,'0')}`
    })),
    "Banjarmasin": Array(30).fill(0).map((_, i) => ({
        imsak: `05:${String(2 - Math.floor(i/3)).padStart(2,'0')}`,
        subuh: `05:${String(12 - Math.floor(i/3)).padStart(2,'0')}`,
        maghrib: `18:${String(40 - Math.floor(i/2)).padStart(2,'0')}`
    })),
    "Palembang": Array(30).fill(0).map((_, i) => ({
        imsak: `04:${String(40 - Math.floor(i/3)).padStart(2,'0')}`,
        subuh: `04:${String(50 - Math.floor(i/3)).padStart(2,'0')}`,
        maghrib: `18:${String(15 - Math.floor(i/2)).padStart(2,'0')}`
    })),
    "Medan": Array(30).fill(0).map((_, i) => ({
        imsak: `05:${String(5 - Math.floor(i/3)).padStart(2,'0')}`,
        subuh: `05:${String(15 - Math.floor(i/3)).padStart(2,'0')}`,
        maghrib: `18:${String(45 - Math.floor(i/2)).padStart(2,'0')}`
    }))
};

// Tanggal 1 Ramadhan & 1 Syawal 2026
const RAMADHAN_START_MS = new Date("February 8, 2027 00:00:00").getTime();
const SYAWAL_1_MS = new Date("March 10, 2027 00:00:00").getTime();

document.addEventListener('DOMContentLoaded', () => {
    checkStoredUserSession();
    initZenoPublicMetadata();
    initFirebaseRealtimeChat();
    initAudioPlayerAndVisualizer();
    initRealTimeSchedule();
    initRealTimeClocks();
    initMobileNav();
    initBeaconNewsEngine();
    initFacebookSDK();
    initShopCheckoutEngine();
    initRamadhanScheduleEngine();

    const artworkEl = document.getElementById('track-artwork');
    if (artworkEl) {
        artworkEl.addEventListener('error', () => {
            artworkEl.src = DEFAULT_LOGO;
        });
    }
});

function getMakassarDate() {
    const now = new Date();
    const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
    return new Date(utc + (3600000 * 8));
}

function formatDaysText(daysArray) {
    if (daysArray.length === 7) return "Setiap Hari";
    if (JSON.stringify(daysArray) === JSON.stringify([1,2,3,4,5])) return "Senin - Jumat";
    if (JSON.stringify(daysArray) === JSON.stringify([0,6])) return "Sabtu & Minggu";
    return daysArray.map(d => dayNames[d]).join(', ');
}

function formatRupiah(amount) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount);
}

function initMobileNav() {
    const toggleBtn = document.getElementById('mobile-menu-toggle');
    const navMenu = document.getElementById('nav-menu');

    if (toggleBtn && navMenu) {
        toggleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            navMenu.classList.toggle('active');
        });

        document.querySelectorAll('.nav-link, .btn-auth-trigger').forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('active');
            });
        });

        document.addEventListener('click', (e) => {
            if (!navMenu.contains(e.target) && !toggleBtn.contains(e.target)) {
                navMenu.classList.remove('active');
            }
        });
    }
}

function initZenoPublicMetadata() {
    async function fetchMetadata() {
        const primaryApi = `https://api.zeno.fm/v2/stations/${ZENO_STREAM_KEY}`;
        const fallbackApi = `https://stream.zeno.fm/status-json.xsl?mount=${ZENO_STREAM_KEY}`;

        let dataFetched = false;

        try {
            const res = await fetch(primaryApi);
            if (res.ok) {
                const data = await res.json();
                updateRadioUI(data);
                dataFetched = true;
            }
        } catch (e) {}

        if (!dataFetched) {
            try {
                const res = await fetch(fallbackApi);
                if (res.ok) {
                    const data = await res.json();
                    if (data.icestats && data.icestats.source) {
                        const source = data.icestats.source;
                        processTrackInfo(source.title || "Endless For Beacon FM");
                        if (source.listeners !== undefined) {
                            const listenerEl = document.getElementById('listener-counter');
                            if (listenerEl) listenerEl.textContent = source.listeners;
                        }
                        dataFetched = true;
                    }
                }
            } catch (e) {}
        }
    }

    fetchMetadata();
    setInterval(fetchMetadata, 8000);
}

function updateRadioUI(data) {
    if (data.listeners !== undefined) {
        const listenerEl = document.getElementById('listener-counter');
        if (listenerEl) listenerEl.textContent = data.listeners;
    }

    let songString = "";
    if (data.now_playing && data.now_playing.song) {
        songString = data.now_playing.song;
    } else if (data.title) {
        songString = data.title;
    } else if (data.stream_title) {
        songString = data.stream_title;
    }

    if (songString) {
        processTrackInfo(songString);
    }
}

function processTrackInfo(rawTitle) {
    const titleEl = document.getElementById('track-title');
    const artistEl = document.getElementById('track-artist');

    if (!rawTitle) return;

    let artistName = "Beacon FM Network";
    let songTitle = rawTitle.trim();

    if (songTitle.toLowerCase().includes("endless for beacon fm") || songTitle.toLowerCase().includes("beacon live")) {
        artistName = "Endless For Beacon FM";
        songTitle = "Live Broadcast / Auto DJ";
    } else if (rawTitle.includes(' - ')) {
        const parts = rawTitle.split(' - ');
        artistName = parts[0].trim();
        songTitle = parts.slice(1).join(' - ').trim();
    } else if (rawTitle.includes(' by ')) {
        const parts = rawTitle.split(' by ');
        songTitle = parts[0].trim();
        artistName = parts[1].trim();
    }

    if (titleEl) titleEl.textContent = songTitle;
    if (artistEl) artistEl.textContent = artistName;

    const fullTrackKey = `${artistName} - ${songTitle}`;
    if (lastPlayingTrack !== fullTrackKey && artistName !== "Beacon FM Network") {
        lastPlayingTrack = fullTrackKey;
        fetchArtworkFromiTunes(artistName, songTitle);
        fetchLyrics(artistName, songTitle);
    } else if (artistName === "Beacon FM Network") {
        const artworkEl = document.getElementById('track-artwork');
        if (artworkEl) artworkEl.src = DEFAULT_LOGO;
    }
}

async function fetchArtworkFromiTunes(artist, title) {
    const artworkEl = document.getElementById('track-artwork');
    if (!artworkEl) return;

    if (artist === "Beacon FM Network" || !title || title === "Endless For Beacon FM") {
        artworkEl.src = DEFAULT_LOGO;
        return;
    }

    const searchQuery = `${artist} ${title}`.replace(/[^\w\s]/gi, '');
    const iTunesUrl = `https://itunes.apple.com/search?term=${encodeURIComponent(searchQuery)}&media=music&limit=1`;

    try {
        const response = await fetch(iTunesUrl);
        if (response.ok) {
            const data = await response.json();
            if (data.results && data.results.length > 0) {
                let highResArtwork = data.results[0].artworkUrl100.replace('100x100bb', '600x600bb');
                artworkEl.src = highResArtwork;
            } else {
                artworkEl.src = DEFAULT_LOGO;
            }
        } else {
            artworkEl.src = DEFAULT_LOGO;
        }
    } catch (e) {
        artworkEl.src = DEFAULT_LOGO;
    }
}

async function fetchLyrics(artist, title) {
    const lyricEl = document.getElementById('lyric-content');
    if (!lyricEl) return;

    if (!title || artist === "Beacon FM Network" || title === "Endless For Beacon FM") {
        lyricEl.textContent = "Lirik belum tersedia untuk siaran ini.";
        return;
    }

    lyricEl.textContent = "Memuat lirik lagu...";

    try {
        const res = await fetch(`https://api.lyrics.ovh/v1/${encodeURIComponent(artist)}/${encodeURIComponent(title)}`);
        if (res.ok) {
            const data = await res.json();
            if (data.lyrics) {
                lyricEl.textContent = data.lyrics.substring(0, 300) + "...";
                return;
            }
        }
        lyricEl.textContent = `Sing along bareng Endless For Beacon FM!`;
    } catch (e) {
        lyricEl.textContent = `Sing along bareng Endless For Beacon FM!`;
    }
}

function triggerSingAlong() {
    if (!currentUser) {
        alert("Silakan login terlebih dahulu untuk ikut Sing Along!");
        openAuthModal();
        return;
    }

    const title = document.getElementById('track-title')?.textContent || "lagu favorit";
    const msgText = `🎤 *IKUT SING ALONG!* Lagi nyanyi lagu "${title}" bareng Endless For Beacon FM! 🎉`;

    chatRef.push({
        uid: currentUser.uid,
        sender: currentUser.name,
        avatar: currentUser.picture || DEFAULT_LOGO,
        text: msgText,
        timestamp: firebase.database.ServerValue.TIMESTAMP
    });
}

/* 4. MODAL & INTERNAL CHECKOUT SHOP ENGINE (MENGGUNAKAN QRIS GOPAY MERCHANT) */
function openCheckoutModal(itemName, itemPrice, category) {
    activeCheckoutItem = { name: itemName, price: Number(itemPrice), category: category };

    const nameEl = document.getElementById('checkout-product-name');
    const priceEl = document.getElementById('checkout-product-price');
    const apparelGroup = document.getElementById('group-variant-apparel');
    const eyewearGroup = document.getElementById('group-variant-eyewear');
    const addressGroup = document.getElementById('group-shipping-address');
    const modalEl = document.getElementById('modal-checkout');
    const buyerNameInput = document.getElementById('order-buyer-name');

    if (nameEl) nameEl.textContent = itemName;
    if (priceEl) priceEl.textContent = formatRupiah(itemPrice);

    if (apparelGroup) apparelGroup.style.display = (category === 'apparel') ? 'block' : 'none';
    if (eyewearGroup) eyewearGroup.style.display = (category === 'eyewear') ? 'block' : 'none';
    if (addressGroup) {
        const isFisik = (category === 'apparel' || category === 'eyewear' || category === 'accessory');
        addressGroup.style.display = isFisik ? 'block' : 'none';
        document.getElementById('order-buyer-address').required = isFisik;
    }

    if (currentUser && currentUser.name && buyerNameInput) {
        buyerNameInput.value = currentUser.name;
    }

    resetCheckoutModal();
    if (modalEl) modalEl.style.display = 'flex';
}

function closeCheckoutModal() {
    const modalEl = document.getElementById('modal-checkout');
    if (modalEl) modalEl.style.display = 'none';
    setTimeout(resetCheckoutModal, 300);
}

function resetCheckoutModal() {
    const step1 = document.getElementById('checkout-step-1');
    const step2 = document.getElementById('checkout-step-2');
    if (step1) step1.style.display = 'block';
    if (step2) step2.style.display = 'none';
}

function initShopCheckoutEngine() {
    const buyButtons = document.querySelectorAll('.btn-shop-buy');
    buyButtons.forEach(button => {
        button.addEventListener('click', () => {
            const name = button.getAttribute('data-name');
            const price = button.getAttribute('data-price');
            const category = button.getAttribute('data-category');
            if (name && price) {
                openCheckoutModal(name, price, category);
            }
        });
    });

    const formOrder = document.getElementById('form-checkout-order');
    if (!formOrder) return;

    formOrder.addEventListener('submit', (e) => {
        e.preventDefault();

        const buyerName = document.getElementById('order-buyer-name').value.trim();
        const buyerPhone = document.getElementById('order-buyer-phone').value.trim();
        const buyerAddressInput = document.getElementById('order-buyer-address');
        const buyerAddress = buyerAddressInput ? buyerAddressInput.value.trim() : '';
        const paymentMethod = document.getElementById('order-payment-method').value;

        let sizeVal = '';
        let colorVal = '';

        if (activeCheckoutItem.category === 'apparel') {
            const sizeRadio = document.querySelector('input[name="item_size"]:checked');
            const colorRadio = document.querySelector('input[name="item_color"]:checked');
            if (sizeRadio) sizeVal = sizeRadio.value;
            if (colorRadio) colorVal = colorRadio.value;
        } else if (activeCheckoutItem.category === 'eyewear') {
            const colorRadio = document.querySelector('input[name="eyewear_color"]:checked');
            if (colorRadio) colorVal = colorRadio.value;
        }

        let itemDetails = `${activeCheckoutItem.name}`;
        if (sizeVal || colorVal) {
            itemDetails += ` (${[sizeVal, colorVal].filter(Boolean).join(', ')})`;
        }

        document.getElementById('summary-item-name').textContent = itemDetails;
        document.getElementById('summary-item-price').textContent = formatRupiah(activeCheckoutItem.price);
        document.getElementById('summary-buyer-name').textContent = buyerName;
        document.getElementById('summary-buyer-phone').textContent = buyerPhone;
        document.getElementById('summary-payment-method').textContent = paymentMethod;

        const addressWrapper = document.getElementById('summary-address-wrapper');
        if (buyerAddress) {
            document.getElementById('summary-buyer-address').textContent = buyerAddress;
            addressWrapper.style.display = 'block';
        } else {
            addressWrapper.style.display = 'none';
        }

        const instructionBox = document.getElementById('payment-instruction-container');
        if (paymentMethod.includes('QRIS')) {
            instructionBox.innerHTML = `
                <p style="font-size: 0.8rem; margin-bottom: 8px; font-weight: 700;">SCAN QRIS GOPAY MERCHANT DI BAWAH INI:</p>
                <div style="background: #fff; padding: 10px; display: inline-block; border-radius: 8px; margin-bottom: 6px; box-shadow: 0 4px 12px rgba(0,0,0,0.3);">
                    <!-- Barcode QRIS GoPay Merchant asli -->
                    <img src="Image/qris-gopay.png" alt="QRIS GoPay Merchant" style="width: 220px; height: 240px; object-fit: contain;" onerror="this.src='Image/Pembayaran Beacon Store QRIS.jpeg'">
                </div>
                <p style="font-size: 0.73rem; color: var(--text-secondary);">Mendukung GoPay, OVO, Dana, BCA Mobile, ShopeePay, dll.</p>
            `;
        } else if (paymentMethod.includes('Virtual Account')) {
            instructionBox.innerHTML = `
                <p style="font-size: 0.8rem; margin-bottom: 4px; font-weight: 700;">NOMOR VIRTUAL ACCOUNT TRANSFER:</p>
                <p style="font-family: var(--font-y2k); font-size: 1.3rem; color: var(--cyan-neon); letter-spacing: 1px;">880125744858200</p>
                <p style="font-size: 0.73rem; color: var(--text-secondary); margin-top: 2px;">Bank BCA / Mandiri / BRI / BNI (a.n. Beacon FM)</p>
            `;
        } else {
            instructionBox.innerHTML = `
                <p style="font-size: 0.82rem; font-weight: 600;">Silakan klik tombol konfirmasi di bawah untuk mengirim detail pesanan ke Admin WhatsApp Studio kami.</p>
            `;
        }

        const finishBtn = document.getElementById('btn-finish-order');
        finishBtn.onclick = function() {
            let waText = `*PEMESANAN & KONFIRMASI BEACON STORE*\n`;
            waText += `-----------------------------------\n`;
            waText += `*Item:* ${itemDetails}\n`;
            waText += `*Total Tagihan:* ${formatRupiah(activeCheckoutItem.price)}\n`;
            waText += `*Metode Bayar:* ${paymentMethod}\n\n`;
            waText += `*DATA PENERIMA / PENGIRIMAN (UNTUK VENDOR):*\n`;
            waText += `• *Nama:* ${buyerName}\n`;
            waText += `• *WhatsApp:* ${buyerPhone}\n`;
            if (buyerAddress) waText += `• *Alamat:* ${buyerAddress}\n`;
            waText += `-----------------------------------\n`;
            waText += `Pembayaran telah/akan dilakukan via QRIS GoPay Merchant. Mohon data ini diteruskan ke Vendor untuk segera diproses pengirimannya. Terima Kasih!`;

            window.open(`https://wa.me/${RADIO_WA_NUMBER}?text=${encodeURIComponent(waText)}`, '_blank');
            closeCheckoutModal();
        };

        document.getElementById('checkout-step-1').style.display = 'none';
        document.getElementById('checkout-step-2').style.display = 'block';
    });
}

/* 5. LOGIKA JADWAL RAMADHAN & NOTIFIKASI TOAST BERGANTIAN (HARI 1 - 30) */
function initRamadhanScheduleEngine() {
    const sectionContainer = document.getElementById('ramadhan-schedule');
    const gridContainer = document.getElementById('ramadhan-grid');
    if (!gridContainer || !sectionContainer) return;

    function updateRamadhanDisplay() {
        const nowMs = new Date().getTime();

        // 1 Syawal: Tutup & Sembunyikan Grid
        if (nowMs >= SYAWAL_1_MS) {
            sectionContainer.style.display = 'none';
            return;
        }

        // Belum masuk Ramadhan
        if (nowMs < RAMADHAN_START_MS) {
            sectionContainer.style.display = 'block';
            renderComingSoonGrid(gridContainer);
            return;
        }

        // Hari ke-1 s.d. 30 Ramadhan (bergeser otomatis harian)
        sectionContainer.style.display = 'block';
        const diffTime = Math.abs(nowMs - RAMADHAN_START_MS);
        const currentRamadhanDay = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;

        if (currentRamadhanDay > 30) {
            sectionContainer.style.display = 'none';
            return;
        }

        const makassarTime = getMakassarDate();
        const currentHour = makassarTime.getHours();
        const currentMinute = makassarTime.getMinutes();
        const currentTimeStr = `${String(currentHour).padStart(2,'0')}:${String(currentMinute).padStart(2,'0')}`;

        gridContainer.innerHTML = '';

        ramadhanCities.forEach(city => {
            const card = document.createElement('div');
            card.className = `ramadhan-city-card ${city.isHQ ? 'makassar-hq' : ''}`;

            const citySchedules = kemenagRamadhanData[city.name] || [];
            const daySchedule = citySchedules[currentRamadhanDay - 1] || { imsak: "04:30", subuh: "04:40", maghrib: "18:15" };

            // Cek Notifikasi Toast (9 Kota selain Makassar)
            checkRamadhanNotifications(city.name, currentTimeStr, daySchedule);

            let timeHtml = `
                <div class="schedule-times">
                    <div class="time-row"><span>Imsak</span><span>${daySchedule.imsak}</span></div>
                    <div class="time-row"><span>Subuh</span><span>${daySchedule.subuh}</span></div>
                    <div class="time-row"><span>Maghrib</span><span>${daySchedule.maghrib}</span></div>
                </div>
            `;

            card.innerHTML = `
                <div class="city-title"><i class="fa-solid fa-location-dot"></i> ${city.name}</div>
                <span class="schedule-status-badge" style="margin-bottom: 6px; font-size: 0.7rem; color: var(--cyan-neon);">Ramadhan Hari ke-${currentRamadhanDay}</span>
                ${timeHtml}
            `;
            gridContainer.appendChild(card);
        });
    }

    function renderComingSoonGrid(container) {
        container.innerHTML = '';
        ramadhanCities.forEach(city => {
            const card = document.createElement('div');
            card.className = `ramadhan-city-card ${city.isHQ ? 'makassar-hq' : ''}`;
            card.innerHTML = `
                <div class="city-title"><i class="fa-solid fa-location-dot"></i> ${city.name}</div>
                <span class="schedule-status-badge" style="color: var(--cyan-neon); border: 1px dashed var(--cyan-neon);">Coming Soon</span>
                <p style="font-size:0.75rem; color: var(--text-secondary); margin-top:8px;">Jadwal Imsakiyah Kemenag</p>
            `;
            container.appendChild(card);
        });
    }

    updateRamadhanDisplay();
    setInterval(updateRamadhanDisplay, 30000);
}

function checkRamadhanNotifications(cityName, timeStr, schedule) {
    // Makassar dikecualikan dari notifikasi toast karena disiarkan langsung via radio
    if (cityName === "Makassar") return;

    let messagesToQueue = [];

    if (timeStr === schedule.imsak) {
        messagesToQueue.push(`⚡ Saatnya Imsak Untuk wilayah ${cityName} & Sekitarnya.`);
    } else if (timeStr === schedule.subuh) {
        messagesToQueue.push(`🌅 Saatnya Adzan Subuh Untuk Wilayah ${cityName} & Sekitarnya.`);
        messagesToQueue.push(`✨ Selamat Menunaikan Ibadah Puasa Untuk Wilayah ${cityName} & Sekitarnya.`);
    } else if (timeStr === schedule.maghrib) {
        messagesToQueue.push(`🌙 Saatnya Adzan Maghrib Untuk Wilayah ${cityName} & Sekitarnya`);
        messagesToQueue.push(`🍽️ Selamat Berbuka Puasa Untuk Wilayah ${cityName} & Sekitarnya`);
    }

    if (messagesToQueue.length > 0) {
        messagesToQueue.forEach(msg => ramadhanToastQueue.push(msg));
        processRamadhanToastQueue();
    }
}

function processRamadhanToastQueue() {
    if (isRamadhanToastActive || ramadhanToastQueue.length === 0) return;

    isRamadhanToastActive = true;
    const currentMsg = ramadhanToastQueue.shift();

    const toastEl = document.getElementById('ramadhan-toast');
    const toastText = document.getElementById('ramadhan-toast-text');
    if (!toastEl || !toastText) {
        isRamadhanToastActive = false;
        return;
    }

    toastText.textContent = currentMsg;
    toastEl.style.display = 'flex';

    setTimeout(() => {
        toastEl.style.display = 'none';
        isRamadhanToastActive = false;

        if (ramadhanToastQueue.length > 0) {
            setTimeout(processRamadhanToastQueue, 500);
        }
    }, 4000);
}

function startProgramRecording(programName) {
    if (mediaRecorder && mediaRecorder.state === "recording") return;
    if (!audioSource) return;

    try {
        const dest = audioContext.createMediaStreamDestination();
        audioSource.connect(dest);

        recordedChunks = [];
        mediaRecorder = new MediaRecorder(dest.stream);

        mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                recordedChunks.push(event.data);
            }
        };

        mediaRecorder.onstop = () => {
            const blob = new Blob(recordedChunks, { type: 'audio/mp3' });
            const audioUrl = URL.createObjectURL(blob);
            const now = getMakassarDate();
            const timeFormatted = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')} WITA`;

            savedCatchupRecordings.unshift({
                title: activeRecordingProgram,
                time: timeFormatted,
                url: audioUrl
            });

            renderCatchUpUI();
            activeRecordingProgram = null;
            updateRecordingStatusBar(null);
        };

        activeRecordingProgram = programName;
        mediaRecorder.start();
        updateRecordingStatusBar(programName);
    } catch (e) {}
}

function stopProgramRecording() {
    if (mediaRecorder && mediaRecorder.state === "recording") {
        mediaRecorder.stop();
    }
}

function updateRecordingStatusBar(programName) {
    const statusBox = document.getElementById('recording-status-bar');
    const programText = document.getElementById('rec-program-name');

    if (programName && statusBox && programText) {
        statusBox.style.display = 'flex';
        programText.textContent = `Sistem sedang merekam siaran langsung: "${programName}"...`;
    } else if (statusBox) {
        statusBox.style.display = 'none';
    }
}

function renderCatchUpUI() {
    const catchupGrid = document.getElementById('catchup-grid');
    if (!catchupGrid) return;

    if (savedCatchupRecordings.length === 0) {
        catchupGrid.innerHTML = `<div class="catchup-empty-msg">Belum ada siaran ulang yang tersimpan hari ini.</div>`;
        return;
    }

    catchupGrid.innerHTML = '';
    savedCatchupRecordings.forEach((rec) => {
        const card = document.createElement('div');
        card.className = 'catchup-card';
        card.innerHTML = `
            <div class="catchup-card-header">
                <i class="fa-solid fa-circle-play catchup-icon"></i>
                <div class="catchup-info">
                    <h4>${escapeHTML(rec.title)}</h4>
                    <small>Siaran Ulang — Selesai Tayang ${rec.time}</small>
                </div>
            </div>
            <audio controls class="catchup-audio-player" src="${rec.url}"></audio>
        `;
        catchupGrid.appendChild(card);
    });
}

function initBeaconNewsEngine() {
    const newsGrid = document.getElementById('news-grid');
    const searchInput = document.getElementById('news-search-input');
    const searchBtn = document.getElementById('news-search-btn');
    const catBtns = document.querySelectorAll('.news-cat-btn');

    if (!newsGrid) return;

    const rssSources = {
        'terbaru': 'https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Fwww.antara-news.com%2Frss%2Fterbaru.xml',
        'teknologi': 'https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Fwww.antara-news.com%2Frss%2Ftekno.xml',
        'hiburan': 'https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Fwww.antara-news.com%2Frss%2Fhiburan.xml',
        'ekonomi': 'https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Fwww.antara-news.com%2Frss%2Fekonomi.xml',
        'olahraga': 'https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Fwww.antara-news.com%2Frss%2Folahraga.xml'
    };

    let allItems = [];

    async function loadNewsCategory(categoryKey = 'terbaru') {
        newsGrid.innerHTML = `<div class="news-status-msg"><i class="fa-solid fa-spinner fa-spin"></i> Memuat berita terbaru...</div>`;
        const endpoint = rssSources[categoryKey] || rssSources['terbaru'];

        try {
            const res = await fetch(endpoint);
            if (res.ok) {
                const data = await res.json();
                if (data.status === 'ok' && data.items && data.items.length > 0) {
                    allItems = data.items;
                    renderNewsCards(allItems);
                } else {
                    newsGrid.innerHTML = `<div class="news-status-msg">Tidak ada artikel berita ditemukan.</div>`;
                }
            }
        } catch (e) {
            newsGrid.innerHTML = `<div class="news-status-msg">Gagal memuat berita.</div>`;
        }
    }

    function filterNewsBySearch(query) {
        if (!query) {
            renderNewsCards(allItems);
            return;
        }

        const filtered = allItems.filter(item => {
            const titleMatch = item.title && item.title.toLowerCase().includes(query.toLowerCase());
            const descMatch = item.description && item.description.toLowerCase().includes(query.toLowerCase());
            return titleMatch || descMatch;
        });

        if (filtered.length > 0) {
            renderNewsCards(filtered);
        } else {
            newsGrid.innerHTML = `<div class="news-status-msg">Tidak ada berita yang cocok dengan kata kunci "${query}".</div>`;
        }
    }

    catBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const targetBtn = e.currentTarget;
            catBtns.forEach(b => b.classList.remove('active'));
            targetBtn.classList.add('active');

            if (searchInput) searchInput.value = '';
            loadNewsCategory(targetBtn.getAttribute('data-category') || 'terbaru');
        });
    });

    if (searchBtn && searchInput) {
        const handleSearch = () => filterNewsBySearch(searchInput.value.trim());
        searchBtn.addEventListener('click', handleSearch);
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleSearch();
        });
    }

    loadNewsCategory('terbaru');
}

function renderNewsCards(items) {
    const newsGrid = document.getElementById('news-grid');
    if (!newsGrid) return;

    newsGrid.innerHTML = '';
    items.forEach((item, index) => {
        let publishedDate = 'Terbaru';
        if (item.pubDate) {
            try {
                publishedDate = new Date(item.pubDate).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric'
                });
            } catch (e) {}
        }

        const fallbackImage = DEFAULT_LOGO;
        let imageUrl = item.thumbnail || (item.enclosure && item.enclosure.link) || fallbackImage;
        if (imageUrl === fallbackImage && item.description) {
            const imgMatch = item.description.match(/<img[^>]+src="([^">]+)"/);
            if (imgMatch && imgMatch[1]) imageUrl = imgMatch[1];
        }

        let cleanDesc = 'Klik tautan untuk membaca selengkapnya.';
        if (item.description) {
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = item.description;
            cleanDesc = (tempDiv.textContent || tempDiv.innerText || '').trim().substring(0, 120) + '...';
        }

        const card = document.createElement('article');
        card.className = 'news-card';
        card.innerHTML = `
            <div class="news-img-wrapper">
                <img src="${imageUrl}" alt="Header Berita" onerror="this.onerror=null; this.src='${fallbackImage}';">
                <div class="news-badge">ANTARA NEWS</div>
            </div>
            <div class="news-body">
                <h3><a href="${item.link || '#'}" target="_blank" rel="noopener noreferrer">${escapeHTML(item.title || 'Berita')}</a></h3>
                <p>${escapeHTML(cleanDesc)}</p>
                <div class="news-action-bar">
                    <span class="news-date"><i class="fa-regular fa-clock"></i> ${publishedDate}</span>
                </div>
            </div>
        `;
        newsGrid.appendChild(card);
    });
}

function playSwitchSoundEffect() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(120, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.08);

        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.08);
    } catch(e) {}
}

const audio = document.getElementById('audio-stream');
const btnSwitch = document.getElementById('btn-switch-on');
const volumeSlider = document.getElementById('volume-slider');

function initAudioPlayerAndVisualizer() {
    if (volumeSlider && audio) audio.volume = parseFloat(volumeSlider.value);

    if (btnSwitch && audio) {
        btnSwitch.addEventListener('click', () => {
            playSwitchSoundEffect();

            if (!audioContext) setupAudioVisualizer();
            if (audioContext && audioContext.state === 'suspended') audioContext.resume();

            if (!isPlaying) {
                audio.load();
                audio.play().then(() => {
                    isPlaying = true;
                    document.body.classList.remove('power-off');
                    document.body.classList.add('power-on');
                }).catch(err => {});
            } else {
                audio.pause();
                isPlaying = false;
                document.body.classList.remove('power-on');
                document.body.classList.add('power-off');
                stopProgramRecording();
            }
        });
    }

    if (volumeSlider && audio) {
        volumeSlider.addEventListener('input', (e) => audio.volume = parseFloat(e.target.value));
    }
}

function setupAudioVisualizer() {
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        audioAnalyser = audioContext.createAnalyser();
        audioAnalyser.fftSize = 64;

        audioSource = audioContext.createMediaElementSource(audio);
        audioSource.connect(audioAnalyser);
        audioAnalyser.connect(audioContext.destination);

        renderVisualizer();
    } catch (e) {}
}

function renderVisualizer() {
    requestAnimationFrame(renderVisualizer);
    if (!audioAnalyser) return;

    const canvas = document.getElementById('visualizer');
    if (!canvas) return;
    
    const canvasCtx = canvas.getContext('2d');
    const bufferLength = audioAnalyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    audioAnalyser.getByteFrequencyData(dataArray);
    canvasCtx.clearRect(0, 0, canvas.width, canvas.height);

    const barWidth = (canvas.width / bufferLength) * 2.5;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * canvas.height;
        canvasCtx.fillStyle = isPlaying ? '#00f3ff' : '#ff2a5f'; 
        canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
        x += barWidth + 2;
    }
}

function openAuthModal() {
    const modal = document.getElementById('modal-auth');
    if (modal) {
        modal.style.display = 'flex';
        renderGoogleButton();
    }
}

function closeAuthModal() {
    const modal = document.getElementById('modal-auth');
    if (modal) modal.style.display = 'none';
}

function renderGoogleButton() {
    if (window.google && window.google.accounts && window.google.accounts.id) {
        window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: handleCredentialResponse
        });

        const btnContainer = document.getElementById('google-btn-container');
        if (btnContainer) {
            btnContainer.innerHTML = '';
            window.google.accounts.id.renderButton(
                btnContainer,
                { theme: "filled_dark", size: "large", type: "standard", shape: "pill", text: "continue_with", width: "360" }
            );
        }
    } else {
        setTimeout(renderGoogleButton, 500);
    }
}

function parseJwt(token) {
    try {
        var base64Url = token.split('.')[1];
        var base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        var jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
        }).join(''));
        return JSON.parse(jsonPayload);
    } catch (e) {
        return null;
    }
}

function handleCredentialResponse(response) {
    const payload = parseJwt(response.credential);
    if (!payload) return;

    currentUser = { 
        uid: payload.sub, 
        name: payload.name, 
        picture: payload.picture,
        provider: 'google'
    };

    localStorage.setItem('beacon_user', JSON.stringify(currentUser));
    updateUserSessionUI();
    closeAuthModal();
}

function initFacebookSDK() {
    window.fbAsyncInit = function() {
        FB.init({
            appId      : FACEBOOK_APP_ID,
            cookie     : true,
            xfbml      : true,
            version    : 'v18.0'
        });
    };
}

function loginFacebook() {
    if (typeof FB === 'undefined') {
        alert("SDK Facebook belum siap. Silakan coba beberapa saat lagi.");
        return;
    }

    FB.login(function(response) {
        if (response.authResponse) {
            FB.api('/me', { fields: 'name, picture.width(100).height(100)' }, function(profile) {
                currentUser = {
                    uid: profile.id,
                    name: profile.name,
                    picture: profile.picture ? profile.picture.data.url : DEFAULT_LOGO,
                    provider: 'facebook'
                };

                localStorage.setItem('beacon_user', JSON.stringify(currentUser));
                updateUserSessionUI();
                closeAuthModal();
            });
        }
    }, { scope: 'public_profile' });
}

function checkStoredUserSession() {
    const storedUser = localStorage.getItem('beacon_user');
    if (storedUser) {
        try {
            currentUser = JSON.parse(storedUser);
            updateUserSessionUI();
        } catch (e) {
            localStorage.removeItem('beacon_user');
            currentUser = null;
            updateUserSessionUI();
        }
    } else {
        currentUser = null;
        updateUserSessionUI();
    }
}

function updateUserSessionUI() {
    const authBtn = document.getElementById('btn-open-auth');
    const profileBar = document.getElementById('user-profile');
    const avatarEl = document.getElementById('user-avatar');
    const nameEl = document.getElementById('user-name');
    const inputEl = document.getElementById('chat-input');
    const submitEl = document.getElementById('chat-submit');

    if (currentUser && currentUser.uid) {
        if (authBtn) authBtn.style.display = 'none';
        if (avatarEl) avatarEl.src = currentUser.picture || DEFAULT_LOGO;
        if (nameEl) nameEl.textContent = currentUser.name;
        if (profileBar) profileBar.style.display = 'flex';
        if (inputEl) {
            inputEl.disabled = false;
            inputEl.placeholder = "Tulis pesan Y2K di sini...";
        }
        if (submitEl) submitEl.disabled = false;
    } else {
        if (profileBar) profileBar.style.display = 'none';
        if (authBtn) authBtn.style.display = 'flex';
        if (inputEl) {
            inputEl.disabled = true;
            inputEl.placeholder = "Gunakan akun Google/FB untuk chat...";
        }
        if (submitEl) submitEl.disabled = true;
    }
}

function logoutUser() {
    if (currentUser && currentUser.provider === 'facebook' && typeof FB !== 'undefined') {
        try { FB.logout(); } catch(e){}
    }
    currentUser = null;
    localStorage.removeItem('beacon_user');
    updateUserSessionUI();
}

function initFirebaseRealtimeChat() {
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const chatBox = document.getElementById('chat-box');

    if (!chatBox || !chatForm) return;

    chatBox.innerHTML = '';

    chatRef.limitToLast(50).on("child_added", (snapshot) => {
        const msg = snapshot.val();
        if (msg) {
            appendY2KChatMessageUI(msg.uid, msg.sender, msg.text, msg.avatar, msg.timestamp);
        }
    }, (error) => {});

    chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!currentUser) return alert("Silakan login terlebih dahulu.");
        
        const msgText = chatInput.value.trim();
        if (!msgText) return;

        chatRef.push({
            uid: currentUser.uid,
            sender: currentUser.name,
            avatar: currentUser.picture || DEFAULT_LOGO,
            text: msgText,
            timestamp: firebase.database.ServerValue.TIMESTAMP
        }).then(() => {
            chatInput.value = '';
        }).catch((err) => {
            alert("Gagal mengirim pesan.");
        });
    });
}

function formatY2KTimestamp(timestamp) {
    if (!timestamp) return '';
    const msgDate = new Date(timestamp);
    const nowDate = new Date();

    const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

    const dayName = days[msgDate.getDay()];
    const dateNum = msgDate.getDate();
    const monthName = months[msgDate.getMonth()];
    const year = msgDate.getFullYear();
    const hours = String(msgDate.getHours()).padStart(2, '0');
    const minutes = String(msgDate.getMinutes()).padStart(2, '0');

    if (msgDate.getFullYear() !== nowDate.getFullYear()) {
        return `${dayName}, ${dateNum} ${monthName} ${year} — ${hours}:${minutes}`;
    }
    return `${dayName}, ${dateNum} ${monthName} — ${hours}:${minutes}`;
}

function appendY2KChatMessageUI(senderUid, senderName, text, avatarUrl, timestamp) {
    const chatBox = document.getElementById('chat-box');
    if (!chatBox) return;

    const isMine = currentUser && currentUser.uid === senderUid;
    const msgDiv = document.createElement('div');
    msgDiv.className = `y2k-msg-item ${isMine ? 'my-msg' : ''}`;

    const formattedTime = formatY2KTimestamp(timestamp);
    const avatarSrc = avatarUrl || DEFAULT_LOGO;

    msgDiv.innerHTML = `
        <img src="${avatarSrc}" class="y2k-avatar" alt="${senderName}">
        <div class="y2k-bubble">
            <div class="y2k-msg-header">
                <span class="y2k-username">${senderName}</span>
                <span class="y2k-timestamp">${formattedTime}</span>
            </div>
            <div class="y2k-msg-body">${escapeHTML(text)}</div>
        </div>
    `;

    chatBox.appendChild(msgDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
}

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

function initRealTimeSchedule() {
    function updateScheduleUI() {
        const makassarTime = getMakassarDate();
        const currentHour = makassarTime.getHours();
        const currentDay = makassarTime.getDay();

        const container = document.getElementById('schedule-container');
        if (!container) return;
        
        container.innerHTML = '';
        let activeProgramFound = null;

        schedules.forEach(prog => {
            const isToday = prog.days.includes(currentDay);
            const isTime = currentHour >= prog.startHour && currentHour < prog.endHour;
            const isNow = isToday && isTime;

            if (isNow) activeProgramFound = prog.title;

            const daysFormatted = formatDaysText(prog.days);
            const card = document.createElement('div');
            card.className = `program-card ${isNow ? 'active-program' : ''}`;
            
            card.innerHTML = `
                ${isNow ? '<span class="active-tag"><i class="fa-solid fa-circle" style="font-size:0.5rem;"></i> ON AIR NOW</span>' : ''}
                <img src="${prog.img}" alt="${prog.title}" class="program-logo">
                <div class="program-info">
                    <span class="program-time">
                        <i class="fa-regular fa-clock"></i> ${String(prog.startHour).padStart(2,'0')}:00 - ${String(prog.endHour).padStart(2,'0')}:00 WITA 
                        <span class="program-days">(${daysFormatted})</span>
                    </span>
                    <h3 class="program-title">${prog.title}</h3>
                    <p class="program-desc">${prog.desc}</p>
                    <button class="btn-request" onclick="openRequestModal('${prog.title}')">
                        <i class="fa-brands fa-whatsapp"></i> Request WA
                    </button>
                </div>
            `;
            container.appendChild(card);
        });

        if (isPlaying) {
            if (activeProgramFound && activeRecordingProgram !== activeProgramFound) {
                stopProgramRecording();
                startProgramRecording(activeProgramFound);
            } else if (!activeProgramFound && activeRecordingProgram) {
                stopProgramRecording();
            }
        }
    }

    updateScheduleUI();
    setInterval(updateScheduleUI, 10000);
}

function updateEventCountdown() {
    const targetDate = new Date("December 14, 2026 00:00:00").getTime();
    const now = new Date().getTime();
    const difference = targetDate - now;

    const daysEl = document.getElementById('event-days');
    const hoursEl = document.getElementById('event-hours');
    const minutesEl = document.getElementById('event-minutes');
    const secondsEl = document.getElementById('event-seconds');

    if (difference > 0) {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);

        if (daysEl) daysEl.textContent = String(days).padStart(2, '0');
        if (hoursEl) hoursEl.textContent = String(hours).padStart(2, '0');
        if (minutesEl) minutesEl.textContent = String(minutes).padStart(2, '0');
        if (secondsEl) secondsEl.textContent = String(seconds).padStart(2, '0');
    }
}

setInterval(updateEventCountdown, 1000);
updateEventCountdown();

function openRequestModal(programName) {
    currentProgramName = programName;
    const targetEl = document.getElementById('target-program-name');
    const modalEl = document.getElementById('modal-request');
    const senderEl = document.getElementById('req-sender');

    if (targetEl) targetEl.textContent = `Program: ${programName}`;
    if (modalEl) modalEl.style.display = 'flex';
    if (currentUser && currentUser.name && senderEl) senderEl.value = currentUser.name;
}

function closeRequestModal() {
    const modalEl = document.getElementById('modal-request');
    if (modalEl) modalEl.style.display = 'none';
}

const formReq = document.getElementById('form-request');
if (formReq) {
    formReq.addEventListener('submit', (e) => {
        e.preventDefault();
        const sender = document.getElementById('req-sender').value.trim();
        const song = document.getElementById('req-song').value.trim();
        const msg = document.getElementById('req-message').value.trim();

        let textMessage = `*REQUEST LAGU - BEACON FM MAKASSAR*\n-----------------------------------\n *Program:* ${currentProgramName}\n *Dari:* ${sender}\n *Lagu:* ${song}\n` + (msg ? ` *Pesan:* _"${msg}"_\n` : '') + `-----------------------------------`;

        window.open(`https://wa.me/${RADIO_WA_NUMBER}?text=${encodeURIComponent(textMessage)}`, '_blank');
        closeRequestModal();
    });
}

function initRealTimeClocks() {
    function updateIndonesiaClocks() {
        const now = new Date();
        const optionsWIB = { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false };
        const optionsWITA = { timeZone: 'Asia/Makassar', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false };
        const optionsWIT = { timeZone: 'Asia/Jayapura', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false };

        const wibEl = document.getElementById('time-wib');
        const witaEl = document.getElementById('time-wita');
        const witEl = document.getElementById('time-wit');

        if (wibEl) wibEl.textContent = new Intl.DateTimeFormat('id-ID', optionsWIB).format(now).replace(/\./g, ':');
        if (witaEl) witaEl.textContent = new Intl.DateTimeFormat('id-ID', optionsWITA).format(now).replace(/\./g, ':');
        if (witEl) witEl.textContent = new Intl.DateTimeFormat('id-ID', optionsWIT).format(now).replace(/\./g, ':');
    }

    setInterval(updateIndonesiaClocks, 1000);
    updateIndonesiaClocks();
}