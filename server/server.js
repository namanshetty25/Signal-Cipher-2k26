import 'dotenv/config';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { createApi } from './api.js';

const app = createApi();
const dist = fileURLToPath(new URL('../dist/', import.meta.url));

app.get('/login', (req, res) => res.sendFile('login.html', { root: dist }));
app.get('/leaderboard', (req, res) => res.sendFile('leaderboard.html', { root: dist }));
app.get('/admin', (req, res) => res.sendFile('admin.html', { root: dist }));
app.get(/^\/challenges\/[1-6]\/?$/, (req, res) => res.sendFile('challenge.html', { root: dist }));
app.use(express.static(dist));
app.listen(process.env.PORT || 5000, () => console.log('Signal Cipher is ready.'));
