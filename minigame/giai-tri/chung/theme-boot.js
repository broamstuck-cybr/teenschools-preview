(() => {
    const root = document.documentElement;
    const now = new Date();
    const hour = now.getHours();
    const periodStart = new Date(now);
    periodStart.setHours(hour >= 18 ? 18 : (hour >= 6 ? 6 : -6), 0, 0, 0);
    let theme = hour >= 6 && hour < 18 ? 'light' : 'dark';
    try {
        const saved = localStorage.getItem('goi.giao-dien');
        const at = Number(localStorage.getItem('goi.giao-dien.at')) || 0;
        if ((saved === 'light' || saved === 'dark') && at >= periodStart.getTime() && at <= now.getTime() + 60000) theme = saved;
    } catch (error) {
    }
    root.setAttribute('data-theme-clock', '');
    if (theme === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
})();
