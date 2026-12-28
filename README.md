# Nosso Mural ❤️

Álbum de fotos de casal (Mural Principal, Mural 360° e Barraca do Beijo) convertido do HTML original em site completo com **banco de dados**, **login** e **upload de fotos**.

Funciona em dois modos com o mesmo código:
- **Local:** Node.js 22.5+ + SQLite embutido (`node server.js`), sem dependências
- **Publicado:** GitHub Pages + Supabase (Postgres + Storage), grátis e 24/7

---

## Publicar no GitHub (modo recomendado)

### 1. Criar o banco no Supabase
1. Crie uma conta e um projeto em [supabase.com/dashboard](https://supabase.com/dashboard) (plano Free)
2. Abra **SQL Editor → New query**, cole o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**
   - Isso cria os usuários `pesujo` e `babao` (senha `251126`, guardada só como hash), a tabela `photos`, o bucket `mural` e as políticas de acesso
3. Em **Project Settings → API**, copie **Project URL** e **anon public key**
4. Cole os dois valores em [`public/config.js`](public/config.js):
   ```js
   window.muralConfig = {
     SUPABASE_URL: 'https://xxxx.supabase.co',
     SUPABASE_ANON_KEY: 'eyJhbGciOi...',
     BUCKET: 'mural'
   };
   ```

### 2. Subir para o GitHub
```bash
git init
git add .
git commit -m "Nosso Mural"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/nosso-mural.git
git push -u origin main
```
No repositório: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
O workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) publica os arquivos do site (`index.html`, `api.js`, `config.js`, `img/`) automaticamente a cada push. Pronto: `https://SEU-USUARIO.github.io/morhwww/`.

> Dica: se o repositório for **público**, a anon key fica visível no `config.js` — por isso a senha **não** fica no código, ela é validada no banco pela função `mural_login`. Ainda assim, para mais privacidade use repositório privado ou troque a senha no Supabase.


### Trocar a senha depois
No SQL Editor do Supabase:
```sql
update public.mural_users
set pass_hash = encode(digest('SUA_NOVA_SENHA', 'sha256'), 'hex');
```

---

## Rodar local (SQLite)

Sem `npm install` — só Node.js 22.5+:
- Windows: dois cliques em `iniciar.bat`
- Ou: `node server.js` → `http://localhost:3000`

Deixe `SUPABASE_URL` e `SUPABASE_ANON_KEY` vazios em `public/config.js` para usar o servidor local.

Dados locais: `data/mural.sqlite` (tabelas `photos`, `sessions`) e `uploads/*.jpg`.

## Estrutura

```
public/
  index.html      site + interface dos 3 murais
  config.js       chaves do Supabase (vazio = modo local)
  api.js          adaptador Supabase / servidor local
  img/*           imagens decorativas extraídas do HTML original
server.js         servidor Node + SQLite (modo local)
supabase/schema.sql  criação do banco no Supabase
.github/workflows/deploy.yml  deploy automático no GitHub Pages
scripts/prepare.js  reimporta o HTML original (se ele mudar)
```

## API local

| Método | Rota | Descrição |
|---|---|---|
| POST | `/api/login` | `{user, pass}` → cookie de sessão |
| POST | `/api/logout` | encerra sessão |
| GET | `/api/me` | usuário logado |
| GET | `/api/photos` | todas as fotos |
| POST | `/api/photos?tab=principal\|giro\|beijo` | corpo = JPEG bruto |
| DELETE | `/api/photos/:id` | apaga do banco e do disco |
