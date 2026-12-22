import { ui } from './ui/ui';
const q = new URLSearchParams(location.search), app = document.getElementById('app')!;
if (q.has('view')) import('./view'); else if (q.has('lab')) import('./lab').then((m) => m.lab(app)); void ui;
