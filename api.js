/* Camada de dados: Supabase (GitHub Pages) ou servidor local Node + SQLite. */
(function () {
  const C = window.muralConfig || {};
  const SB = (C.SUPABASE_URL || '').replace(/\/+$/, '');
  const KEY = C.SUPABASE_ANON_KEY || '';
  const BUCKET = C.BUCKET || 'mural';
  const useSB = !!(SB && KEY);
  const sbHeaders = (extra) => ({
    apikey: KEY,
    Authorization: 'Bearer ' + KEY,
    ...extra
  });
  const rand = () => Date.now() + '-' + Math.random().toString(36).slice(2, 10);

  async function json(r) {
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || j.message || 'Erro no servidor.'), { status: r.status });
    return j;
  }

  window.muralApi = {
    mode: useSB ? 'supabase' : 'local',

    photoUrl(d) {
      return useSB
        ? `${SB}/storage/v1/object/public/${BUCKET}/${encodeURIComponent(d.asset)}`
        : '/uploads/' + d.asset;
    },

    async login(user, pass) {
      if (useSB) {
        const r = await fetch(`${SB}/rest/v1/rpc/mural_login`, {
          method: 'POST',
          headers: sbHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ u: user, p: pass })
        });
        const name = await json(r);
        return typeof name === 'string' && name ? { user: name } : null;
      }
      const r = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user, pass })
      });
      if (r.status === 401) return null;
      return json(r);
    },

    async me() {
      if (useSB) {
        const user = sessionStorage.getItem('mural_user');
        return user ? { user } : null;
      }
      const r = await fetch('/api/me');
      return r.ok ? json(r) : null;
    },

    async logout() {
      if (useSB) {
        sessionStorage.removeItem('mural_user');
        return;
      }
      await fetch('/api/logout', { method: 'POST' });
    },

    async list() {
      if (useSB) {
        const r = await fetch(`${SB}/rest/v1/photos?select=id,tab,asset,at,caption,by&order=at.desc&limit=1000`, {
          headers: sbHeaders()
        });
        return await json(r);
      }
      const r = await fetch('/api/photos');
      return (await json(r)).photos || [];
    },

    async upload(tab, blob) {
      if (useSB) {
        const id = rand();
        const asset = id + '.jpg';
        const at = Date.now();
        const by = window.quem;
        const up = await fetch(`${SB}/storage/v1/object/${BUCKET}/${asset}`, {
          method: 'POST',
          headers: sbHeaders({ 'Content-Type': 'image/jpeg', 'x-upsert': 'false' }),
          body: blob
        });
        if (!up.ok) throw Object.assign(new Error('Falha ao enviar a imagem.'), { status: up.status });
        const r = await fetch(`${SB}/rest/v1/photos`, {
          method: 'POST',
          headers: sbHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
          body: JSON.stringify({ id, tab, asset, at, caption: '', by })
        });
        const rows = await json(r);
        return { photo: Array.isArray(rows) ? rows[0] : { id, tab, asset, at, caption: '', by } };
      }
      const r = await fetch('/api/photos?tab=' + encodeURIComponent(tab), {
        method: 'POST',
        headers: { 'Content-Type': 'image/jpeg' },
        body: blob
      });
      return json(r);
    },

    async remove(photo) {
      if (useSB) {
        const r = await fetch(`${SB}/rest/v1/photos?id=eq.${encodeURIComponent(photo.id)}`, {
          method: 'DELETE',
          headers: sbHeaders()
        });
        if (!r.ok) throw new Error('Falha ao apagar.');
        await fetch(`${SB}/storage/v1/object/${BUCKET}/${encodeURIComponent(photo.asset)}`, {
          method: 'DELETE',
          headers: sbHeaders()
        });
        return;
      }
      const r = await fetch('/api/photos/' + encodeURIComponent(photo.id), { method: 'DELETE' });
      return json(r);
    }
  };
})();
