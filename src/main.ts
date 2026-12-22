const q = new URLSearchParams(location.search);
if (q.has('view')) import('./view').then((m) => m.view(q));
