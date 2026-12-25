// Camada de dados: Supabase de verdade, ou modo demonstração (localStorage).
import { SUPABASE_URL, SUPABASE_KEY } from './config.js?v=8';
import { PESSOAS_SEED, METAS_SEED, PREMIOS_SEED } from './seed.js?v=8';
import { hojeISO, addDias, diaSemana } from './pontuacao.js?v=8';

export const DEMO = !SUPABASE_URL || !SUPABASE_KEY;

let sb = null;
async function cliente() {
  if (!sb) {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm');
    sb = createClient(SUPABASE_URL, SUPABASE_KEY);
  }
  return sb;
}
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

// Os dados passam pela função "api" do Supabase (a API REST do projeto fica desligada)
let euCache = null;
async function chamar(acao, extra = {}) {
  const c = await cliente();
  const { data } = await c.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Faça login de novo');
  const r = await fetch(`${SUPABASE_URL}/functions/v1/api`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, apikey: SUPABASE_KEY },
    body: JSON.stringify({ acao, ...extra }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || `erro ${r.status}`);
  return j;
}

// ---------------- modo demonstração ----------------
const CHAVE_DEMO = 'metas2027-demo-v1';
const HOJE_DEMO = '2027-01-20';
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));

const CONTAS_DEMO = () => [];
function gerarDemo() {
  const metas = METAS_SEED.map((m) => ({ alvo: 1, direcao: 'baixar', checklist: false, ativa: true, ...m, id: uid() }));
  const registros = [];
  const add = (titulo, dono, data, extra = {}) => {
    const m = metas.find((x) => x.titulo === titulo && x.dono === dono);
    if (m) registros.push({ id: uid(), meta_id: m.id, pessoa_id: dono === 'casal' ? 'luisa' : dono, data, quantidade: 1, origem: 'app', ...extra });
  };
  // gerador determinístico para o exemplo ficar sempre igual
  let s = 7; const sorte = (p) => ((s = (s * 9301 + 49297) % 233280) / 233280) < p;
  for (let d = '2027-01-01'; d < HOJE_DEMO; d = addDias(d, 1)) {
    const dw = diaSemana(d);
    for (const p of ['otavio', 'luisa']) {
      if (sorte(0.9)) add('Leitura bíblica pessoal', p, d);
      if (sorte(0.8)) add('Orar 2x no dia (manhã e noite)', p, d);
      if ([1, 3, 5].includes(dw) && sorte(0.85)) add('Academia', p, d);
      if (dw === 2 && sorte(0.9)) add('Carta de terça', p, d);
    }
    if (dw === 0 && sorte(0.9)) { add('Aeróbico de domingo', 'luisa', d); add('Aeróbico de domingo com a Luísa', 'otavio', d); }
    if ([1, 2, 4].includes(dw) && sorte(0.8)) add('Jiu-jitsu', 'otavio', d);
    if (sorte(0.97)) add('Dia sem doce', 'luisa', d);
    if (sorte(0.8)) add('Dia na dieta (creatina + whey)', 'otavio', d);
    if (dw === 4 && sorte(0.9)) add('Reunião do casamento', 'casal', d);
    if (dw === 5 && sorte(0.7)) add('Ano bíblico em dia', 'casal', d);
  }
  add('Livro do mês', 'luisa', '2027-01-17');
  add('Prospecção porta a porta', 'otavio', '2027-01-07');
  add('Prospecção porta a porta', 'otavio', '2027-01-14');
  add('Cliente novo fechado', 'otavio', '2027-01-15');
  add('Orçamento total definido', 'casal', '2027-01-09');
  add('Buffet', 'casal', '2027-01-16');
  return {
    pessoas: PESSOAS_SEED.map((p) => ({ ...p, whatsapp_ids: [] })),
    metas, registros, bonus: [],
    fornecedores: [], pagamentos: [], convidados: [], ajustes: [],
    contas: CONTAS_DEMO(),
    premios: PREMIOS_SEED.map((p) => ({ id: uid(), secreto: false, ...p })),
  };
}
function lerDemo() {
  try {
    const j = localStorage.getItem(CHAVE_DEMO);
    if (j) { const d = JSON.parse(j); for (const k of ['fornecedores', 'pagamentos', 'convidados', 'ajustes', 'contas']) d[k] ||= [];
      if (!d.contas.length) d.contas = CONTAS_DEMO(); return d; }
  } catch { /* sem armazenamento */ }
  const d = gerarDemo(); salvarDemo(d); return d;
}
let memoria = null;
function salvarDemo(d) { memoria = d; try { localStorage.setItem(CHAVE_DEMO, JSON.stringify(d)); } catch { /* ok */ } }
const demo = () => (memoria ||= lerDemo());

// ---------------- API usada pelo app ----------------
export const api = {
  hoje: () => (DEMO ? HOJE_DEMO : hojeISO()),

  async sessao() {
    if (DEMO) return { email: 'demonstração' };
    const { data } = await (await cliente()).auth.getSession();
    return data.session?.user ?? null;
  },
  async entrar(email, senha) { ok(await (await cliente()).auth.signInWithPassword({ email, password: senha })); },
  async criarConta(email, senha) {
    const r = ok(await (await cliente()).auth.signUp({ email, password: senha, options: { emailRedirectTo: location.href.split('#')[0] } }));
    return !!r.session; // false = precisa confirmar o e-mail
  },
  async sair() { if (DEMO) { localStorage.removeItem(CHAVE_DEMO); memoria = null; location.reload(); return; } await (await cliente()).auth.signOut(); },

  async carregar() {
    if (DEMO) { const d = demo(); return { ...d, registros: [...d.registros], metas: [...d.metas] }; }
    const j = await chamar('carregar');
    euCache = j.eu;
    return { pessoas: j.pessoas, metas: j.metas, registros: j.registros, bonus: j.bonus, premios: j.premios,
      fornecedores: j.fornecedores || [], pagamentos: j.pagamentos || [], convidados: j.convidados || [], ajustes: j.ajustes || [], contas: j.contas || [] };
  },
  async quemSou() { return DEMO ? null : euCache; },
  async vincular(id) { await chamar('vincular', { id }); },
  async codigoSenha() { return chamar('codigo_senha'); },
  async trocarSenha(senha) { ok(await (await cliente()).auth.updateUser({ password: senha })); },
  async redefinirSenha(dados) {
    const r = await fetch(`${SUPABASE_URL}/functions/v1/api?redefinir=1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY },
      body: JSON.stringify(dados),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || `erro ${r.status}`);
  },
  async cadastrar(dados) {
    const r = await fetch(`${SUPABASE_URL}/functions/v1/api?cadastro=1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY },
      body: JSON.stringify(dados),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || `erro ${r.status}`);
  },

  async inserir(tabela, linha) {
    if (DEMO) { const d = demo(); tabela = tabela === 'contas_fixas' ? 'contas' : tabela; const n = { id: uid(), ...linha }; d[tabela] = [...d[tabela], n]; salvarDemo(d); return n; }
    return chamar('inserir', { tabela, linha });
  },
  async atualizar(tabela, id, campos) {
    if (DEMO) { const d = demo(); tabela = tabela === 'contas_fixas' ? 'contas' : tabela; d[tabela] = d[tabela].map((x) => (x.id === id ? { ...x, ...campos } : x)); salvarDemo(d); return; }
    await chamar('atualizar', { tabela, id, campos });
  },
  async apagar(tabela, id) {
    if (DEMO) { const d = demo(); tabela = tabela === 'contas_fixas' ? 'contas' : tabela; d[tabela] = d[tabela].filter((x) => x.id !== id); salvarDemo(d); return; }
    await chamar('apagar', { tabela, id });
  },

  /** Recarrega quando o app volta para a tela e a cada 2 minutos (pega o que o outro ou o bot marcou). */
  async aoMudar(cb) {
    if (DEMO) return;
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') cb(); });
    setInterval(() => { if (document.visibilityState === 'visible') cb(); }, 120000);
  },
};
