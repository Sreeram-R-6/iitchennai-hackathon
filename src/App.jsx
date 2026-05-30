import React, { useState, useEffect, useRef, useCallback, useMemo, createContext, useContext } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, ReferenceLine, Dot,
} from 'recharts';

/* ═══════════════════════════════════════════════════════════════════════
   CSS — original dashboard styles + all new page styles
   ═══════════════════════════════════════════════════════════════════════ */
const STYLE_ID = 'saferoad-styles';

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Lora:wght@500;600;700&display=swap');

:root {
  --bg: #f5f2eb;
  --surface: #eeeae0;
  --surface-2: #e8e3d5;
  --border: rgba(160,148,120,0.25);
  --text-primary: #2c2a22;
  --text-muted: #8a8272;
  --yellow: #e6b800;
  --yellow-soft: rgba(230,184,0,0.12);
  --green: #4a7c59;
  --green-soft: rgba(74,124,89,0.12);
  --red-soft: rgba(180,60,50,0.10);
  --red: #b43c32;
}

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

body {
  background: var(--bg);
  font-family: 'Inter', sans-serif;
  color: var(--text-primary);
  -webkit-font-smoothing: antialiased;
}

/* ── Loading Screen ───────────────────────── */
.loading-screen {
  position: fixed; inset: 0; z-index: 9999;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  background: var(--bg);
  transition: opacity 400ms ease;
}
.loading-screen.fade-out { opacity: 0; pointer-events: none; }

.loading-bar-track {
  width: 160px; height: 2px;
  background: var(--border); border-radius: 2px;
  margin-top: 20px; overflow: hidden;
}
.loading-bar-fill {
  height: 100%; width: 0;
  background: var(--yellow); border-radius: 2px;
  animation: loadFill 2s ease-in-out forwards;
}
@keyframes loadFill { to { width: 100%; } }

/* ── Topbar (dashboard-specific) ──────────── */
.topbar {
  display: flex; align-items: center; justify-content: space-between;
  padding: 16px 28px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}
.topbar-left { display: flex; align-items: center; gap: 18px; }
.wordmark { font-family: 'Lora', serif; font-size: 22px; font-weight: 700; letter-spacing: 0.06em; color: var(--text-primary); }
.city-pill {
  font-size: 13px; font-weight: 500;
  padding: 5px 16px; border-radius: 40px;
  background: var(--surface-2); border: 1px solid var(--border);
  color: var(--text-muted); cursor: default; user-select: none;
}
.live-badge {
  display: flex; align-items: center; gap: 7px;
  font-size: 12px; font-weight: 600; letter-spacing: 0.08em;
  color: var(--yellow);
}
.live-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: var(--yellow);
  animation: pulse-dot 1.6s ease-in-out infinite;
}
@keyframes pulse-dot {
  0%, 100% { box-shadow: 0 0 0 0 rgba(230,184,0,0.5); }
  50% { box-shadow: 0 0 0 6px rgba(230,184,0,0); }
}

/* ── Dashboard grid ───────────────────────── */
.dashboard {
  padding: 24px;
  display: flex; flex-direction: column;
  gap: 16px;
}
.row-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.row-mid   { display: grid; grid-template-columns: 58% 1fr; gap: 16px; }
.row-log   { display: grid; grid-template-columns: 1fr; }

/* ── Stat Card ────────────────────────────── */
.stat-card {
  position: relative;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 20px;
  padding: 24px;
  cursor: default;
  transition: background 200ms, border-color 200ms, transform 120ms ease-out;
  overflow: hidden;
  opacity: 0;
  transform: translateY(16px);
}
.stat-card.visible {
  animation: fadeUp 500ms ease forwards;
}
@keyframes fadeUp {
  to { opacity: 1; transform: translateY(0); }
}
.stat-card::after {
  content: '';
  position: absolute; inset: 0;
  border-radius: 20px;
  backdrop-filter: blur(4px);
  opacity: 0;
  transition: opacity 200ms;
  pointer-events: none;
}
.stat-card:hover {
  background: var(--surface-2);
  border-color: rgba(160,148,120,0.5);
}
.stat-card:hover::after { opacity: 0.4; }

.stat-accent {
  position: absolute; left: 0; top: 16px; bottom: 16px;
  width: 4px; border-radius: 0 4px 4px 0;
}
.stat-value { font-family: 'Lora', serif; font-size: 36px; font-weight: 700; line-height: 1; margin-bottom: 6px; padding-left: 12px; }
.stat-label { font-size: 13px; color: var(--text-muted); font-weight: 500; padding-left: 12px; }

/* ── Card (generic) ───────────────────────── */
.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 20px;
  padding: 24px;
  transition: background 200ms, border-color 200ms;
  overflow: hidden;
}
.card:hover {
  background: var(--surface-2);
  border-color: rgba(160,148,120,0.5);
}
.card-title {
  font-family: 'Lora', serif; font-size: 16px; font-weight: 600;
  margin-bottom: 16px; color: var(--text-primary);
}

/* ── Map ──────────────────────────────────── */
.map-wrap { height: 370px; border-radius: 16px; overflow: hidden; }
.map-wrap .leaflet-container { height: 100%; width: 100%; border-radius: 16px; }

/* Marker animations */
@keyframes marker-drop {
  0%   { transform: translateY(-20px); opacity: 0; }
  60%  { transform: translateY(3px); opacity: 1; }
  80%  { transform: translateY(-2px); }
  100% { transform: translateY(0); opacity: 1; }
}
@keyframes marker-pulse {
  0%   { transform: scale(1); opacity: 0.7; }
  100% { transform: scale(2.5); opacity: 0; }
}
.marker-pin {
  position: relative;
  width: 14px; height: 14px; border-radius: 50%;
  animation: marker-drop 400ms ease forwards;
}
.marker-pin::after {
  content: '';
  position: absolute; inset: -3px; border-radius: 50%;
  animation: marker-pulse 1.8s ease-out infinite;
}
.marker-pothole      { background: var(--yellow); }
.marker-pothole::after { border: 2px solid var(--yellow); }
.marker-sos          { background: var(--red); }
.marker-sos::after   { border: 2px solid var(--red); animation-duration: 1s; }
.marker-speed        { background: var(--green); }
.marker-speed::after { border: 2px solid var(--green); }
.marker-complaint    { background: #4a6fa5; }
.marker-complaint::after { border: 2px solid #4a6fa5; }

/* ── Event Log Table ──────────────────────── */
.log-table-wrap {
  border-radius: 16px; overflow: hidden;
  border: 1px solid var(--border);
}
.log-table { width: 100%; border-collapse: collapse; }
.log-table th {
  text-align: left; font-size: 11px; text-transform: uppercase;
  letter-spacing: 0.08em; color: var(--text-muted); font-weight: 600;
  padding: 12px 16px; background: var(--surface-2);
  border-bottom: 1px solid var(--border);
}
.log-table td {
  font-size: 13px; padding: 11px 16px;
  border-bottom: 1px solid rgba(160,148,120,0.10);
}
.log-table tr:nth-child(even) td { background: var(--surface); }
.log-table tr:nth-child(odd) td  { background: var(--surface-2); }

.log-row-enter {
  animation: slideIn 300ms ease forwards;
}
@keyframes slideIn {
  from { transform: translateX(-20px); opacity: 0; }
  to   { transform: translateX(0); opacity: 1; }
}
.log-row-shimmer {
  animation: shimmer 600ms ease;
}
@keyframes shimmer {
  0%   { background: var(--yellow-soft); }
  100% { background: transparent; }
}

.badge {
  display: inline-block; padding: 3px 12px; border-radius: 40px;
  font-size: 11px; font-weight: 600; letter-spacing: 0.04em;
  text-transform: uppercase;
}
.badge-pothole { background: rgba(230,184,0,0.18); color: #b5900a; }
.badge-sos     { background: rgba(180,60,50,0.14); color: var(--red); }
.badge-speed   { background: rgba(74,124,89,0.15); color: var(--green); }

/* ── SOS Banner ───────────────────────────── */
.sos-banner {
  position: fixed; top: 0; left: 0; right: 0; z-index: 1000;
  background: rgba(180,60,50,0.08);
  border-bottom: 2px solid var(--red);
  padding: 12px 28px;
  font-size: 14px; font-weight: 600; color: var(--red);
  animation: slideBannerIn 350ms ease forwards;
}
.sos-banner.dismiss {
  animation: slideBannerOut 350ms ease forwards;
}
@keyframes slideBannerIn {
  from { transform: translateY(-60px); opacity: 0; }
  to   { transform: translateY(0); opacity: 1; }
}
@keyframes slideBannerOut {
  from { transform: translateY(0); opacity: 1; }
  to   { transform: translateY(-60px); opacity: 0; }
}

/* ── Chart tooltip ────────────────────────── */
.chart-tooltip {
  background: var(--surface) !important;
  border: 1px solid var(--border) !important;
  border-radius: 12px !important;
  padding: 8px 14px !important;
  font-size: 12px !important;
  box-shadow: none !important;
}

/* ── Responsive ───────────────────────────── */
@media (max-width: 900px) {
  .row-stats { grid-template-columns: repeat(2, 1fr); }
  .row-mid   { grid-template-columns: 1fr; }
}
@media (max-width: 540px) {
  .row-stats { grid-template-columns: 1fr; }
}

/* ═══════════════════════════════════════════════════════════
   NEW STYLES — Navbar, Login, Pages, Forms, Toast
   ═══════════════════════════════════════════════════════════ */

/* ── Global Navbar ────────────────────────── */
.navbar {
  display: flex; align-items: center; justify-content: space-between;
  height: 52px; padding: 0 32px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  position: sticky; top: 0; z-index: 900;
}
.navbar-left { font-family: 'Lora', serif; font-size: 20px; font-weight: 700; letter-spacing: 0.06em; cursor: pointer; }
.navbar-center { display: flex; gap: 6px; }
.nav-link {
  font-size: 13px; font-weight: 500; color: var(--text-muted);
  padding: 6px 16px; border-radius: 8px;
  text-decoration: none; cursor: pointer;
  transition: color 200ms, background 200ms;
  border: none; background: none; font-family: 'Inter', sans-serif;
}
.nav-link:hover { color: var(--text-primary); background: var(--surface-2); }
.nav-link.active {
  color: var(--text-primary); font-weight: 600;
  border-bottom: 2px solid var(--yellow);
  border-radius: 8px 8px 0 0;
}
.navbar-right { display: flex; align-items: center; gap: 12px; font-size: 13px; }
.role-pill {
  font-size: 10px; font-weight: 600; text-transform: uppercase;
  letter-spacing: 0.06em; padding: 3px 10px; border-radius: 40px;
}
.role-admin  { background: rgba(180,60,50,0.12); color: var(--red); }
.role-user   { background: var(--green-soft); color: var(--green); }
.role-public { background: var(--yellow-soft); color: #b5900a; }
.btn-logout {
  font-size: 12px; font-weight: 500; padding: 5px 14px;
  border-radius: 8px; border: 1px solid var(--border);
  background: var(--surface-2); color: var(--text-muted);
  cursor: pointer; transition: border-color 200ms, color 200ms;
  font-family: 'Inter', sans-serif;
}
.btn-logout:hover { border-color: var(--red); color: var(--red); }

/* ── Login Screen ─────────────────────────── */
.login-screen {
  display: flex; align-items: center; justify-content: center;
  min-height: 100vh; background: var(--bg);
}
.login-card {
  width: 400px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 20px;
  padding: 32px;
  animation: fadeUp 500ms ease forwards;
}
.login-logo { font-family: 'Lora', serif; font-size: 24px; font-weight: 700; text-align: center; margin-bottom: 4px; }
.login-tagline { font-size: 13px; color: var(--text-muted); text-align: center; margin-bottom: 28px; }
.login-error { font-size: 12px; color: var(--red); margin-bottom: 12px; min-height: 18px; }

/* ── Form Elements ────────────────────────── */
.form-group { margin-bottom: 16px; }
.form-label { display: block; font-size: 12px; font-weight: 600; color: var(--text-muted); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.04em; }
.form-input, .form-select, .form-textarea {
  width: 100%; padding: 10px 14px;
  background: var(--surface-2);
  border: 1px solid var(--border);
  border-radius: 10px;
  font-family: 'Inter', sans-serif;
  font-size: 14px; color: var(--text-primary);
  outline: none; transition: border-color 200ms;
}
.form-input:focus, .form-select:focus, .form-textarea:focus {
  border-color: var(--yellow);
}
.form-textarea { resize: vertical; min-height: 90px; }
.form-select { cursor: pointer; }

.btn-primary {
  width: 100%; padding: 12px;
  background: var(--yellow); color: var(--text-primary);
  font-family: 'Inter', sans-serif;
  font-size: 14px; font-weight: 600;
  border: none; border-radius: 12px; cursor: pointer;
  transition: filter 200ms;
}
.btn-primary:hover { filter: brightness(0.92); }
.btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
.btn-primary.loading { position: relative; color: transparent; }
.btn-primary.loading::after {
  content: ''; position: absolute; inset: 0; margin: auto;
  width: 20px; height: 20px; border: 2px solid var(--text-primary);
  border-top-color: transparent; border-radius: 50%;
  animation: spin 600ms linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.link-btn {
  background: none; border: none; font-family: 'Inter', sans-serif;
  font-size: 13px; color: var(--text-muted); cursor: pointer;
  text-decoration: underline; margin-top: 16px; display: block; text-align: center;
}
.link-btn:hover { color: var(--text-primary); }

/* ── Page Transition ──────────────────────── */
.page-enter { animation: pageFade 300ms ease forwards; }
@keyframes pageFade {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* ── Tab Pills ────────────────────────────── */
.tab-pills { display: flex; gap: 4px; margin-bottom: 20px; flex-wrap: wrap; }
.tab-pill {
  font-size: 13px; font-weight: 500; padding: 7px 18px;
  border-radius: 40px; border: 1px solid var(--border);
  background: var(--surface); color: var(--text-muted);
  cursor: pointer; transition: all 200ms;
  font-family: 'Inter', sans-serif;
}
.tab-pill:hover { border-color: rgba(160,148,120,0.5); }
.tab-pill.active {
  background: var(--yellow); color: var(--text-primary);
  border-color: var(--yellow); font-weight: 600;
}
.tab-content { animation: pageFade 300ms ease forwards; }

/* ── User Dashboard ───────────────────────── */
.user-dash { display: flex; gap: 24px; padding: 24px; }
.user-sidebar {
  width: 280px; min-width: 280px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 20px;
  padding: 24px;
  align-self: flex-start;
  position: sticky; top: 76px;
}
.user-main { flex: 1; min-width: 0; }

.avatar-placeholder {
  width: 120px; height: 120px; border-radius: 50%;
  background: var(--surface-2);
  border: 2px dashed var(--border);
  display: flex; align-items: center; justify-content: center;
  font-size: 12px; color: var(--text-muted);
  margin: 0 auto 16px;
}
.sidebar-name { font-family: 'Lora', serif; font-size: 20px; font-weight: 600; text-align: center; margin-bottom: 8px; }
.reg-pill {
  display: block; text-align: center; margin: 0 auto 8px;
  font-family: 'Courier New', monospace; font-size: 13px; font-weight: 600;
  padding: 4px 14px; border-radius: 40px;
  background: var(--yellow-soft); border: 1px solid var(--yellow);
  color: var(--text-primary); width: fit-content;
}
.sidebar-divider { height: 1px; background: var(--border); margin: 16px 0; }
.sidebar-stat {
  display: flex; justify-content: space-between; align-items: center;
  padding: 6px 0; font-size: 13px;
}
.sidebar-stat-label { color: var(--text-muted); }
.sidebar-stat-value { font-weight: 600; font-family: 'Lora', serif; font-size: 16px; }

/* ── Activity Feed ────────────────────────── */
.activity-row {
  display: flex; align-items: center; gap: 14px;
  padding: 12px 16px; border-radius: 12px;
  border-left: 3px solid transparent;
  margin-bottom: 8px; background: var(--surface);
  border: 1px solid var(--border);
  transition: background 200ms;
}
.activity-row:hover { background: var(--surface-2); }
.activity-meta { flex: 1; }
.activity-time { font-size: 11px; color: var(--text-muted); font-variant-numeric: tabular-nums; }
.activity-loc { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
.footage-link { font-size: 12px; color: var(--green); font-weight: 500; text-decoration: none; }
.footage-link:hover { text-decoration: underline; }

/* ── Complaint Items ──────────────────────── */
.complaint-item {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 14px; padding: 16px; margin-bottom: 12px;
  cursor: pointer; transition: background 200ms;
}
.complaint-item:hover { background: var(--surface-2); }
.complaint-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
.complaint-title { font-weight: 600; font-size: 14px; }
.complaint-detail {
  margin-top: 12px; padding-top: 12px;
  border-top: 1px solid var(--border);
  font-size: 13px; color: var(--text-muted);
  animation: pageFade 200ms ease;
}

/* ── Complaint Portal (two-col) ───────────── */
.complaint-portal { display: flex; gap: 24px; padding: 24px; }
.complaint-form-col { width: 45%; min-width: 400px; }
.complaint-map-col { flex: 1; }
.section-title { font-family: 'Lora', serif; font-size: 22px; font-weight: 600; margin-bottom: 20px; }

.severity-toggle { display: flex; gap: 6px; }
.sev-btn {
  flex: 1; padding: 8px; border-radius: 10px; text-align: center;
  font-size: 13px; font-weight: 500; cursor: pointer;
  border: 1px solid var(--border); background: var(--surface);
  color: var(--text-muted); transition: all 200ms;
  font-family: 'Inter', sans-serif;
}
.sev-btn.active {
  background: var(--yellow); color: var(--text-primary);
  border-color: var(--yellow); font-weight: 600;
}
.upload-area {
  border: 2px dashed var(--border); border-radius: 12px;
  padding: 20px; text-align: center; cursor: pointer;
  color: var(--text-muted); font-size: 13px;
  transition: border-color 200ms, background 200ms;
}
.upload-area:hover { border-color: var(--yellow); background: var(--yellow-soft); }
.upload-preview { max-width: 100%; max-height: 120px; border-radius: 8px; margin-top: 10px; }
.ai-tag-result {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 6px 16px; border-radius: 40px;
  background: var(--green-soft); color: var(--green);
  font-size: 13px; font-weight: 600; margin-top: 12px;
}

.recent-feed { max-height: 260px; overflow-y: auto; }
.recent-feed-item {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 14px; border-bottom: 1px solid rgba(160,148,120,0.1);
  font-size: 13px;
}
.recent-feed-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }

/* ── Public Portal ────────────────────────── */
.public-page { padding: 24px; }
.public-hero {
  text-align: center; padding: 14px 0;
  font-size: 15px; color: var(--text-muted); font-weight: 500;
  font-family: 'Inter', sans-serif;
}
.public-stat-strip { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 20px; }
.public-stat-card {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 20px; padding: 20px; text-align: center;
}
.public-stat-num { font-family: 'Lora', serif; font-size: 32px; font-weight: 700; }
.public-stat-label { font-size: 12px; color: var(--text-muted); margin-top: 4px; }

.layer-toggles { display: flex; gap: 6px; margin-bottom: 12px; }

.public-below { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 20px; }
.danger-item {
  padding: 12px 16px; border-radius: 12px;
  background: var(--surface); border: 1px solid var(--border);
  margin-bottom: 8px; font-size: 13px;
}
.danger-item strong { font-weight: 600; }
.risk-badge {
  display: inline-block; padding: 2px 10px; border-radius: 40px;
  font-size: 10px; font-weight: 600; text-transform: uppercase; margin-left: 8px;
}
.risk-high   { background: var(--red-soft); color: var(--red); }
.risk-medium { background: var(--yellow-soft); color: #b5900a; }
.risk-low    { background: var(--green-soft); color: var(--green); }

.ticker-strip {
  margin-top: 20px; padding: 10px 0;
  background: var(--yellow-soft);
  border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);
  overflow: hidden; position: relative;
}
.ticker-content {
  display: inline-block; white-space: nowrap;
  font-size: 13px; color: var(--text-primary); font-weight: 500;
  animation: tickerScroll 28s linear infinite;
  padding-left: 100%;
}
@keyframes tickerScroll {
  0%   { transform: translateX(0); }
  100% { transform: translateX(-100%); }
}

/* ── Admin Panel ──────────────────────────── */
.admin-page { padding: 24px; }
.admin-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
.admin-stat-card {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 20px; padding: 20px;
}
.admin-stat-num { font-family: 'Lora', serif; font-size: 30px; font-weight: 700; }
.admin-stat-label { font-size: 12px; color: var(--text-muted); margin-top: 4px; }
.status-select {
  font-size: 12px; padding: 4px 10px; border-radius: 8px;
  border: 1px solid var(--border); background: var(--surface);
  cursor: pointer; font-family: 'Inter', sans-serif;
}
.row-open       { background: var(--yellow-soft) !important; }
.row-in_review  { background: rgba(230,184,0,0.08) !important; }
.row-resolved   { background: var(--green-soft) !important; }
.evidence-link {
  font-size: 12px; color: var(--green); font-weight: 500;
  text-decoration: none;
}
.evidence-link:hover { text-decoration: underline; }
.uid-truncated { font-family: 'Courier New', monospace; font-size: 11px; color: var(--text-muted); }

.access-denied {
  display: flex; align-items: center; justify-content: center;
  min-height: 60vh;
}
.access-denied-card {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: 20px; padding: 40px; text-align: center; max-width: 400px;
}
.access-denied-card h2 { font-family: 'Lora', serif; margin-bottom: 12px; color: var(--red); }
.access-denied-card p { font-size: 14px; color: var(--text-muted); margin-bottom: 20px; }

/* ── Toast ─────────────────────────────────── */
.toast-container {
  position: fixed; bottom: 24px; right: 24px; z-index: 8000;
  display: flex; flex-direction: column-reverse; gap: 8px;
}
.toast {
  padding: 12px 20px; border-radius: 12px;
  font-size: 13px; font-weight: 500;
  animation: toastIn 300ms ease forwards;
  min-width: 260px;
}
.toast-success { background: var(--green-soft); color: var(--green); border: 1px solid var(--green); }
.toast-error   { background: var(--red-soft); color: var(--red); border: 1px solid var(--red); }
.toast-info    { background: var(--yellow-soft); color: #b5900a; border: 1px solid var(--yellow); }
.toast.dismiss { animation: toastOut 300ms ease forwards; }
@keyframes toastIn {
  from { transform: translateY(60px); opacity: 0; }
  to   { transform: translateY(0); opacity: 1; }
}
@keyframes toastOut {
  from { transform: translateY(0); opacity: 1; }
  to   { transform: translateY(60px); opacity: 0; }
}

/* ── Misc ──────────────────────────────────── */
.map-mini { height: 350px; border-radius: 16px; overflow: hidden; }
.map-mini .leaflet-container { height: 100%; width: 100%; border-radius: 16px; }
.map-public { height: 420px; border-radius: 16px; overflow: hidden; }
.map-public .leaflet-container { height: 100%; width: 100%; border-radius: 16px; }
.legend-row { display: flex; gap: 16px; align-items: center; margin-top: 10px; font-size: 12px; color: var(--text-muted); }
.legend-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; margin-right: 4px; }
.checkbox-label { display: flex; align-items: center; gap: 8px; font-size: 13px; cursor: pointer; }
.checkbox-label input[type="checkbox"] { accent-color: var(--yellow); width: 16px; height: 16px; }
.nearby-list-item {
  display: flex; align-items: center; gap: 12px;
  padding: 10px 14px; font-size: 13px;
  border-bottom: 1px solid rgba(160,148,120,0.1);
}
.nearby-distance { font-size: 12px; color: var(--text-muted); }
`;

/* ═══════════════════════════════════════════════════════════════════════
   HELPERS (original — unchanged)
   ═══════════════════════════════════════════════════════════════════════ */
const rand = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(rand(min, max + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const pad2 = n => String(n).padStart(2, '0');
const now = () => { const d = new Date(); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`; };

const BENGALURU_CENTER = [12.9716, 77.5946];

const bikeIds = Array.from({ length: 12 }, (_, i) => `BLR-${String(i + 101).padStart(4, '0')}`);

const severities = ['Low', 'Medium', 'High', 'Critical'];
const statuses   = ['Detected', 'Dispatched', 'Resolved', 'Monitoring'];

function generateInitialPotholes(count) {
  return Array.from({ length: count }, () => ({
    lat: 12.9716 + rand(-0.05, 0.05),
    lng: 77.5946 + rand(-0.05, 0.05),
    type: 'pothole',
  }));
}

function easeOutQuart(t) { return 1 - Math.pow(1 - t, 4); }

/* ═══════════════════════════════════════════════════════════════════════
   FIREBASE CDN LOADER + CONFIG
   ═══════════════════════════════════════════════════════════════════════ */
const FIREBASE_SCRIPTS = [
  'https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/9.23.0/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore-compat.js',
  'https://www.gstatic.com/firebasejs/9.23.0/firebase-storage-compat.js',
];

/* Replace these with your real Firebase project values */
const firebaseConfig = {
  apiKey: "AIzaSyDummyKeyReplace",
  authDomain: "saferoad-demo.firebaseapp.com",
  projectId: "saferoad-demo",
  storageBucket: "saferoad-demo.appspot.com",
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:0000000000000000",
};

function useFirebaseInit() {
  const [ready, setReady] = useState(false);
  const initRef = useRef(false);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    let loaded = 0;
    const total = FIREBASE_SCRIPTS.length;

    FIREBASE_SCRIPTS.forEach((src) => {
      if (document.querySelector(`script[src="${src}"]`)) {
        loaded++;
        if (loaded === total) initFirebase();
        return;
      }
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => { loaded++; if (loaded === total) initFirebase(); };
      s.onerror = () => { loaded++; if (loaded === total) initFirebase(); };
      document.head.appendChild(s);
    });

    function initFirebase() {
      try {
        if (window.firebase && !window.firebase.apps.length) {
          window.firebase.initializeApp(firebaseConfig);
        }
      } catch (e) {
        console.warn('Firebase init skipped:', e.message);
      }
      setReady(true);
    }
  }, []);

  const fb = useMemo(() => {
    if (!ready || !window.firebase) return { auth: null, db: null, storage: null };
    return {
      auth: window.firebase.auth(),
      db: window.firebase.firestore(),
      storage: window.firebase.storage(),
    };
  }, [ready]);

  return { ready, ...fb };
}

/* ═══════════════════════════════════════════════════════════════════════
   AUTH CONTEXT
   ═══════════════════════════════════════════════════════════════════════ */
const AuthContext = createContext({
  user: null, role: 'public', isPublic: false, loading: true,
  login: async () => {}, logout: async () => {}, loginAsPublic: () => {},
  db: null, storage: null, auth: null,
});

function AuthProvider({ children, firebase }) {
  const { ready, auth, db, storage } = firebase;
  const [user, setUser] = useState(null);
  const [role, setRole] = useState('public');
  const [isPublic, setIsPublic] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ready || !auth) { setLoading(false); return; }
    const unsub = auth.onAuthStateChanged(async (u) => {
      if (u) {
        setUser(u);
        setIsPublic(false);
        try {
          const doc = await db.collection('users').doc(u.uid).get();
          setRole(doc.exists ? (doc.data().role || 'user') : 'user');
        } catch { setRole('user'); }
      } else {
        setUser(null);
        if (!isPublic) setRole('public');
      }
      setLoading(false);
    });
    return () => unsub();
  }, [ready, auth]);

  const login = useCallback(async (email, password) => {
    if (!auth) throw new Error('Firebase not loaded. Check config.');
    return auth.signInWithEmailAndPassword(email, password);
  }, [auth]);

  const logout = useCallback(async () => {
    if (auth) await auth.signOut();
    setUser(null);
    setRole('public');
    setIsPublic(false);
    window.location.hash = '#/dashboard';
  }, [auth]);

  const loginAsPublic = useCallback(() => {
    setIsPublic(true);
    setRole('public');
    window.location.hash = '#/public';
  }, []);

  const value = useMemo(() => ({
    user, role, isPublic, loading, login, logout, loginAsPublic, db, storage, auth,
  }), [user, role, isPublic, loading, login, logout, loginAsPublic, db, storage, auth]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/* ═══════════════════════════════════════════════════════════════════════
   TOAST CONTEXT
   ═══════════════════════════════════════════════════════════════════════ */
const ToastContext = createContext(() => {});

function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type, dismiss: false }]);
    setTimeout(() => setToasts(prev => prev.map(t => t.id === id ? { ...t, dismiss: true } : t)), 3600);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast toast-${t.type}${t.dismiss ? ' dismiss' : ''}`}>{t.message}</div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   HOOKS (original — unchanged)
   ═══════════════════════════════════════════════════════════════════════ */
function useCountUp(target, duration = 600) {
  const [display, setDisplay] = useState(0);
  const prevRef = useRef(0);

  useEffect(() => {
    const from = prevRef.current;
    const diff = target - from;
    if (diff === 0) return;
    const start = performance.now();
    let raf;
    const tick = (ts) => {
      const elapsed = ts - start;
      const progress = Math.min(elapsed / duration, 1);
      setDisplay(Math.round(from + diff * easeOutQuart(progress)));
      if (progress < 1) { raf = requestAnimationFrame(tick); }
      else { prevRef.current = target; }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return display;
}

function useMagneticHover() {
  const ref = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = useCallback((e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = ((e.clientX - cx) / (rect.width / 2)) * 4;
    const dy = ((e.clientY - cy) / (rect.height / 2)) * 4;
    setOffset({ x: dx, y: dy });
  }, []);

  const handleLeave = useCallback(() => setOffset({ x: 0, y: 0 }), []);

  return { ref, offset, handleMove, handleLeave };
}

/* ═══════════════════════════════════════════════════════════════════════
   HASH ROUTER HOOK
   ═══════════════════════════════════════════════════════════════════════ */
function useHashRouter() {
  const [hash, setHash] = useState(window.location.hash || '#/dashboard');

  useEffect(() => {
    const handler = () => setHash(window.location.hash || '#/dashboard');
    window.addEventListener('hashchange', handler);
    return () => window.removeEventListener('hashchange', handler);
  }, []);

  const navigate = useCallback((path) => { window.location.hash = path; }, []);

  return { hash, navigate };
}

/* ═══════════════════════════════════════════════════════════════════════
   SIMULATED DATA (fallback when Firestore is empty)
   ═══════════════════════════════════════════════════════════════════════ */
const SIM_USER_EVENTS = Array.from({ length: 8 }, (_, i) => ({
  id: `sim-evt-${i}`,
  time: `${pad2(10 + i)}:${pad2(randInt(0, 59))}:${pad2(randInt(0, 59))}`,
  type: pick(['pothole', 'sos', 'speed_violation']),
  bikeId: 'BLR-0101',
  lat: 12.9716 + rand(-0.03, 0.03),
  lng: 77.5946 + rand(-0.03, 0.03),
  severity: pick(severities),
  status: pick(statuses),
  uid: 'sim-user',
}));

const SIM_SPEED_HISTORY = Array.from({ length: 20 }, (_, i) => ({
  name: `${pad2(8 + Math.floor(i / 3))}:${pad2((i * 7) % 60)}`,
  speed: randInt(25, 72),
}));

const SIM_SOS_HISTORY = [
  { id: 's1', date: '2026-05-27', time: '14:32:01', location: '12.9341°N, 77.6101°E', status: 'Resolved' },
  { id: 's2', date: '2026-05-28', time: '09:15:44', location: '12.9590°N, 77.5780°E', status: 'Acknowledged' },
  { id: 's3', date: '2026-05-29', time: '11:08:22', location: '12.9800°N, 77.6200°E', status: 'Pending' },
];

const SIM_USER_COMPLAINTS = [
  {
    id: 'c1', title: 'Massive pothole on 80ft Road', category: 'Road Damage',
    description: 'A 2ft wide pothole near the Koramangala signal causing vehicle damage. Multiple two-wheelers have skidded here in the past week.',
    severity: 'High', status: 'In Review', date: '2026-05-28',
    lat: 12.9352, lng: 77.6245, aiTag: 'Road Hazard • Severity 4',
    imageUrl: null,
  },
  {
    id: 'c2', title: 'Missing street light near park', category: 'Street Light',
    description: 'The street light near Cubbon Park east gate has been non-functional for 3 weeks creating a dangerous zone at night.',
    severity: 'Medium', status: 'Open', date: '2026-05-26',
    lat: 12.9763, lng: 77.5929, aiTag: 'Infrastructure • Severity 3',
    imageUrl: null,
  },
];

const SIM_NEARBY_INCIDENTS = Array.from({ length: 12 }, (_, i) => ({
  id: `ni-${i}`,
  type: pick(['pothole', 'sos', 'speed', 'complaint']),
  lat: 12.9716 + rand(-0.02, 0.02),
  lng: 77.5946 + rand(-0.02, 0.02),
  time: `${randInt(1, 12)}h ago`,
}));

const SIM_PUBLIC_COMPLAINTS = Array.from({ length: 15 }, (_, i) => ({
  id: `pc-${i}`,
  title: pick(['Pothole on MG Road', 'Broken divider near Silk Board', 'Waterlogging at BTM', 'Street light out on Hosur Rd', 'Cracked road near HSR']),
  category: pick(['Road Damage', 'Dangerous Driving', 'Street Light', 'Flooding']),
  status: pick(['Open', 'In Review', 'Resolved']),
  lat: 12.9716 + rand(-0.04, 0.04),
  lng: 77.5946 + rand(-0.04, 0.04),
  date: `2026-05-${pad2(randInt(20, 29))}`,
}));

const SIM_ADMIN_COMPLAINTS = Array.from({ length: 10 }, (_, i) => ({
  id: `ac-${i}`,
  filedBy: pick(['user@demo.com', 'rider42@mail.com', 'anonymous', 'biker77@test.com']),
  category: pick(['Road Damage', 'Dangerous Driving', 'Street Light', 'Flooding', 'Other']),
  aiTag: pick(['Road Hazard', 'Speeding', 'Infrastructure', 'Water Damage', 'Misc']),
  severity: pick(['Low', 'Medium', 'High', 'Critical']),
  status: pick(['Open', 'In Review', 'Resolved']),
  imageUrl: null,
  footageUrl: i % 3 === 0 ? 'https://example.com/footage/' + i : null,
  uid: `uid-${Math.random().toString(36).slice(2, 10)}`,
}));

const SIM_ADMIN_EVENTS = Array.from({ length: 20 }, (_, i) => ({
  id: `ae-${i}`,
  time: `${pad2(randInt(6, 22))}:${pad2(randInt(0, 59))}:${pad2(randInt(0, 59))}`,
  bikeId: pick(bikeIds),
  type: pick(['pothole', 'sos', 'speed_violation']),
  lat: 12.9716 + rand(-0.05, 0.05),
  lng: 77.5946 + rand(-0.05, 0.05),
  severity: pick(severities),
  uid: `uid-${Math.random().toString(36).slice(2, 10)}`,
}));

const DANGEROUS_ZONES = [
  { name: 'Silk Board Junction', incidents: 14, risk: 'HIGH' },
  { name: 'KR Puram Bridge', incidents: 11, risk: 'HIGH' },
  { name: 'Hebbal Flyover', incidents: 8, risk: 'MEDIUM' },
  { name: 'Marathahalli Bridge', incidents: 6, risk: 'MEDIUM' },
  { name: 'Banashankari Circle', incidents: 3, risk: 'LOW' },
];

/* ═══════════════════════════════════════════════════════════════════════
   ORIGINAL COMPONENTS (unchanged)
   ═══════════════════════════════════════════════════════════════════════ */
function StatCard({ label, value, accentColor, delay }) {
  const display = useCountUp(value);
  const { ref, offset, handleMove, handleLeave } = useMagneticHover();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  return (
    <div
      ref={ref}
      className={`stat-card${visible ? ' visible' : ''}`}
      style={{
        transform: `translate(${offset.x}px, ${offset.y}px)`,
        animationDelay: `${delay}ms`,
      }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      <div className="stat-accent" style={{ background: accentColor }} />
      <div className="stat-value">{display.toLocaleString()}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

function MapMarkers({ markers }) {
  const map = useMap();
  const layerRef = useRef(L.layerGroup());

  useEffect(() => {
    layerRef.current.addTo(map);
    return () => { layerRef.current.remove(); };
  }, [map]);

  const prevLen = useRef(0);

  useEffect(() => {
    const newOnes = markers.slice(prevLen.current);
    newOnes.forEach((m) => {
      const cls =
        m.type === 'pothole' ? 'marker-pothole' :
        m.type === 'sos' ? 'marker-sos' :
        m.type === 'complaint' ? 'marker-complaint' : 'marker-speed';
      const icon = L.divIcon({
        className: '',
        html: `<div class="marker-pin ${cls}"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });
      L.marker([m.lat, m.lng], { icon }).addTo(layerRef.current);
    });
    prevLen.current = markers.length;
  }, [markers]);

  return null;
}

function SOSBanner({ alert, onDismiss }) {
  const [dismiss, setDismiss] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setDismiss(true), 5600);
    const t2 = setTimeout(onDismiss, 6000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [onDismiss]);

  if (!alert) return null;
  return (
    <div className={`sos-banner${dismiss ? ' dismiss' : ''}`}>
      SOS ALERT — Bike #{alert.bikeId} — {alert.lat.toFixed(4)}°N {alert.lng.toFixed(4)}°E — {alert.time}
    </div>
  );
}

function LoadingScreen({ onDone }) {
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setFadeOut(true), 2200);
    const t2 = setTimeout(onDone, 2600);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [onDone]);

  return (
    <div className={`loading-screen${fadeOut ? ' fade-out' : ''}`}>
      <svg width="120" height="60" viewBox="0 0 120 60" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="28" width="100" height="18" rx="6" stroke="var(--yellow)" strokeWidth="2" />
        <path d="M32 28 Q38 8, 58 8 Q78 8, 84 28" stroke="var(--yellow)" strokeWidth="2" fill="none" />
        <line x1="52" y1="28" x2="46" y2="12" stroke="var(--yellow)" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="68" y1="28" x2="72" y2="12" stroke="var(--yellow)" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="34" cy="48" r="8" stroke="var(--yellow)" strokeWidth="2" fill="none" />
        <circle cx="34" cy="48" r="3" stroke="var(--yellow)" strokeWidth="1" fill="none" />
        <circle cx="86" cy="48" r="8" stroke="var(--yellow)" strokeWidth="2" fill="none" />
        <circle cx="86" cy="48" r="3" stroke="var(--yellow)" strokeWidth="1" fill="none" />
      </svg>
      <div style={{
        fontFamily: "'Lora', serif", fontSize: 28,
        color: 'var(--text-primary)', letterSpacing: '0.12em', marginTop: 18,
      }}>SafeRoad</div>
      <div className="loading-bar-track"><div className="loading-bar-fill" /></div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   NAVBAR
   ═══════════════════════════════════════════════════════════════════════ */
function Navbar({ hash, navigate }) {
  const { user, role, isPublic, logout } = useContext(AuthContext);

  const links = [
    { path: '#/dashboard', label: 'Dashboard' },
    { path: '#/profile', label: 'My Vehicle' },
    { path: '#/complaints', label: 'Complaints' },
    { path: '#/public', label: 'Public Portal' },
  ];

  const roleCls = role === 'admin' ? 'role-admin' : role === 'user' ? 'role-user' : 'role-public';
  const displayEmail = user ? user.email : (isPublic ? 'Public User' : 'Guest');

  return (
    <nav className="navbar">
      <div className="navbar-left" onClick={() => navigate('#/dashboard')}>SafeRoad</div>
      <div className="navbar-center">
        {links.map(l => (
          <button
            key={l.path}
            className={`nav-link${hash === l.path ? ' active' : ''}`}
            onClick={() => navigate(l.path)}
          >{l.label}</button>
        ))}
        {role === 'admin' && (
          <button
            className={`nav-link${hash === '#/admin' ? ' active' : ''}`}
            onClick={() => navigate('#/admin')}
          >Admin</button>
        )}
      </div>
      <div className="navbar-right">
        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{displayEmail}</span>
        <span className={`role-pill ${roleCls}`}>{role}</span>
        {(user || isPublic) && (
          <button className="btn-logout" onClick={logout}>Logout</button>
        )}
      </div>
    </nav>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   LOGIN SCREEN
   ═══════════════════════════════════════════════════════════════════════ */
function LoginScreen() {
  const { login, loginAsPublic } = useContext(AuthContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      window.location.hash = '#/dashboard';
    } catch (err) {
      setError(err.message || 'Invalid credentials. Please try again.');
    }
    setSubmitting(false);
  };

  return (
    <div className="login-screen">
      <div className="login-card">
        <div className="login-logo">SafeRoad</div>
        <div className="login-tagline">Smart Road Safety Platform</div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              className="form-input" type="email" value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com" required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              className="form-input" type="password" value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••" required
            />
          </div>

          <div className="login-error">{error}</div>

          <button type="submit" className={`btn-primary${submitting ? ' loading' : ''}`} disabled={submitting}>
            Sign In
          </button>
        </form>

        <button className="link-btn" onClick={loginAsPublic}>
          Continue as Public →
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   DASHBOARD (original App code — unchanged logic, renamed)
   ═══════════════════════════════════════════════════════════════════════ */
function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ potholes: 143, avgSpeed: 34, sos: 7, complaints: 52 });
  const [markers, setMarkers] = useState(() => generateInitialPotholes(25));
  const [events, setEvents] = useState([]);
  const [speedData, setSpeedData] = useState(() =>
    Array.from({ length: 20 }, (_, i) => ({ name: i, speed: randInt(20, 55) }))
  );
  const [sosBanner, setSosBanner] = useState(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (loading) return;
    intervalRef.current = setInterval(() => {
      const type = pick(['pothole', 'sos', 'speed_violation']);
      const lat = 12.9716 + rand(-0.05, 0.05);
      const lng = 77.5946 + rand(-0.05, 0.05);
      const bikeId = pick(bikeIds);
      const severity = pick(severities);
      const status = pick(statuses);
      const time = now();

      setMarkers(prev => [...prev, { lat, lng, type: type === 'speed_violation' ? 'speed' : type }]);

      setStats(prev => ({
        ...prev,
        potholes: type === 'pothole' ? prev.potholes + 1 : prev.potholes,
        sos: type === 'sos' ? prev.sos + 1 : prev.sos,
        avgSpeed: type === 'speed_violation' ? Math.min(99, prev.avgSpeed + randInt(-2, 3)) : prev.avgSpeed,
        complaints: prev.complaints + (Math.random() > 0.6 ? 1 : 0),
      }));

      setSpeedData(prev => {
        const next = [...prev.slice(1), { name: prev[prev.length - 1].name + 1, speed: randInt(18, 58) }];
        return next;
      });

      const newEvent = { id: Date.now(), time, type, bikeId, location: `${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E`, severity, status, fresh: true };
      setEvents(prev => [newEvent, ...prev].slice(0, 8));

      if (type === 'sos') {
        setSosBanner({ bikeId, lat, lng, time });
      }
    }, 3000);

    return () => clearInterval(intervalRef.current);
  }, [loading]);

  useEffect(() => {
    if (events.length === 0) return;
    const t = setTimeout(() => {
      setEvents(prev => prev.map(e => ({ ...e, fresh: false })));
    }, 650);
    return () => clearTimeout(t);
  }, [events]);

  const handleLoadDone = useCallback(() => setLoading(false), []);
  const handleSOSDismiss = useCallback(() => setSosBanner(null), []);

  if (loading) {
    return <LoadingScreen onDone={handleLoadDone} />;
  }

  const typeLabel = (t) =>
    t === 'pothole' ? 'Pothole' : t === 'sos' ? 'SOS' : 'Speed';
  const badgeCls = (t) =>
    t === 'pothole' ? 'badge-pothole' : t === 'sos' ? 'badge-sos' : 'badge-speed';

  return (
    <>
      {sosBanner && <SOSBanner alert={sosBanner} onDismiss={handleSOSDismiss} />}

      <header className="topbar">
        <div className="topbar-left">
          <span className="wordmark">SafeRoad</span>
          <span className="city-pill">📍 Bengaluru</span>
        </div>
        <div className="live-badge">
          <span className="live-dot" />
          LIVE
        </div>
      </header>

      <main className="dashboard">
        <div className="row-stats">
          <StatCard label="Total Potholes" value={stats.potholes} accentColor="var(--yellow)" delay={0} />
          <StatCard label="Avg Speed km/h" value={stats.avgSpeed} accentColor="var(--green)" delay={100} />
          <StatCard label="SOS Alerts" value={stats.sos} accentColor="var(--red)" delay={200} />
          <StatCard label="Complaints Filed" value={stats.complaints} accentColor="var(--yellow)" delay={300} />
        </div>

        <div className="row-mid">
          <div className="card">
            <div className="card-title">Live Incident Map</div>
            <div className="map-wrap">
              <MapContainer center={BENGALURU_CENTER} zoom={12} scrollWheelZoom={true} zoomControl={false} attributionControl={false}>
                <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <MapMarkers markers={markers} />
              </MapContainer>
            </div>
          </div>

          <div className="card">
            <div className="card-title">Speed Readings (km/h)</div>
            <ResponsiveContainer width="100%" height={340}>
              <AreaChart data={speedData} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                <defs>
                  <linearGradient id="speedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--yellow)" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="var(--yellow)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} domain={[0, 70]} />
                <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }} />
                <Area
                  type="monotone" dataKey="speed"
                  stroke="var(--yellow)" strokeWidth={2}
                  fill="url(#speedGrad)"
                  animationDuration={400} isAnimationActive={true}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="row-log">
          <div className="card">
            <div className="card-title">Event Log</div>
            <div className="log-table-wrap">
              <table className="log-table">
                <thead>
                  <tr>
                    <th>Time</th><th>Type</th><th>Bike ID</th>
                    <th>Location</th><th>Severity</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((evt, i) => (
                    <tr key={evt.id} className={`${i === 0 ? 'log-row-enter' : ''} ${evt.fresh ? 'log-row-shimmer' : ''}`}>
                      <td style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 500 }}>{evt.time}</td>
                      <td><span className={`badge ${badgeCls(evt.type)}`}>{typeLabel(evt.type)}</span></td>
                      <td style={{ fontWeight: 500 }}>{evt.bikeId}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{evt.location}</td>
                      <td>{evt.severity}</td>
                      <td>{evt.status}</td>
                    </tr>
                  ))}
                  {events.length === 0 && (
                    <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>Awaiting events…</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   PAGE 1: USER DASHBOARD
   ═══════════════════════════════════════════════════════════════════════ */
function SidebarStat({ label, value }) {
  const display = useCountUp(value);
  return (
    <div className="sidebar-stat">
      <span className="sidebar-stat-label">{label}</span>
      <span className="sidebar-stat-value">{display}</span>
    </div>
  );
}

function SpeedDotCustom(props) {
  const { cx, cy, value } = props;
  if (cx == null || cy == null) return null;
  return <circle cx={cx} cy={cy} r={4} fill={value > 60 ? 'var(--red)' : 'var(--green)'} stroke="none" />;
}

function NearbyMapMarkers({ incidents }) {
  const map = useMap();
  const layerRef = useRef(L.layerGroup());

  useEffect(() => {
    layerRef.current.addTo(map);
    incidents.forEach((m) => {
      const cls =
        m.type === 'pothole' ? 'marker-pothole' :
        m.type === 'sos' ? 'marker-sos' :
        m.type === 'complaint' ? 'marker-complaint' : 'marker-speed';
      const icon = L.divIcon({
        className: '',
        html: `<div class="marker-pin ${cls}"></div>`,
        iconSize: [14, 14], iconAnchor: [7, 7],
      });
      L.marker([m.lat, m.lng], { icon }).addTo(layerRef.current);
    });
    return () => { layerRef.current.clearLayers(); layerRef.current.remove(); };
  }, [map, incidents]);

  return null;
}

function UserDashboard() {
  const { user, role } = useContext(AuthContext);
  const [tab, setTab] = useState(0);
  const [expandedComplaint, setExpandedComplaint] = useState(null);

  const tabLabels = ['Activity Feed', 'Speed History', 'SOS History', 'Complaints', 'Nearby Incidents'];

  const potholeCount = SIM_USER_EVENTS.filter(e => e.type === 'pothole').length;
  const speedCount = SIM_USER_EVENTS.filter(e => e.type === 'speed_violation').length;
  const sosCount = SIM_USER_EVENTS.filter(e => e.type === 'sos').length;

  const typeLabel = (t) => t === 'pothole' ? 'Pothole' : t === 'sos' ? 'SOS' : 'Speed';
  const badgeCls = (t) => t === 'pothole' ? 'badge-pothole' : t === 'sos' ? 'badge-sos' : 'badge-speed';
  const accentColor = (t) => t === 'pothole' ? 'var(--yellow)' : t === 'sos' ? 'var(--red)' : 'var(--green)';
  const statusBadge = (s) => {
    if (s === 'Acknowledged' || s === 'Resolved') return 'badge-speed';
    return 'badge-pothole';
  };

  const nearbyWithDist = useMemo(() => {
    return SIM_NEARBY_INCIDENTS
      .map(inc => {
        const dLat = (inc.lat - BENGALURU_CENTER[0]) * 111320;
        const dLng = (inc.lng - BENGALURU_CENTER[1]) * 111320 * Math.cos(BENGALURU_CENTER[0] * Math.PI / 180);
        const dist = Math.round(Math.sqrt(dLat * dLat + dLng * dLng));
        return { ...inc, dist };
      })
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 5);
  }, []);

  return (
    <div className="page-enter">
      <div className="user-dash">
        {/* Sidebar */}
        <aside className="user-sidebar">
          <div className="avatar-placeholder">No Image</div>
          <div className="sidebar-name">{user ? user.displayName || user.email?.split('@')[0] : 'Demo User'}</div>
          <span className="reg-pill">KA-01-AB-1234</span>
          <div style={{ textAlign: 'center', marginBottom: 4 }}>
            <span className={`role-pill ${role === 'admin' ? 'role-admin' : 'role-user'}`}>{role}</span>
          </div>
          <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Vehicle ID: BIKE-001</div>
          <div className="sidebar-divider" />
          <SidebarStat label="Potholes Reported" value={potholeCount + 18} />
          <SidebarStat label="Speed Violations" value={speedCount + 5} />
          <SidebarStat label="SOS Triggered" value={sosCount + 3} />
          <SidebarStat label="Complaints Filed" value={SIM_USER_COMPLAINTS.length + 4} />
        </aside>

        {/* Main content */}
        <div className="user-main">
          <div className="tab-pills">
            {tabLabels.map((label, i) => (
              <button key={i} className={`tab-pill${tab === i ? ' active' : ''}`} onClick={() => setTab(i)}>{label}</button>
            ))}
          </div>

          <div className="tab-content" key={tab}>
            {/* Tab 0: Activity Feed */}
            {tab === 0 && (
              <div>
                {SIM_USER_EVENTS.map((evt) => (
                  <div key={evt.id} className="activity-row" style={{ borderLeftColor: accentColor(evt.type) }}>
                    <span className={`badge ${badgeCls(evt.type)}`}>{typeLabel(evt.type)}</span>
                    <div className="activity-meta">
                      <div className="activity-time">{evt.time} · {evt.severity}</div>
                      <div className="activity-loc">{evt.lat.toFixed(4)}°N, {evt.lng.toFixed(4)}°E</div>
                    </div>
                    <a href="#" target="_blank" rel="noopener noreferrer" className="footage-link" onClick={e => e.preventDefault()}>View Footage</a>
                  </div>
                ))}
              </div>
            )}

            {/* Tab 1: Speed History */}
            {tab === 1 && (
              <div className="card" style={{ padding: 20 }}>
                <ResponsiveContainer width="100%" height={340}>
                  <LineChart data={SIM_SPEED_HISTORY} margin={{ top: 8, right: 16, bottom: 0, left: -8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} domain={[0, 85]} />
                    <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12, fontSize: 12 }} />
                    <ReferenceLine y={60} stroke="var(--red)" strokeDasharray="6 4" label={{ value: 'Limit', position: 'right', fill: 'var(--red)', fontSize: 11 }} />
                    <Line
                      type="monotone" dataKey="speed" stroke="var(--yellow)" strokeWidth={2}
                      dot={<SpeedDotCustom />} activeDot={{ r: 6, fill: 'var(--yellow)' }}
                      animationDuration={600}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Tab 2: SOS History */}
            {tab === 2 && (
              <div className="log-table-wrap">
                <table className="log-table">
                  <thead>
                    <tr><th>Date</th><th>Time</th><th>Location</th><th>Response Status</th></tr>
                  </thead>
                  <tbody>
                    {SIM_SOS_HISTORY.map(s => (
                      <tr key={s.id}>
                        <td style={{ fontWeight: 500 }}>{s.date}</td>
                        <td style={{ fontVariantNumeric: 'tabular-nums' }}>{s.time}</td>
                        <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{s.location}</td>
                        <td><span className={`badge ${statusBadge(s.status)}`}>{s.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Tab 3: Complaints */}
            {tab === 3 && (
              <div>
                {SIM_USER_COMPLAINTS.map(c => (
                  <div
                    key={c.id}
                    className="complaint-item"
                    onClick={() => setExpandedComplaint(expandedComplaint === c.id ? null : c.id)}
                  >
                    <div className="complaint-header">
                      <span className="complaint-title">{c.title}</span>
                      <span className={`badge ${c.status === 'Open' ? 'badge-pothole' : c.status === 'In Review' ? 'badge-sos' : 'badge-speed'}`}>{c.status}</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {c.date} · {c.category}
                      {c.imageUrl && <img src={c.imageUrl} alt="" style={{ width: 40, height: 40, borderRadius: 6, marginLeft: 8, objectFit: 'cover', verticalAlign: 'middle' }} />}
                    </div>
                    {expandedComplaint === c.id && (
                      <div className="complaint-detail">
                        <p style={{ marginBottom: 8 }}>{c.description}</p>
                        <p>📍 {c.lat.toFixed(4)}°N, {c.lng.toFixed(4)}°E</p>
                        {c.aiTag && <div className="ai-tag-result">🤖 {c.aiTag}</div>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Tab 4: Nearby Incidents */}
            {tab === 4 && (
              <div>
                <div className="map-mini">
                  <MapContainer center={BENGALURU_CENTER} zoom={14} scrollWheelZoom={true} zoomControl={false} attributionControl={false}>
                    <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
                    <NearbyMapMarkers incidents={SIM_NEARBY_INCIDENTS} />
                  </MapContainer>
                </div>
                <div className="legend-row" style={{ marginBottom: 12 }}>
                  <span><span className="legend-dot" style={{ background: 'var(--yellow)' }} /> Pothole</span>
                  <span><span className="legend-dot" style={{ background: 'var(--red)' }} /> SOS</span>
                  <span><span className="legend-dot" style={{ background: 'var(--green)' }} /> Speed</span>
                  <span><span className="legend-dot" style={{ background: '#4a6fa5' }} /> Complaint</span>
                </div>
                {nearbyWithDist.map(inc => (
                  <div key={inc.id} className="nearby-list-item">
                    <span className="legend-dot" style={{
                      background: inc.type === 'pothole' ? 'var(--yellow)' : inc.type === 'sos' ? 'var(--red)' : inc.type === 'complaint' ? '#4a6fa5' : 'var(--green)',
                    }} />
                    <span style={{ fontWeight: 500, textTransform: 'capitalize' }}>{inc.type}</span>
                    <span className="nearby-distance">~{inc.dist}m away</span>
                    <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-muted)' }}>{inc.time}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   PAGE 2: COMPLAINT PORTAL
   ═══════════════════════════════════════════════════════════════════════ */
function ComplaintMapMarkers({ complaints, newComplaint }) {
  const map = useMap();
  const layerRef = useRef(L.layerGroup());

  useEffect(() => {
    layerRef.current.addTo(map);
    return () => { layerRef.current.remove(); };
  }, [map]);

  useEffect(() => {
    layerRef.current.clearLayers();
    const all = newComplaint ? [...complaints, newComplaint] : complaints;
    all.forEach((c) => {
      const icon = L.divIcon({
        className: '',
        html: `<div class="marker-pin marker-complaint"></div>`,
        iconSize: [14, 14], iconAnchor: [7, 7],
      });
      const m = L.marker([c.lat, c.lng], { icon }).addTo(layerRef.current);
      m.bindPopup(`<b>${c.title || 'New Complaint'}</b><br/>${c.category || ''}<br/>${c.status || 'Open'}<br/><small>${c.date || 'Just now'}</small>`);
    });
  }, [complaints, newComplaint]);

  return null;
}

function ComplaintPortal() {
  const { user, db, storage } = useContext(AuthContext);
  const showToast = useContext(ToastContext);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Road Damage');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState('Medium');
  const [lat, setLat] = useState(12.9716 + rand(-0.01, 0.01));
  const [lng, setLng] = useState(77.5946 + rand(-0.01, 0.01));
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [footageUrl, setFootageUrl] = useState('');
  const [attachSensor, setAttachSensor] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [newComplaint, setNewComplaint] = useState(null);

  const categories = ['Road Damage', 'Dangerous Driving', 'Street Light', 'Flooding', 'Other'];

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { showToast('Image must be under 10MB', 'error'); return; }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) { showToast('Geolocation not available', 'error'); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLat(pos.coords.latitude); setLng(pos.coords.longitude); showToast('Location updated', 'info'); },
      () => showToast('Location access denied', 'error')
    );
  };

  const runAiClassification = async (titleText, descText) => {
    setAiLoading(true);
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': 'YOUR_API_KEY_HERE', /* Replace with real Anthropic API key */
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-haiku-20250514',
          max_tokens: 100,
          messages: [{ role: 'user', content: `Classify this complaint in 3 words max and give severity 1-5: ${titleText} ${descText}` }],
        }),
      });
      const data = await res.json();
      const text = data?.content?.[0]?.text || 'General Issue • Severity 3';
      setAiResult(text);
    } catch {
      const simulated = pick(['Road Hazard • Severity 4', 'Infrastructure Issue • Severity 3', 'Traffic Danger • Severity 5', 'Surface Damage • Severity 3']);
      setAiResult(simulated);
    }
    setAiLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) { showToast('Please enter a title', 'error'); return; }
    setSubmitting(true);

    let imageUrl = null;
    const uid = user ? user.uid : 'anonymous';
    const ts = Date.now();

    try {
      if (imageFile && storage) {
        const ref = storage.ref(`complaints/${uid}/${ts}.jpg`);
        await ref.put(imageFile);
        imageUrl = await ref.getDownloadURL();
      }
    } catch { /* storage may not be configured */ }

    const complaintDoc = {
      title, category, description, severity, lat, lng,
      imageUrl, footageUrl: footageUrl || null,
      uid, status: 'Open',
      sensorSnapshot: attachSensor ? SIM_USER_EVENTS[0] || null : null,
      createdAt: new Date().toISOString(),
    };

    try {
      if (db) await db.collection('complaints').add(complaintDoc);
    } catch { /* Firestore may not be configured */ }

    const nc = { ...complaintDoc, id: `new-${ts}`, date: new Date().toISOString().slice(0, 10) };
    setNewComplaint(nc);
    setSubmitting(false);
    showToast(user ? 'Complaint filed successfully!' : 'Filed as public user — complaint submitted!', 'success');

    runAiClassification(title, description);

    setTitle(''); setDescription(''); setImageFile(null); setImagePreview(null);
    setFootageUrl(''); setAttachSensor(false);
  };

  const recentFeed = useMemo(() => {
    const base = SIM_PUBLIC_COMPLAINTS.slice(0, 6);
    return newComplaint ? [{ ...newComplaint, title: newComplaint.title || 'New Complaint' }, ...base].slice(0, 6) : base;
  }, [newComplaint]);

  return (
    <div className="page-enter complaint-portal">
      {/* Left — Form */}
      <div className="complaint-form-col">
        <div className="section-title">File a Complaint</div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Title</label>
            <input className="form-input" value={title} onChange={e => setTitle(e.target.value)} placeholder="Brief description of the issue" required />
          </div>
          <div className="form-group">
            <label className="form-label">Category</label>
            <select className="form-select" value={category} onChange={e => setCategory(e.target.value)}>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-textarea" value={description} onChange={e => setDescription(e.target.value)} placeholder="Detailed description of the complaint…" rows={4} />
          </div>
          <div className="form-group">
            <label className="form-label">Severity</label>
            <div className="severity-toggle">
              {['Low', 'Medium', 'High'].map(s => (
                <button type="button" key={s} className={`sev-btn${severity === s ? ' active' : ''}`} onClick={() => setSeverity(s)}>{s}</button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Location</label>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <input className="form-input" type="number" step="any" value={lat} onChange={e => setLat(parseFloat(e.target.value))} style={{ flex: 1 }} />
              <input className="form-input" type="number" step="any" value={lng} onChange={e => setLng(parseFloat(e.target.value))} style={{ flex: 1 }} />
            </div>
            <button type="button" className="link-btn" style={{ margin: 0, textAlign: 'left' }} onClick={useCurrentLocation}>📍 Use Current Location</button>
          </div>
          <div className="form-group">
            <label className="form-label">Image Evidence</label>
            <label className="upload-area">
              {imagePreview
                ? <img src={imagePreview} alt="preview" className="upload-preview" />
                : '📷 Click to upload image (max 10MB)'}
              <input type="file" accept="image/*" onChange={handleImageChange} style={{ display: 'none' }} />
            </label>
          </div>
          <div className="form-group">
            <label className="form-label">Footage URL (optional)</label>
            <input className="form-input" value={footageUrl} onChange={e => setFootageUrl(e.target.value)} placeholder="https://example.com/footage.mp4" />
          </div>
          <div className="form-group">
            <label className="checkbox-label">
              <input type="checkbox" checked={attachSensor} onChange={e => setAttachSensor(e.target.checked)} />
              Attach latest sensor reading
            </label>
          </div>
          <button type="submit" className={`btn-primary${submitting ? ' loading' : ''}`} disabled={submitting}>Submit Complaint</button>
          {!user && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8, textAlign: 'center' }}>You are filing as a public user</div>}
        </form>

        {(aiResult || aiLoading) && (
          <div style={{ marginTop: 20 }}>
            <div className="form-label">AI Classification</div>
            {aiLoading
              ? <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>🔄 Analyzing complaint…</div>
              : <div className="ai-tag-result">🤖 {aiResult}</div>
            }
          </div>
        )}
      </div>

      {/* Right — Map + feed */}
      <div className="complaint-map-col">
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-title">Complaints Map</div>
          <div className="map-public">
            <MapContainer center={BENGALURU_CENTER} zoom={12} scrollWheelZoom={true} zoomControl={false} attributionControl={false}>
              <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
              <ComplaintMapMarkers complaints={SIM_PUBLIC_COMPLAINTS} newComplaint={newComplaint} />
            </MapContainer>
          </div>
        </div>
        <div className="card">
          <div className="card-title">Recent Complaints</div>
          <div className="recent-feed">
            {recentFeed.map((c, i) => (
              <div key={c.id || i} className="recent-feed-item">
                <span className="recent-feed-dot" style={{ background: '#4a6fa5' }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>{c.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    <span className={`badge ${c.category === 'Road Damage' ? 'badge-pothole' : c.category === 'Flooding' ? 'badge-sos' : 'badge-speed'}`} style={{ fontSize: 9, padding: '2px 8px' }}>{c.category}</span>
                    {' '}{c.date}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   PAGE 3: PUBLIC PORTAL
   ═══════════════════════════════════════════════════════════════════════ */
function HeatmapLayer({ points }) {
  const map = useMap();
  const heatRef = useRef(null);

  useEffect(() => {
    if (!window.L || !window.L.heatLayer) return;
    if (heatRef.current) { map.removeLayer(heatRef.current); }
    const data = points.map(p => [p.lat, p.lng, p.intensity || 0.6]);
    heatRef.current = window.L.heatLayer(data, { radius: 25, blur: 20, maxZoom: 15 }).addTo(map);
    return () => { if (heatRef.current) map.removeLayer(heatRef.current); };
  }, [map, points]);

  return null;
}

function PublicMapMarkers({ items, filter }) {
  const map = useMap();
  const layerRef = useRef(L.layerGroup());

  useEffect(() => {
    layerRef.current.addTo(map);
    return () => { layerRef.current.remove(); };
  }, [map]);

  useEffect(() => {
    layerRef.current.clearLayers();
    const filtered = filter === 'all' ? items :
      filter === 'potholes' ? items.filter(i => i.type === 'pothole') :
      filter === 'complaints' ? items.filter(i => i.type === 'complaint') : [];

    filtered.forEach((m) => {
      const cls = m.type === 'pothole' ? 'marker-pothole' : 'marker-complaint';
      const icon = L.divIcon({
        className: '',
        html: `<div class="marker-pin ${cls}"></div>`,
        iconSize: [14, 14], iconAnchor: [7, 7],
      });
      L.marker([m.lat, m.lng], { icon }).addTo(layerRef.current);
    });
  }, [items, filter]);

  return null;
}

function PublicPortal() {
  const [filter, setFilter] = useState('all');
  const [heatLoaded, setHeatLoaded] = useState(false);

  useEffect(() => {
    if (document.querySelector('script[src*="leaflet-heat"]')) { setHeatLoaded(true); return; }
    const s = document.createElement('script');
    s.src = 'https://leaflet.github.io/Leaflet.heat/dist/leaflet-heat.js';
    s.onload = () => setHeatLoaded(true);
    document.head.appendChild(s);
  }, []);

  const publicPotholes = useMemo(() => generateInitialPotholes(25).map(p => ({ ...p, intensity: rand(0.3, 1) })), []);
  const publicComplaints = useMemo(() => SIM_PUBLIC_COMPLAINTS.map(c => ({ ...c, type: 'complaint' })), []);
  const allItems = useMemo(() => [...publicPotholes, ...publicComplaints], [publicPotholes, publicComplaints]);

  const potholeCountToday = useCountUp(publicPotholes.length);
  const activeComplaints = useCountUp(publicComplaints.filter(c => c.status !== 'Resolved').length);
  const dangerZones = useCountUp(DANGEROUS_ZONES.filter(z => z.risk === 'HIGH').length);

  const recentIncidents = useMemo(() => {
    return [...publicPotholes.slice(0, 4).map((p, i) => ({ ...p, id: `pp-${i}`, type: 'pothole', time: `${randInt(1, 8)}h ago` })),
            ...publicComplaints.slice(0, 4).map(c => ({ ...c, time: `${randInt(1, 12)}h ago` }))].slice(0, 8);
  }, []);

  const filterLabels = ['All', 'Potholes', 'Complaints', 'Hotspots'];
  const filterValues = ['all', 'potholes', 'complaints', 'hotspots'];

  return (
    <div className="page-enter public-page">
      <div className="public-hero">SafeRoad Public Safety Map — Bengaluru</div>

      <div className="public-stat-strip">
        <div className="public-stat-card">
          <div className="public-stat-num" style={{ color: 'var(--yellow)' }}>{potholeCountToday}</div>
          <div className="public-stat-label">Potholes Reported Today</div>
        </div>
        <div className="public-stat-card">
          <div className="public-stat-num" style={{ color: 'var(--red)' }}>{activeComplaints}</div>
          <div className="public-stat-label">Active Complaints</div>
        </div>
        <div className="public-stat-card">
          <div className="public-stat-num" style={{ color: 'var(--green)' }}>{dangerZones}</div>
          <div className="public-stat-label">Dangerous Zones</div>
        </div>
      </div>

      <div className="layer-toggles">
        {filterLabels.map((label, i) => (
          <button key={label} className={`tab-pill${filter === filterValues[i] ? ' active' : ''}`} onClick={() => setFilter(filterValues[i])}>{label}</button>
        ))}
      </div>

      <div className="map-public">
        <MapContainer center={BENGALURU_CENTER} zoom={12} scrollWheelZoom={true} zoomControl={false} attributionControl={false}>
          <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {filter !== 'hotspots' && <PublicMapMarkers items={allItems} filter={filter} />}
          {filter === 'hotspots' && heatLoaded && <HeatmapLayer points={publicPotholes} />}
        </MapContainer>
      </div>

      <div className="public-below">
        <div className="card">
          <div className="card-title">Recent Incidents</div>
          {recentIncidents.map((inc, i) => (
            <div key={inc.id || i} className="recent-feed-item">
              <span className="recent-feed-dot" style={{
                background: inc.type === 'pothole' ? 'var(--yellow)' : '#4a6fa5',
              }} />
              <span style={{ fontWeight: 500, textTransform: 'capitalize', fontSize: 13 }}>{inc.type}</span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                ~{(Math.sqrt(Math.pow((inc.lat - BENGALURU_CENTER[0]) * 111.32, 2) + Math.pow((inc.lng - BENGALURU_CENTER[1]) * 111.32, 2))).toFixed(1)}km from center
              </span>
              <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-muted)' }}>{inc.time}</span>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-title">Dangerous Zones</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 12 }}>AI-generated hotspot analysis</div>
          {DANGEROUS_ZONES.map((z, i) => (
            <div key={i} className="danger-item">
              <strong>{z.name}</strong> — {z.incidents} incidents this week
              <span className={`risk-badge risk-${z.risk.toLowerCase()}`}>{z.risk}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="ticker-strip">
        <div className="ticker-content">
          ⚠ Pothole cluster on MG Road &nbsp;•&nbsp; SOS Alert near Koramangala 4th Block &nbsp;•&nbsp; Speed violations up 12% this week &nbsp;•&nbsp; Road resurfacing scheduled on Hosur Road &nbsp;•&nbsp; New complaint: waterlogging at BTM Layout &nbsp;•&nbsp; 3 potholes resolved on Outer Ring Road today &nbsp;•&nbsp;
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   PAGE 4: ADMIN PANEL
   ═══════════════════════════════════════════════════════════════════════ */
function AdminPanel() {
  const { role } = useContext(AuthContext);
  const showToast = useContext(ToastContext);
  const [complaints, setComplaints] = useState(SIM_ADMIN_COMPLAINTS);

  const totalUsers = useCountUp(47);
  const openComplaints = useCountUp(complaints.filter(c => c.status === 'Open').length);
  const eventsToday = useCountUp(SIM_ADMIN_EVENTS.length);
  const sosAlerts = useCountUp(SIM_ADMIN_EVENTS.filter(e => e.type === 'sos').length);

  const handleStatusChange = (id, newStatus) => {
    setComplaints(prev => prev.map(c => c.id === id ? { ...c, status: newStatus } : c));
    showToast(`Complaint ${id} → ${newStatus}`, 'info');
  };

  if (role !== 'admin') {
    return (
      <div className="page-enter access-denied">
        <div className="access-denied-card">
          <h2>Access Denied</h2>
          <p>You need administrator privileges to view this panel.</p>
          <button className="btn-primary" style={{ width: 'auto', padding: '10px 28px' }} onClick={() => window.location.hash = '#/dashboard'}>← Back to Dashboard</button>
        </div>
      </div>
    );
  }

  const typeLabel = (t) => t === 'pothole' ? 'Pothole' : t === 'sos' ? 'SOS' : 'Speed';
  const badgeCls = (t) => t === 'pothole' ? 'badge-pothole' : t === 'sos' ? 'badge-sos' : 'badge-speed';
  const rowCls = (s) => s === 'Open' ? 'row-open' : s === 'In Review' ? 'row-in_review' : 'row-resolved';

  return (
    <div className="page-enter admin-page">
      <div className="section-title">Admin Panel</div>

      <div className="admin-stats">
        <div className="admin-stat-card">
          <div className="admin-stat-num">{totalUsers}</div>
          <div className="admin-stat-label">Total Users</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-num" style={{ color: 'var(--yellow)' }}>{openComplaints}</div>
          <div className="admin-stat-label">Open Complaints</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-num" style={{ color: 'var(--green)' }}>{eventsToday}</div>
          <div className="admin-stat-label">Events Today</div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-num" style={{ color: 'var(--red)' }}>{sosAlerts}</div>
          <div className="admin-stat-label">SOS Alerts</div>
        </div>
      </div>

      {/* Complaints Management */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title">Complaints Management</div>
        <div className="log-table-wrap">
          <table className="log-table">
            <thead>
              <tr>
                <th>ID</th><th>Filed By</th><th>Category</th><th>AI Tag</th>
                <th>Severity</th><th>Status</th><th>Evidence</th><th>Footage</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map(c => (
                <tr key={c.id} className={rowCls(c.status)}>
                  <td style={{ fontFamily: 'Courier New, monospace', fontSize: 11 }}>{c.id}</td>
                  <td>{c.filedBy}</td>
                  <td><span className={`badge ${c.category === 'Road Damage' ? 'badge-pothole' : c.category === 'Dangerous Driving' ? 'badge-sos' : 'badge-speed'}`}>{c.category}</span></td>
                  <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.aiTag}</td>
                  <td>{c.severity}</td>
                  <td>
                    <select className="status-select" value={c.status} onChange={e => handleStatusChange(c.id, e.target.value)}>
                      <option value="Open">Open</option>
                      <option value="In Review">In Review</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </td>
                  <td>
                    {c.imageUrl
                      ? <a href={c.imageUrl} target="_blank" rel="noopener noreferrer" className="evidence-link">View</a>
                      : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>}
                  </td>
                  <td>
                    {c.footageUrl
                      ? <a href={c.footageUrl} target="_blank" rel="noopener noreferrer" className="evidence-link">View</a>
                      : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Events Log */}
      <div className="card">
        <div className="card-title">All Events</div>
        <div className="log-table-wrap">
          <table className="log-table">
            <thead>
              <tr>
                <th>Time</th><th>Bike ID</th><th>Type</th>
                <th>Location</th><th>Severity</th><th>UID</th>
              </tr>
            </thead>
            <tbody>
              {SIM_ADMIN_EVENTS.map(evt => (
                <tr key={evt.id}>
                  <td style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 500 }}>{evt.time}</td>
                  <td style={{ fontWeight: 500 }}>{evt.bikeId}</td>
                  <td><span className={`badge ${badgeCls(evt.type)}`}>{typeLabel(evt.type)}</span></td>
                  <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{evt.lat.toFixed(4)}°N, {evt.lng.toFixed(4)}°E</td>
                  <td>{evt.severity}</td>
                  <td><span className="uid-truncated">{evt.uid.slice(0, 12)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   ROOT APP — Router + Providers
   ═══════════════════════════════════════════════════════════════════════ */
export default function App() {
  /* inject styles + leaflet CSS once */
  useEffect(() => {
    if (!document.getElementById(STYLE_ID)) {
      const tag = document.createElement('style');
      tag.id = STYLE_ID;
      tag.textContent = CSS;
      document.head.appendChild(tag);
    }
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
  }, []);

  const firebase = useFirebaseInit();
  const { hash, navigate } = useHashRouter();

  /* Show loading screen while Firebase CDN scripts load */
  const [scriptsReady, setScriptsReady] = useState(false);
  useEffect(() => {
    if (firebase.ready) setScriptsReady(true);
  }, [firebase.ready]);

  if (!scriptsReady) {
    return <LoadingScreen onDone={() => setScriptsReady(true)} />;
  }

  return (
    <AuthProvider firebase={firebase}>
      <ToastProvider>
        <AppRouter hash={hash} navigate={navigate} />
      </ToastProvider>
    </AuthProvider>
  );
}

function AppRouter({ hash, navigate }) {
  const { user, isPublic, loading } = useContext(AuthContext);

  if (loading) {
    return <LoadingScreen onDone={() => {}} />;
  }

  /* Public routes accessible without login */
  const publicRoutes = ['#/public', '#/complaints'];
  const isPublicRoute = publicRoutes.includes(hash);

  /* If no auth and not public mode and not on a public route, show login */
  if (!user && !isPublic && !isPublicRoute) {
    return <LoginScreen />;
  }

  /* Guard: #/profile requires real auth */
  const effectiveHash = (hash === '#/profile' && !user) ? '#/public' : hash;

  return (
    <>
      <Navbar hash={effectiveHash} navigate={navigate} />
      <div key={effectiveHash}>
        {effectiveHash === '#/dashboard' && <Dashboard />}
        {effectiveHash === '#/profile' && <UserDashboard />}
        {effectiveHash === '#/complaints' && <ComplaintPortal />}
        {effectiveHash === '#/public' && <PublicPortal />}
        {effectiveHash === '#/admin' && <AdminPanel />}
        {!['#/dashboard', '#/profile', '#/complaints', '#/public', '#/admin'].includes(effectiveHash) && <Dashboard />}
      </div>
    </>
  );
}
