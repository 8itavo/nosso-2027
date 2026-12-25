import * as P from './pontuacao.js?v=8';
import { api, DEMO } from './dados.js?v=8';
import { AREAS } from './seed.js?v=8';

const $app = document.getElementById('app');
const $modal = document.getElementById('modal');
const $aviso = document.getElementById('aviso');

const st = { casa: 'checklist', filtroConv: 'todos', buscaConv: '', conq: null, dados: null, eu: null, ver: 'otavio', aba: 'hoje', dia: null, per: 'semana', ref: null, filtro: 'otavio', ocupado: false };
const NOME = { otavio: 'Otávio', luisa: 'Luísa', casal: 'Casal' };
const EMO = { otavio: '👤', luisa: '👩', casal: '💑' };
const COR = { otavio: 'var(--otavio)', luisa: 'var(--luisa)', casal: 'var(--casal)' };
const ABAS = [['hoje', '🏠', 'Hoje'], ['placar', '🏆', 'Placar'], ['metas', '🎯', 'Metas'], ['casamento', '💍', 'Casamento'], ['premios', '🎁', 'Prêmios']];
const PERIODOS = [['semana', 'Semana'], ['mes', 'Mês'], ['trimestre', 'Trimestre'], ['semestre', 'Semestre'], ['ano', 'Ano']];
const FREQ = { diaria: 'Todo dia (ou dias escolhidos)', semanal: 'X vezes por semana', mensal: 'X vezes por mês', medida: 'Medida (peso etc.)', unica: 'Uma vez, com prazo' };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (n) => (Math.round(Number(n) * 10) / 10).toLocaleString('pt-BR');
const pctTxt = (v) => (v == null ? '—' : `${Math.round(v)}%`);
const larg = (a, b) => (b > 0 ? Math.min(100, (100 * a) / b) : 0);
const hoje = () => api.hoje();

function aviso(t) {
  $aviso.textContent = t; $aviso.hidden = false;
  clearTimeout(aviso.t); aviso.t = setTimeout(() => ($aviso.hidden = true), 2200);
}
function falhou(e) { console.error(e); aviso('Não deu certo: ' + (e.message || e)); }

// ======================= início =======================
async function iniciar() {
  try {
    const u = await api.sessao();
    if (!u) return telaEntrada();
    st.dados = await api.carregar();
    st.eu = DEMO ? 'otavio' : await api.quemSou(st.dados.pessoas);
    if (!st.eu) return telaEscolha();
    st.ver = st.eu; st.filtro = st.eu;
    st.dia = hoje(); st.ref = hoje();
    const h = location.hash.slice(1);
    if (ABAS.some(([id]) => id === h)) st.aba = h;
    desenhar();
    let t; api.aoMudar(() => { clearTimeout(t); t = setTimeout(async () => { st.dados = await api.carregar(); desenhar(); }, 500); });
  } catch (e) {
    $app.innerHTML = `<div class="entrada"><h1>Ops</h1><p>${esc(e.message || e)}</p><button class="botao" onclick="location.reload()">Tentar de novo</button></div>`;
  }
}

function telaEntrada(msg = '') {
  $app.innerHTML = `
    <div class="entrada">
      <img src="icon.svg" alt="">
      <h1>Nosso 2027</h1>
      <p>Metas, pontos e o caminho até o casamento 💍</p>
      <form id="form-entrar">
        <div class="campo"><label for="email">E-mail</label><input id="email" type="email" autocomplete="email" required></div>
        <div class="campo"><label for="senha">Senha</label><input id="senha" type="password" autocomplete="current-password" minlength="6" required></div>
        ${msg ? `<div class="erro">${esc(msg)}</div>` : ''}
        <button class="botao largo" type="submit">Entrar</button>
        <button class="botao sec largo" type="button" id="primeiro" style="margin-top:8px">Primeiro acesso</button>
        <button class="link" type="button" id="esqueci" style="display:block;margin:14px auto 0">Esqueci a senha</button>
      </form>
    </div>`;
  const f = document.getElementById('form-entrar');
  f.onsubmit = async (e) => {
    e.preventDefault();
    try { await api.entrar(f.email.value.trim(), f.senha.value); iniciar(); } catch (er) { telaEntrada('E-mail ou senha incorretos.'); }
  };
  document.getElementById('primeiro').onclick = () => telaCadastro();
  document.getElementById('esqueci').onclick = () => telaRedefinir();
}

function telaRedefinir(msg = '') {
  $app.innerHTML = `
    <div class="entrada">
      <h1>Nova senha</h1>
      <p>Peça pro seu amor abrir o app, tocar no menu <b>⋯</b> (lá em cima) e em <b>Gerar código de senha</b>. O código vale 30 minutos.</p>
      <form id="form-red">
        <div class="campo"><label for="r-email">Seu e-mail</label><input id="r-email" name="email" type="email" autocomplete="email" required></div>
        <div class="campo"><label for="r-cod">Código</label><input id="r-cod" name="codigo" required autocomplete="off" autocapitalize="characters"></div>
        <div class="campo"><label for="r-senha">Nova senha</label><input id="r-senha" name="senha" type="password" autocomplete="new-password" minlength="6" required></div>
        <div class="campo"><label for="r-senha2">Repita a senha</label><input id="r-senha2" name="senha2" type="password" autocomplete="new-password" minlength="6" required></div>
        ${msg ? `<div class="erro">${esc(msg)}</div>` : ''}
        <button class="botao largo" type="submit">Salvar e entrar</button>
        <button class="botao sec largo" type="button" id="voltar" style="margin-top:8px">Voltar</button>
      </form>
    </div>`;
  const f = document.getElementById('form-red');
  document.getElementById('voltar').onclick = () => telaEntrada();
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (f.senha.value !== f.senha2.value) return telaRedefinir('As senhas não são iguais.');
    const email = f.email.value.trim();
    try {
      await api.redefinirSenha({ email, codigo: f.codigo.value, senha: f.senha.value });
      await api.entrar(email, f.senha.value);
      iniciar();
    } catch (er) { telaRedefinir(er.message); }
  };
}

function telaCadastro(msg = '') {
  $app.innerHTML = `
    <div class="entrada">
      <h1>Primeiro acesso</h1>
      <p>Crie seu login com o código de convite.</p>
      <form id="form-cad">
        <div class="campo"><label for="c-cod">Código de convite</label><input id="c-cod" name="codigo" required autocomplete="off" autocapitalize="characters"></div>
        <div class="campo"><label>Quem é você?</label>
          <div class="dias"><label><input type="radio" name="pessoa" value="otavio">👤 Otávio</label><label><input type="radio" name="pessoa" value="luisa">👩 Luísa</label></div></div>
        <div class="campo"><label for="c-email">Seu e-mail</label><input id="c-email" name="email" type="email" autocomplete="email" required></div>
        <div class="campo"><label for="c-senha">Crie uma senha</label><input id="c-senha" name="senha" type="password" autocomplete="new-password" minlength="6" required></div>
        <div class="campo"><label for="c-senha2">Repita a senha</label><input id="c-senha2" name="senha2" type="password" autocomplete="new-password" minlength="6" required></div>
        ${msg ? `<div class="erro">${esc(msg)}</div>` : ''}
        <button class="botao largo" type="submit">Criar meu acesso</button>
        <button class="botao sec largo" type="button" id="voltar" style="margin-top:8px">Voltar</button>
      </form>
    </div>`;
  const f = document.getElementById('form-cad');
  document.getElementById('voltar').onclick = () => telaEntrada();
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (!f.pessoa.value) return telaCadastro("Toque em Otávio ou Luísa.");
    if (f.senha.value !== f.senha2.value) return telaCadastro('As senhas não são iguais.');
    const email = f.email.value.trim();
    try {
      await api.cadastrar({ codigo: f.codigo.value, pessoa: f.pessoa.value, email, senha: f.senha.value });
      await api.entrar(email, f.senha.value);
      iniciar();
    } catch (er) { telaCadastro(er.message); }
  };
}

function telaEscolha() {
  const livres = st.dados.pessoas.filter((p) => !p.user_id);
  $app.innerHTML = `
    <div class="entrada">
      <h1>Quem é você?</h1>
      <p>Só precisa escolher uma vez.</p>
      <div class="escolha">${livres.map((p) => `<button data-p="${p.id}"><span>${EMO[p.id]}</span>${esc(p.nome)}</button>`).join('') || '<p>Os dois perfis já estão em uso.</p>'}</div>
      <button class="link" id="sair" style="margin-top:20px">Sair</button>
    </div>`;
  $app.querySelectorAll('[data-p]').forEach((b) => (b.onclick = async () => {
    try { await api.vincular(b.dataset.p); iniciar(); } catch (e) { falhou(e); }
  }));
  document.getElementById('sair').onclick = async () => { await api.sair(); iniciar(); };
}

// ======================= desenho =======================
function desenhar() {
  const visao = { hoje: vHoje, placar: vPlacar, metas: vMetas, casamento: vCasamento, premios: vPremios }[st.aba];
  $app.innerHTML = `<main class="pagina">${visao()}</main>
    <nav class="nav">${ABAS.map(([id, e, t]) => `<button data-acao="aba" data-id="${id}" ${st.aba === id ? 'aria-current="page"' : ''}><span>${e}</span>${t}</button>`).join('')}</nav>`;
}

function topo(titulo, sub) {
  return `<header class="topo"><div><h1>${titulo}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>
    <div style="display:flex;gap:8px;align-items:center">${DEMO ? '<span class="selo-demo">demonstração</span>' : ''}
    <button class="chip" data-acao="menu" aria-label="Menu">${EMO[st.eu]} ⋯</button></div></header>`;
}
const chipsPessoa = (atual, acao, comCasal = false) => `<div class="chips">${['otavio', 'luisa', ...(comCasal ? ['casal'] : [])]
  .map((p) => `<button class="chip ${p}" data-acao="${acao}" data-p="${p}" aria-pressed="${atual === p}">${EMO[p]} ${NOME[p]}</button>`).join('')}</div>`;

function duelo(res) {
  return `<div class="duelo">${P.PESSOAS.map((p) => `
    <div class="lado"><span>${EMO[p]} ${NOME[p]}${res.lider === p ? '<span class="coroa">👑</span>' : ''}</span>
      <div class="barra" style="--cor:${COR[p]}"><i style="width:${larg(res[p].pct ?? 0, 100)}%"></i></div>
      <span class="valor">${pctTxt(res[p].pct)}</span></div>`).join('')}</div>`;
}

function contagem() {
  const f = P.diasParaCasamento(hoje());
  if (f < 0) return '';
  return `<div class="cartao contagem"><div class="num">${f}</div><div class="txt"><b>${f === 0 ? 'É hoje! 🎉' : f === 1 ? 'dia pro casamento' : 'dias pro casamento'}</b>12 de outubro de 2027 💍</div></div>`;
}

// ---------- HOJE ----------
function vHoje() {
  const d = st.dados, h = hoje(), dia = st.dia, p = st.ver;
  const [a, b] = P.periodo('semana', h);
  const sem = P.calcular(d, a, b, h);
  const dataTxt = `${P.DIAS_LONGO[P.diaSemana(h)]}, ${Number(h.slice(8))} de ${P.MESES[Number(h.slice(5, 7)) - 1]}`;
  const ehHoje = dia === h;
  const rotuloDia = ehHoje ? 'Hoje' : dia === P.addDias(h, -1) ? 'Ontem' : P.DIAS_LONGO[P.diaSemana(dia)];
  const antes2027 = h < '2027-01-01';

  const minhas = d.metas.filter((m) => m.ativa !== false && m.dono === p && dia >= m.inicio && dia <= m.fim);
  const rotina = minhas.filter((m) => m.frequencia === 'diaria' && (!m.dias_semana?.length || m.dias_semana.includes(P.diaSemana(dia))));
  const medidas = minhas.filter((m) => m.frequencia === 'medida');
  const semanais = minhas.filter((m) => m.frequencia === 'semanal');
  const mensais = minhas.filter((m) => m.frequencia === 'mensal');
  const casal = d.metas.filter((m) => m.ativa !== false && m.dono === 'casal' && m.frequencia !== 'unica' && dia >= m.inicio && dia <= m.fim);
  const prazos = d.metas.filter((m) => m.frequencia === 'unica' && m.dono === 'casal' && m.ativa !== false && !feitoAlgumaVez(m))
    .sort((x, y) => (x.prazo < y.prazo ? -1 : 1)).slice(0, 3);

  return `${topo('Nosso 2027', dataTxt)}
    ${contagem()}
    ${antes2027 ? `<div class="cartao plano"><b>O jogo começa em 1º de janeiro.</b><div class="sub" style="color:var(--suave);font-size:14px">Até lá, dá pra revisar as metas, os prêmios e marcar o que já está pronto do casamento.</div></div>` : ''}
    ${cartaoContas()}
    <div class="cartao"><div class="secao" style="margin:0 0 10px"><h2>Semana</h2><button class="link" data-acao="aba" data-id="placar">ver placar ›</button></div>${duelo(sem)}</div>

    ${chipsPessoa(p, 'ver')}
    <div class="navdia">
      <button data-acao="dia" data-n="-1" ${P.diffDias(dia, h) >= 7 ? 'disabled' : ''} aria-label="Dia anterior">‹</button>
      <div class="rotulo">${rotuloDia}<small>${P.formatarData(dia, true)}</small></div>
      <button data-acao="dia" data-n="1" ${ehHoje ? 'disabled' : ''} aria-label="Próximo dia">›</button>
    </div>

    ${rotina.length || medidas.length ? `<div class="secao"><h2>Rotina do dia</h2></div><div class="lista">${rotina.map((m) => itemDiario(m, p, dia)).join('')}${medidas.map((m) => itemMedida(m, p, dia)).join('')}</div>` : ''}
    ${semanais.length ? `<div class="secao"><h2>Na semana</h2><span class="sub">${P.formatarData(P.inicioSemana(dia))}–${P.formatarData(P.fimSemana(dia))}</span></div><div class="lista">${semanais.map((m) => itemContador(m, p, dia, 'semana')).join('')}</div>` : ''}
    ${mensais.length ? `<div class="secao"><h2>No mês</h2><span class="sub">${P.MESES[Number(dia.slice(5, 7)) - 1]}</span></div><div class="lista">${mensais.map((m) => itemContador(m, p, dia, 'mes')).join('')}</div>` : ''}
    ${casal.length ? `<div class="secao"><h2>💑 Do casal</h2><span class="sub">vale pros dois</span></div><div class="lista">${casal.map((m) => itemContador(m, p, dia, m.frequencia === 'mensal' ? 'mes' : 'semana')).join('')}</div>` : ''}
    ${!rotina.length && !semanais.length && !mensais.length && !casal.length && !medidas.length ? `<div class="vazio">Nada previsto para ${NOME[p]} neste dia.</div>` : ''}
    ${prazos.length ? `<div class="secao"><h2>💍 Próximos do casamento</h2><button class="link" data-acao="aba" data-id="casamento">ver tudo ›</button></div><div class="lista">${prazos.map(itemChecklist).join('')}</div>` : ''}`;
}

const regsDe = (m, p) => P.regsDaMeta(m, p, st.dados.registros);
const feitoAlgumaVez = (m) => st.dados.registros.some((r) => r.meta_id === m.id);

function itemDiario(m, p, dia) {
  const feito = regsDe(m, p).some((r) => r.data === dia);
  const seq = P.sequencia(m, p, st.dados.registros, hoje());
  return `<div class="item ${feito ? 'feito' : ''}">
    <button class="marcar" data-acao="alternar" data-meta="${m.id}" aria-label="${feito ? 'Desmarcar' : 'Marcar'} ${esc(m.titulo)}">${feito ? '✓' : ''}</button>
    <div class="corpo"><div class="titulo">${esc(m.titulo)}</div>
      <div class="info"><span class="pontos">+${num(m.pontos)}</span> ${seq >= 2 ? `<span class="fogo">🔥 ${seq} dias</span>` : ''}</div></div>
  </div>`;
}

function itemMedida(m, p, dia) {
  const regs = regsDe(m, p).filter((r) => r.valor != null).sort((x, y) => (x.data < y.data ? -1 : 1));
  const ult = regs[regs.length - 1];
  const naSemana = regs.find((r) => r.data >= P.inicioSemana(dia) && r.data <= P.fimSemana(dia));
  const alvo = P.alvoMedida(m, dia);
  const ok = naSemana && P.medidaOk(m, naSemana);
  const agendadoHoje = m.dias_semana?.includes(P.diaSemana(dia));
  return `<div class="item ${ok ? 'feito' : ''}">
    <div class="marcar" aria-hidden="true">${ok ? '✓' : '⚖️'}</div>
    <div class="corpo"><div class="titulo">${esc(m.titulo)}</div>
      <div class="info">Alvo desta semana: <b>${num(alvo)} ${esc(m.unidade || '')}</b>${ult ? ` · última: ${num(ult.valor)} (${P.formatarData(ult.data)})` : ''}${agendadoHoje && !naSemana ? ' · <b>dia de medir!</b>' : ''}</div>
      <form class="medida" data-form="medida" data-meta="${m.id}">
        <input name="valor" type="number" step="0.1" inputmode="decimal" placeholder="${naSemana ? num(naSemana.valor) : 'kg'}" aria-label="Valor de ${esc(m.titulo)}">
        <button class="botao sec" type="submit">${naSemana ? 'Corrigir' : 'Salvar'}</button>
        <span class="pontos">+${num(m.pontos)}</span>
      </form></div>
  </div>`;
}

function itemContador(m, p, dia, tipo) {
  const [a, b] = P.periodo(tipo, dia);
  const q = regsDe(m, p).filter((r) => r.data >= a && r.data <= b).reduce((t, r) => t + Number(r.quantidade || 1), 0);
  const alvo = Number(m.alvo || 1);
  const completo = q >= alvo;
  const hojeDia = m.dias_semana?.includes(P.diaSemana(dia));
  const bolinhas = alvo <= 8 ? `<div class="pontinhos">${Array.from({ length: alvo }, (_, i) => `<i class="${i < q ? 'on' : ''}"></i>`).join('')}</div>` : '';
  return `<div class="item ${completo ? 'feito' : ''}">
    <div class="corpo"><div class="titulo">${esc(m.titulo)}</div>
      <div class="info"><span class="pontos">+${num(m.pontos)}</span> ${esc(P.descreverFrequencia(m))}${hojeDia && !completo ? ' · <b>hoje!</b>' : ''}</div>${bolinhas}</div>
    <div class="contador">
      <button data-acao="menos" data-meta="${m.id}" data-tipo="${tipo}" ${q ? '' : 'disabled'} aria-label="Tirar um">−</button>
      <span class="q">${num(q)}/${num(alvo)}</span>
      <button data-acao="mais" data-meta="${m.id}" aria-label="Registrar mais um">+</button>
    </div>
  </div>`;
}

function itemChecklist(m) {
  const reg = st.dados.registros.find((r) => r.meta_id === m.id);
  const atrasado = !reg && m.prazo && m.prazo < hoje();
  return `<div class="item ${reg ? 'feito' : ''} ${atrasado ? 'atrasado' : ''}">
    <button class="marcar" data-acao="checklist" data-meta="${m.id}" aria-label="${reg ? 'Desmarcar' : 'Marcar'} ${esc(m.titulo)}">${reg ? '✓' : ''}</button>
    <div class="corpo"><div class="titulo">${esc(m.titulo)}</div>
      <div class="info">${reg ? `feito em ${P.formatarData(reg.data)}` : m.prazo ? `${atrasado ? 'atrasado · era ' : 'até '}${P.formatarData(m.prazo)}` : ''} · <span class="pontos">+${num(m.pontos)}</span></div></div>
    <button class="link" data-acao="editar-meta" data-meta="${m.id}" aria-label="Editar">✎</button>
  </div>`;
}

// ---------- PLACAR ----------
function rotuloPeriodo(tipo, a, b) {
  const ano = a.slice(0, 4), mes = Number(a.slice(5, 7));
  return {
    semana: `${P.formatarData(a)} – ${P.formatarData(b)}`,
    mes: `${P.MESES[mes - 1][0].toUpperCase()}${P.MESES[mes - 1].slice(1)} ${ano}`,
    trimestre: `${Math.ceil(mes / 3)}º trimestre ${ano}`,
    semestre: `${mes <= 6 ? 1 : 2}º semestre ${ano}`,
    ano,
  }[tipo];
}
function moverRef(n) {
  const [a, b] = P.periodo(st.per, st.ref);
  st.ref = n < 0 ? P.addDias(a, -1) : P.addDias(b, 1);
  if (st.ref < '2027-01-01' && hoje() >= '2027-01-01') st.ref = '2027-01-01';
}

function vPlacar() {
  const d = st.dados, h = hoje();
  const ref = st.ref < '2027-01-01' ? '2027-01-01' : st.ref;
  const [a, b] = P.periodo(st.per, ref);
  const r = P.calcular(d, a, b, h);
  const acabou = b < h;
  const premios = d.premios.filter((x) => x.periodo === { semana: 'semana', mes: 'mes', ano: 'ano' }[st.per]);
  const areas = Object.keys(AREAS).filter((k) => P.PESSOAS.some((p) => r[p].porArea[k]?.possiveis > 0));
  const temDados = r.otavio.possiveis > 0 || r.luisa.possiveis > 0;

  let hist = '', evolucao = '';
  if (st.per !== 'semana') {
    const linhas = [], semanas = [];
    for (let s = P.inicioSemana(a) < a ? P.addDias(P.inicioSemana(a), 7) : a; s <= b && s <= h; s = P.addDias(s, 7)) {
      const e = P.addDias(s, 6), w = P.calcular(d, s, e, h);
      semanas.push({ s, w });
      linhas.push(`<div class="hist"><span>${P.formatarData(s)}–${P.formatarData(e)}${e >= h ? ' <small>(em andamento)</small>' : ''}</span>
        <span>${pctTxt(w.otavio.pct)} × ${pctTxt(w.luisa.pct)} ${w.lider ? (e < h ? '👑 ' : '→ ') + NOME[w.lider] : ''}</span></div>`);
    }
    if (semanas.length >= 2) evolucao = `<div class="secao"><h2>📈 Evolução</h2><span class="sub">% de cada semana</span></div><div class="cartao">${graficoEvolucao(semanas)}</div>`;
    if (linhas.length) hist = `<div class="secao"><h2>Semana a semana</h2><span class="sub">Otávio × Luísa</span></div><div class="cartao historico">${linhas.reverse().join('')}</div>`;
  }

  return `${topo('Placar', 'quem cumpriu mais do próprio plano')}
    <div class="chips">${PERIODOS.map(([id, t]) => `<button class="chip" data-acao="per" data-id="${id}" aria-pressed="${st.per === id}">${t}</button>`).join('')}</div>
    <div class="navdia"><button data-acao="ref" data-n="-1" ${a <= '2027-01-01' ? 'disabled' : ''} aria-label="Anterior">‹</button>
      <div class="rotulo">${rotuloPeriodo(st.per, a, b)}<small>${acabou ? 'encerrado' : a > h ? 'ainda não começou' : 'em andamento'}</small></div>
      <button data-acao="ref" data-n="1" ${b >= P.fimAno(h < '2027-01-01' ? '2027-01-01' : h) ? 'disabled' : ''} aria-label="Próximo">›</button></div>
    <div class="placar">${P.PESSOAS.map((p) => `
      <div class="lado-placar" style="--cor:${COR[p]}">
        <div class="nome"><span>${EMO[p]} ${NOME[p]}</span>${r.lider === p ? '👑' : ''}</div>
        <div class="pct">${pctTxt(r[p].pct)}</div>
        <div class="det">${num(r[p].pontos)} de ${num(r[p].possiveis)} pts${r[p].bonus ? ` · +${num(r[p].bonus)} bônus` : ''}</div>
        <div class="det"><b>${num(r[p].total)} pts</b> no total</div>
      </div>`).join('')}</div>
    ${temDados ? `<div class="lider">${r.lider ? `👑 ${NOME[r.lider]} ${acabou ? 'venceu' : 'está na frente'}` : '🤝 Empatados'}</div>` : `<div class="vazio">${a > h ? 'Esse período ainda não começou.' : 'Ainda sem pontos neste período.'}</div>`}

    ${premios.length ? `<div class="secao"><h2>🎁 Prêmio ${st.per === 'semana' ? 'da semana' : st.per === 'mes' ? 'do mês' : 'do ano'}</h2><span class="sub">quem perde paga</span></div>
      <div class="cartao">${premios.map((x) => `<div class="premio"><span>${x.secreto ? '🔒 ' : ''}${esc(x.descricao)}</span></div>`).join('')}</div>` : ''}

    ${areas.length ? `<div class="secao"><h2>Por área</h2></div><div class="cartao areas">${areas.map((k) => `
      <div class="area-linha"><div class="rot"><span>${AREAS[k].emoji} ${AREAS[k].nome}</span><span>${P.PESSOAS.map((p) => pctTxt(r[p].porArea[k]?.possiveis ? (100 * r[p].porArea[k].pontos) / r[p].porArea[k].possiveis : null)).join(' × ')}</span></div>
        <div class="duas">${P.PESSOAS.map((p) => { const x = r[p].porArea[k]; return `<div class="barra" style="--cor:${COR[p]}"><i style="width:${x ? larg(x.pontos, x.possiveis) : 0}%"></i></div>`; }).join('')}</div></div>`).join('')}</div>` : ''}

    <div class="secao"><h2>Bônus</h2><button class="link" data-acao="novo-bonus">+ dar bônus</button></div>
    <div class="cartao">${P.PESSOAS.flatMap((p) => r[p].bonusLista.map((x) => `<div class="premio"><span>${EMO[p]} ${esc(x.motivo)} <small style="color:var(--suave)">${P.formatarData(x.data)}</small></span>
      <span style="display:flex;gap:8px;align-items:center"><span class="pontos">+${num(x.pontos)}</span>${x.auto ? '' : `<button class="x" data-acao="apagar-bonus" data-id="${x.id}" aria-label="Apagar">×</button>`}</span></div>`)).join('')
      || '<div class="vazio" style="padding:8px">Semana perfeita vale +5 automático. Meta do ano cumprida, por exemplo, merece +50.</div>'}</div>
    ${evolucao}
    ${hist}
    ${secaoConquistas()}`;
}

// ---------- EVOLUÇÃO DO PLACAR ----------
function graficoEvolucao(semanas) {
  const W = 320, H = 150, E = 30, D = 10, T = 10, B = 22;
  const n = semanas.length;
  const x = (i) => E + ((W - E - D) * i) / Math.max(1, n - 1);
  const y = (v) => T + ((H - T - B) * (100 - Math.min(100, Math.max(0, v)))) / 100;
  const linha = (p) => semanas.map((k, i) => (k.w[p].pct == null ? null : `${x(i).toFixed(1)},${y(k.w[p].pct).toFixed(1)}`)).filter(Boolean).join(' ');
  const passo = Math.max(1, Math.ceil(n / 6));
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolução semanal do placar" style="width:100%;height:auto;display:block">
    ${[0, 50, 100].map((v) => `<line x1="${E}" x2="${W - D}" y1="${y(v)}" y2="${y(v)}" stroke="var(--linha)"/><text x="${E - 5}" y="${y(v) + 4}" font-size="10" text-anchor="end" fill="var(--suave)">${v}%</text>`).join('')}
    ${semanas.map((k, i) => (i % passo === 0 ? `<text x="${x(i)}" y="${H - 6}" font-size="10" text-anchor="middle" fill="var(--suave)">${P.formatarData(k.s)}</text>` : '')).join('')}
    ${P.PESSOAS.map((p) => `<polyline fill="none" stroke="${COR[p]}" stroke-width="2.5" stroke-linejoin="round" points="${linha(p)}"/>
      ${semanas.map((k, i) => (k.w[p].pct == null ? '' : `<circle cx="${x(i).toFixed(1)}" cy="${y(k.w[p].pct).toFixed(1)}" r="3" fill="${COR[p]}"><title>${NOME[p]} ${P.formatarData(k.s)}: ${pctTxt(k.w[p].pct)}</title></circle>`)).join('')}`).join('')}
  </svg>
  <div style="display:flex;gap:16px;justify-content:center;font-size:13px;margin-top:6px">${P.PESSOAS.map((p) => `<span><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${COR[p]};margin-right:5px"></span>${NOME[p]}</span>`).join('')}</div>`;
}

// ---------- CONQUISTAS (medalhas) ----------
const NIVEIS = ['🥉', '🥈', '🥇'];
function maiorSequencia(m, p) {
  const dias = [...new Set(regsDe(m, p).map((r) => r.data))].sort();
  let melhor = 0, atual = 0, ant = null;
  for (const d of dias) {
    let seguido = false;
    if (ant) { // pula dias que não eram agendados
      let x = P.addDias(ant, 1);
      while (x < d && m.dias_semana?.length && !m.dias_semana.includes(P.diaSemana(x))) x = P.addDias(x, 1);
      seguido = x === d;
    }
    atual = seguido ? atual + 1 : 1;
    melhor = Math.max(melhor, atual); ant = d;
  }
  return melhor;
}
function conquistas(p) {
  const d = st.dados, h = hoje();
  const minhas = d.metas.filter((m) => m.ativa !== false && (m.dono === p || m.dono === 'casal'));
  const contar = (filtro) => minhas.filter(filtro).reduce((t, m) => t + regsDe(m, p).filter((r) => r.data >= '2027-01-01').reduce((u, r) => u + Number(r.quantidade || 1), 0), 0);
  const tem = (filtro) => minhas.some(filtro);
  const lista = [];
  const add = (emoji, nome, valor, niveis, unidade) => lista.push({ emoji, nome, valor, niveis, unidade });
  const diarias = minhas.filter((m) => m.frequencia === 'diaria' && m.dono === p);
  if (diarias.length) add('🔥', 'Maior sequência', Math.max(0, ...diarias.map((m) => maiorSequencia(m, p))), [7, 30, 100], 'dias seguidos');
  const t = (k) => (m) => m.titulo.toLowerCase().includes(k);
  if (tem(t('leitura bíblica'))) add('📖', 'Leitura bíblica', contar(t('leitura bíblica')), [30, 100, 365], 'dias');
  if (tem(t('orar'))) add('🙏', 'Oração', contar(t('orar')), [30, 100, 365], 'dias');
  if (tem((m) => m.area === 'fisico')) add('💪', 'Treinos', contar((m) => m.area === 'fisico' && m.dono === p), [10, 50, 150], 'treinos');
  if (tem(t('sem doce'))) add('🍫', 'Sem doce', contar(t('sem doce')), [30, 100, 285], 'dias');
  if (tem(t('dieta'))) add('🥗', 'Na dieta', contar(t('dieta')), [30, 100, 300], 'dias');
  if (tem(t('livro'))) add('📚', 'Livros', contar(t('livro')), [1, 6, 12], 'livros');
  if (tem(t('curso'))) add('🎓', 'Cursos', contar(t('curso')), [1, 6, 12], 'certificados');
  if (tem(t('cliente novo'))) add('🤝', 'Clientes novos', contar(t('cliente novo')), [1, 12, 24], 'clientes');
  if (tem(t('prospecção'))) add('🚪', 'Prospecções', contar(t('prospecção')), [4, 24, 48], 'visitas');
  if (tem(t('carta'))) add('✉️', 'Cartas', contar((m) => t('carta')(m) && m.dono === p), [4, 26, 52], 'cartas');
  // semanas vencidas e perfeitas (semanas já encerradas de 2027)
  let vencidas = 0, perfeitas = 0;
  for (let s = '2027-01-04'; P.addDias(s, 6) < h; s = P.addDias(s, 7)) {
    const w = P.calcular(d, s, P.addDias(s, 6), h);
    if (w.lider === p) vencidas++;
    if (w[p].bonusLista.some((x) => x.auto && x.motivo.startsWith('Semana perfeita'))) perfeitas++;
  }
  add('👑', 'Semanas vencidas', vencidas, [1, 10, 26], 'semanas');
  add('⭐', 'Semanas perfeitas', perfeitas, [1, 4, 12], 'semanas');
  const check = d.metas.filter((m) => m.ativa !== false && m.frequencia === 'unica' && m.area === 'casamento');
  if (check.length) {
    const feitos = check.filter(feitoAlgumaVez).length;
    add('💍', 'Checklist do casamento', Math.round((100 * feitos) / check.length), [25, 50, 100], '% pronto');
  }
  return lista;
}
function secaoConquistas() {
  const p = st.conq || st.eu || 'otavio';
  const lista = conquistas(p);
  const ganhas = lista.reduce((t, c) => t + c.niveis.filter((n) => c.valor >= n).length, 0);
  return `<div class="secao"><h2>🏅 Conquistas</h2><span class="sub">${ganhas} medalhas</span></div>
    ${chipsPessoa(p, 'conq')}
    <div class="conquistas">${lista.map((c) => {
      const nivel = c.niveis.filter((n) => c.valor >= n).length;
      const prox = c.niveis[nivel];
      return `<div class="conquista ${nivel ? 'ganha' : ''}">
        <div class="emoji">${c.emoji}</div>
        <div class="nome">${esc(c.nome)}</div>
        <div class="medalhas">${NIVEIS.map((x, i) => `<span class="${i < nivel ? '' : 'apagada'}">${x}</span>`).join('')}</div>
        <div class="info">${num(c.valor)} ${esc(c.unidade)}${prox ? ` · próxima: ${prox}` : ' · completo!'}</div>
        ${prox ? `<div class="barra" style="height:5px;margin-top:6px"><i style="width:${larg(c.valor, prox)}%"></i></div>` : ''}
      </div>`;
    }).join('')}</div>`;
}

// ---------- CALENDÁRIO DE HÁBITO ----------
function calendarioHabito(m, p) {
  const h = hoje();
  const fim = h < m.inicio ? P.addDias(m.inicio, 7 * 18 - 1) : (h > m.fim ? m.fim : h);
  const fimSem = P.fimSemana(fim);
  const iniMeta = P.inicioSemana(m.inicio);
  let ini = P.addDias(P.inicioSemana(fimSem), -7 * 17); // 18 semanas
  if (ini < iniMeta) ini = iniMeta; // no começo do ano, mostra a partir de janeiro
  const feitos = new Set(regsDe(m, p).map((r) => r.data));
  const Q = 13, G = 3, E = 18;
  let cel = '', total = 0, ok = 0;
  for (let i = 0; i < 18; i++) {
    for (let j = 0; j < 7; j++) {
      const dia = P.addDias(ini, i * 7 + j);
      const agendado = !m.dias_semana?.length || m.dias_semana.includes(P.diaSemana(dia));
      let cor = 'var(--cartao-2)', op = 1;
      if (dia < m.inicio || dia > m.fim || dia > h || !agendado) op = 0.35;
      else if (feitos.has(dia)) { cor = 'var(--ok)'; ok++; total++; }
      else { cor = 'var(--alerta-claro)'; total++; }
      cel += `<rect x="${E + i * (Q + G)}" y="${j * (Q + G)}" width="${Q}" height="${Q}" rx="3" fill="${cor}" opacity="${op}"><title>${P.formatarData(dia)}${feitos.has(dia) ? ' ✓' : ''}</title></rect>`;
    }
  }
  const W = E + 18 * (Q + G), H = 7 * (Q + G);
  const rot = ['S', '', 'Q', '', 'S', '', 'D'].map((t, j) => (t ? `<text x="0" y="${j * (Q + G) + 10}" font-size="9" fill="var(--suave)">${t}</text>` : '')).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Calendário de ${esc(m.titulo)}" style="width:100%;height:auto;display:block;margin-top:10px">${rot}${cel}</svg>
    <div class="desc" style="display:flex;justify-content:space-between"><span>${P.formatarData(ini)} a ${P.formatarData(P.addDias(ini, 18 * 7 - 1))}</span><span>${total ? `${Math.round((100 * ok) / total)}% dos dias` : 'começa em 01/01'}</span></div>`;
}

// ---------- METAS ----------
function vMetas() {
  const d = st.dados, h = hoje(), f = st.filtro;
  const ref = h < '2027-01-01' ? '2027-01-01' : h;
  const metas = d.metas.filter((m) => m.ativa !== false && m.dono === f && !m.checklist);
  const porArea = Object.keys(AREAS).map((k) => [k, metas.filter((m) => m.area === k)]).filter(([, l]) => l.length);
  const outras = metas.filter((m) => !AREAS[m.area]);
  if (outras.length) porArea.push(['outras', outras]);
  return `${topo('Metas de 2027', 'do ano até a semana')}
    ${chipsPessoa(f, 'filtro', true)}
    ${porArea.map(([k, lista]) => `<div class="secao"><h2>${AREAS[k]?.emoji || '•'} ${AREAS[k]?.nome || 'Outras'}</h2></div>${lista.map((m) => cartaoMeta(m, ref)).join('')}`).join('') || '<div class="vazio">Nenhuma meta aqui ainda.</div>'}
    <button class="mais" data-acao="nova-meta">+ Nova meta para ${NOME[f]}</button>`;
}

function cartaoMeta(m, ref) {
  const p = m.dono === 'casal' ? 'otavio' : m.dono;
  const celulas = PERIODOS.map(([t, nome]) => {
    const [a, b] = P.periodo(t, ref);
    const r = P.resultadoMeta(m, p, st.dados.registros, a, b, hoje());
    const txt = m.frequencia === 'unica' ? (feitoAlgumaVez(m) ? '✓' : r.previsto ? '—' : '·') : r.previsto ? `${num(r.feito)}/${num(r.previsto)}` : '·';
    return `<div><small>${nome}</small><b>${txt}</b><div class="barra"><i style="width:${larg(r.feito, r.previsto)}%"></i></div></div>`;
  }).join('');
  let extra = '';
  if (m.frequencia === 'medida') {
    const regs = regsDe(m, p).filter((r) => r.valor != null).sort((x, y) => (x.data < y.data ? -1 : 1));
    const ult = regs[regs.length - 1];
    extra = `<div class="desc">Alvo de hoje: <b>${num(P.alvoMedida(m, ref))} ${esc(m.unidade || '')}</b>${ult ? ` · última medição: <b>${num(ult.valor)}</b> em ${P.formatarData(ult.data)}` : ''}</div>`
      + graficoMedida(m, regs, COR[m.dono] || 'var(--ouro)');
  } else if (m.frequencia === 'diaria') {
    extra = calendarioHabito(m, p);
  }
  return `<div class="cartao meta-cartao">
    <div class="cab"><div><h3>${esc(m.titulo)}</h3><div class="freq">${esc(P.descreverFrequencia(m))}${m.meta_ano ? ` · 🎯 ${esc(m.meta_ano)}` : ''}</div></div>
      <span class="pontos">+${num(m.pontos)}</span></div>
    ${m.descricao ? `<div class="desc">${esc(m.descricao)}</div>` : ''}${extra}
    <div class="grade">${celulas}</div>
    <div style="text-align:right;margin-top:6px"><button class="link" data-acao="editar-meta" data-meta="${m.id}">Editar</button></div>
  </div>`;
}

// Gráfico do peso: linha tracejada = ritmo até a meta; pontos = pesagens (verde no ritmo, laranja acima)
function graficoMedida(m, regs, cor) {
  const W = 320, H = 150, E = 34, D = 10, T = 12, B = 22;
  const dias = Math.max(1, P.diffDias(m.inicio, m.fim));
  const valores = [Number(m.valor_inicial), Number(m.valor_alvo), ...regs.map((r) => Number(r.valor))];
  let lo = Math.min(...valores), hi = Math.max(...valores);
  if (hi - lo < 2) { lo -= 1; hi += 1; }
  lo = Math.floor(lo - 0.3); hi = Math.ceil(hi + 0.3);
  const x = (d) => E + ((W - E - D) * Math.min(dias, Math.max(0, P.diffDias(m.inicio, d)))) / dias;
  const y = (v) => T + ((H - T - B) * (hi - v)) / (hi - lo);
  const marcas = [];
  for (let v = lo; v <= hi; v += Math.max(1, Math.round((hi - lo) / 4))) marcas.push(v);
  const meses = [];
  for (let d = P.inicioMes(m.inicio); d <= m.fim; d = P.addDias(P.fimMes(d), 1)) if (d >= m.inicio) meses.push(d);
  const passo = Math.max(1, Math.ceil(meses.length / 6));
  const h = hoje();
  const linhaReal = regs.length > 1 ? `<polyline fill="none" stroke="${cor}" stroke-width="2" points="${regs.map((r) => `${x(r.data).toFixed(1)},${y(Number(r.valor)).toFixed(1)}`).join(' ')}"/>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de ${esc(m.titulo)}" style="width:100%;height:auto;margin-top:10px;display:block">
    ${marcas.map((v) => `<line x1="${E}" x2="${W - D}" y1="${y(v)}" y2="${y(v)}" stroke="var(--linha)" stroke-width="1"/><text x="${E - 6}" y="${y(v) + 4}" font-size="10" text-anchor="end" fill="var(--suave)">${v}</text>`).join('')}
    ${meses.filter((_, i) => i % passo === 0).map((d) => `<text x="${x(d)}" y="${H - 6}" font-size="10" text-anchor="middle" fill="var(--suave)">${P.MESES[Number(d.slice(5, 7)) - 1].slice(0, 3)}</text>`).join('')}
    ${h >= m.inicio && h <= m.fim ? `<line x1="${x(h)}" x2="${x(h)}" y1="${T}" y2="${H - B}" stroke="var(--ouro)" stroke-width="1" stroke-dasharray="2 3"/>` : ''}
    <line x1="${x(m.inicio)}" y1="${y(Number(m.valor_inicial))}" x2="${x(m.fim)}" y2="${y(Number(m.valor_alvo))}" stroke="var(--suave)" stroke-width="1.5" stroke-dasharray="5 4"/>
    <text x="${W - D}" y="${y(Number(m.valor_alvo)) - 6}" font-size="10" text-anchor="end" fill="var(--suave)">meta ${num(m.valor_alvo)}</text>
    ${linhaReal}
    ${regs.map((r) => `<circle cx="${x(r.data).toFixed(1)}" cy="${y(Number(r.valor)).toFixed(1)}" r="3.5" fill="${P.medidaOk(m, r) ? 'var(--ok)' : 'var(--alerta)'}"><title>${P.formatarData(r.data)}: ${num(r.valor)}</title></circle>`).join('')}
  </svg>${regs.length ? '' : '<div class="desc" style="text-align:center">A linha tracejada é o ritmo até a meta. As pesagens aparecem aqui.</div>'}`;
}

// ---------- CASAMENTO ----------
function vCasamento() {
  const itens = st.dados.metas.filter((m) => m.ativa !== false && m.frequencia === 'unica' && m.area === 'casamento')
    .sort((x, y) => ((x.prazo || '9') < (y.prazo || '9') ? -1 : 1));
  const prontos = itens.filter(feitoAlgumaVez).length;
  const grupos = new Map();
  for (const m of itens) {
    const k = m.prazo ? m.prazo.slice(0, 7) : 'sem prazo';
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(m);
  }
  const nomeGrupo = (k) => (k === 'sem prazo' ? k : `até ${P.MESES[Number(k.slice(5, 7)) - 1]}`);
  const abas = `<div class="chips" style="margin-bottom:12px">${[['checklist', '✅ Checklist'], ['gastos', '💰 Gastos'], ['convidados', '👥 Convidados']]
    .map(([id, t]) => `<button class="chip" data-acao="casa" data-id="${id}" aria-pressed="${st.casa === id}">${t}</button>`).join('')}</div>`;
  if (st.casa === 'gastos') return `${topo('Casamento', '12 de outubro de 2027')}${abas}${vGastos()}`;
  if (st.casa === 'convidados') return `${topo('Casamento', '12 de outubro de 2027')}${abas}${vConvidados()}`;
  return `${topo('Casamento', '12 de outubro de 2027')}
    ${abas}
    ${contagem()}
    <div class="cartao"><div style="display:flex;justify-content:space-between;margin-bottom:8px"><b>Checklist</b><span>${prontos} de ${itens.length} prontos</span></div>
      <div class="barra progresso-grande" style="--cor:var(--ok)"><i style="width:${larg(prontos, itens.length)}%"></i></div>
      <div style="color:var(--suave);font-size:13px;margin-top:8px">Cada item vale +5 pros dois (metade se passar do prazo). O que já estava pronto antes de 2027 fica marcado, mas não pontua.</div></div>
    ${[...grupos].map(([k, l]) => `<div class="grupo-prazo"><h3>${nomeGrupo(k)}</h3><div class="lista">${l.map(itemChecklist).join('')}</div></div>`).join('')}
    <button class="mais" data-acao="novo-item">+ Novo item do casamento</button>`;
}

// ---------- GASTOS DO CASAMENTO ----------
const CATEGORIAS = ['Local', 'Buffet', 'Foto e vídeo', 'Decoração e flores', 'Música', 'Vestido e traje', 'Bolo e doces', 'Convites', 'Alianças', 'Beleza', 'Cerimonial', 'Lua de mel', 'Outros'];
const reais = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const ajuste = (chave) => st.dados.ajustes?.find((a) => a.chave === chave);
async function salvarAjuste(chave, valor) {
  const a = ajuste(chave);
  if (a) { await api.atualizar('ajustes', a.id, { valor }); st.dados.ajustes = st.dados.ajustes.map((x) => (x.id === a.id ? { ...x, valor } : x)); }
  else { const n = await api.inserir('ajustes', { chave, valor }); st.dados.ajustes = [...(st.dados.ajustes || []), n]; }
}
function resumoGastos() {
  const d = st.dados;
  const contratado = d.fornecedores.reduce((t, f) => t + Number(f.valor_total || 0), 0);
  const pago = d.pagamentos.filter((p) => p.pago).reduce((t, p) => t + Number(p.valor), 0);
  const agendado = d.pagamentos.filter((p) => !p.pago).reduce((t, p) => t + Number(p.valor), 0);
  return { orcamento: Number(ajuste('orcamento')?.valor || 0), contratado, pago, agendado, falta: Math.max(0, contratado - pago) };
}
function vGastos() {
  const d = st.dados, h = hoje(), g = resumoGastos();
  const proximos = d.pagamentos.filter((p) => !p.pago && p.vencimento && p.vencimento <= P.addDias(h, 45)).sort((a, b) => (a.vencimento < b.vencimento ? -1 : 1));
  const forn = (id) => d.fornecedores.find((f) => f.id === id);
  return `
    <div class="cartao">
      <div style="display:flex;justify-content:space-between;align-items:center"><b>Orçamento</b><button class="link" data-acao="orcamento">${g.orcamento ? reais(g.orcamento) + ' ✎' : 'Definir orçamento'}</button></div>
      <div class="resumo-gastos">
        <div><small>Contratado</small><b>${reais(g.contratado)}</b></div>
        <div><small>Pago</small><b style="color:var(--ok)">${reais(g.pago)}</b></div>
        <div><small>Falta pagar</small><b>${reais(g.falta)}</b></div>
      </div>
      ${g.orcamento ? `<div class="rot-barra"><span>Contratado × orçamento</span><span>${Math.round((100 * g.contratado) / g.orcamento)}%</span></div>
        <div class="barra" style="--cor:${g.contratado > g.orcamento ? 'var(--alerta)' : 'var(--ouro)'}"><i style="width:${larg(g.contratado, g.orcamento)}%"></i></div>
        ${g.contratado > g.orcamento ? `<div class="desc" style="color:var(--alerta)">Passou ${reais(g.contratado - g.orcamento)} do orçamento.</div>` : `<div class="desc">Sobram ${reais(g.orcamento - g.contratado)} pra contratar.</div>`}` : ''}
      <div class="rot-barra"><span>Pago × contratado</span><span>${g.contratado ? Math.round((100 * g.pago) / g.contratado) : 0}%</span></div>
      <div class="barra" style="--cor:var(--ok)"><i style="width:${larg(g.pago, g.contratado)}%"></i></div>
    </div>
    ${proximos.length ? `<div class="secao"><h2>📅 Próximos pagamentos</h2><span class="sub">45 dias</span></div><div class="lista">${proximos.map((p) => {
      const atrasado = p.vencimento < h;
      return `<div class="item ${atrasado ? 'atrasado' : ''}"><div class="corpo"><div class="titulo">${esc(forn(p.fornecedor_id)?.nome || 'Fornecedor')} · ${reais(p.valor)}</div>
        <div class="info">${atrasado ? 'atrasado · venceu ' : 'vence '}${P.formatarData(p.vencimento)}</div></div>
        <button class="botao sec" data-acao="pagar" data-id="${p.id}">Paguei</button></div>`;
    }).join('')}</div>` : ''}
    <div class="secao"><h2>Fornecedores</h2><span class="sub">${d.fornecedores.length}</span></div>
    <div class="lista">${d.fornecedores.map((f) => {
      const pgs = d.pagamentos.filter((p) => p.fornecedor_id === f.id);
      const pagoF = pgs.filter((p) => p.pago).reduce((t, p) => t + Number(p.valor), 0);
      return `<button class="item item-botao" data-acao="fornecedor" data-id="${f.id}"><div class="corpo"><div class="titulo">${esc(f.nome)}</div>
        <div class="info">${esc(f.categoria || '')} · ${reais(pagoF)} de ${reais(f.valor_total)}${pgs.length ? ` · ${pgs.filter((p) => p.pago).length}/${pgs.length} parcelas` : ''}</div>
        <div class="barra" style="height:5px;margin-top:6px;--cor:var(--ok)"><i style="width:${larg(pagoF, Number(f.valor_total))}%"></i></div></div><span style="color:var(--suave)">›</span></button>`;
    }).join('') || '<div class="vazio">Nenhum fornecedor ainda. Comecem pelos que já fecharam.</div>'}</div>
    <button class="mais" data-acao="fornecedor" data-id="">+ Fornecedor</button>`;
}
function formFornecedor(f) {
  const novo = !f;
  f = f || { nome: '', categoria: 'Outros', valor_total: '' };
  const pgs = novo ? [] : st.dados.pagamentos.filter((p) => p.fornecedor_id === f.id).sort((a, b) => ((a.vencimento || '9') < (b.vencimento || '9') ? -1 : 1));
  abrirModal(`<h2>${novo ? 'Novo fornecedor' : esc(f.nome)}</h2>
    <form>
      <div class="campo"><label for="fo-nome">Nome</label><input id="fo-nome" name="nome" required value="${esc(f.nome)}"></div>
      <div class="linha2">
        <div class="campo"><label for="fo-cat">Categoria</label><select id="fo-cat" name="categoria">${CATEGORIAS.map((c) => `<option ${c === f.categoria ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
        <div class="campo"><label for="fo-valor">Valor total (R$)</label><input id="fo-valor" name="valor_total" type="number" min="0" step="0.01" inputmode="decimal" required value="${esc(f.valor_total)}"></div>
      </div>
      <div class="campo"><label for="fo-contato">Contato</label><input id="fo-contato" name="contato" value="${esc(f.contato || '')}" placeholder="telefone, Instagram…"></div>
      <div class="campo"><label for="fo-notas">Observações</label><textarea id="fo-notas" name="notas">${esc(f.notas || '')}</textarea></div>
      ${novo ? `<div class="linha2"><div class="campo"><label for="fo-np">Parcelas</label><input id="fo-np" name="nparcelas" type="number" min="0" max="36" value="1"></div>
        <div class="campo"><label for="fo-pv">1º vencimento</label><input id="fo-pv" name="primeiro" type="date" value="${hoje()}"></div></div>
        <label style="display:flex;gap:8px;align-items:center;margin-bottom:12px"><input type="checkbox" name="primeira_paga"> A 1ª parcela já foi paga</label>` : ''}
      <div class="acoes"><button type="button" class="botao sec" data-acao="fechar">Cancelar</button><button class="botao" type="submit" value="salvar">Salvar</button></div>
      ${novo ? '' : '<div class="acoes"><button class="botao perigo" type="submit" value="apagar" formnovalidate>Apagar fornecedor</button></div>'}
    </form>
    ${novo ? '' : `<div class="secao" style="margin-top:18px"><h2>Parcelas</h2></div>
      <div class="lista">${pgs.map((p) => `<div class="item ${p.pago ? 'feito' : ''}">
        <button class="marcar" id="pg-${p.id}" aria-label="${p.pago ? 'Desmarcar' : 'Marcar'} como paga">${p.pago ? '✓' : ''}</button>
        <div class="corpo"><div class="titulo">${reais(p.valor)}</div><div class="info">${p.pago ? `pago${p.pago_em ? ' em ' + P.formatarData(p.pago_em) : ''}` : p.vencimento ? 'vence ' + P.formatarData(p.vencimento) : 'sem data'}</div></div>
        <button class="x" id="del-${p.id}" aria-label="Apagar parcela">×</button></div>`).join('') || '<div class="vazio" style="padding:6px">Nenhuma parcela.</div>'}</div>
      <form id="form-parcela" class="linha2" style="margin-top:10px;align-items:end">
        <div class="campo" style="margin:0"><label for="pa-v">Valor</label><input id="pa-v" name="valor" type="number" min="0" step="0.01" inputmode="decimal" required></div>
        <div class="campo" style="margin:0"><label for="pa-d">Vencimento</label><input id="pa-d" name="vencimento" type="date" value="${hoje()}"></div>
        <button class="botao sec" type="submit" style="grid-column:1/-1">+ Parcela</button>
      </form>`}`, async (fm, botao) => {
    if (botao === 'apagar') {
      if (!confirm(`Apagar ${f.nome} e as parcelas?`)) throw new Error('cancelado');
      await api.apagar('fornecedores', f.id);
      st.dados.fornecedores = st.dados.fornecedores.filter((x) => x.id !== f.id);
      st.dados.pagamentos = st.dados.pagamentos.filter((x) => x.fornecedor_id !== f.id);
      return;
    }
    const campos = { nome: fm.nome.value.trim(), categoria: fm.categoria.value, valor_total: Number(fm.valor_total.value), contato: fm.contato.value || null, notas: fm.notas.value || null };
    if (novo) {
      const criado = await api.inserir('fornecedores', campos);
      st.dados.fornecedores = [...st.dados.fornecedores, criado];
      const n = Math.max(0, Math.min(36, Number(fm.nparcelas.value || 0)));
      if (n > 0 && campos.valor_total > 0) {
        const base = Math.floor((campos.valor_total / n) * 100) / 100;
        const d0 = new Date(fm.primeiro.value + 'T12:00:00Z');
        for (let i = 0; i < n; i++) {
          const d = new Date(d0); d.setUTCMonth(d.getUTCMonth() + i);
          const valor = i === n - 1 ? Math.round((campos.valor_total - base * (n - 1)) * 100) / 100 : base;
          const paga = i === 0 && fm.primeira_paga.checked;
          const pg = await api.inserir('pagamentos', { fornecedor_id: criado.id, valor, vencimento: d.toISOString().slice(0, 10), pago: paga, pago_em: paga ? hoje() : null });
          st.dados.pagamentos = [...st.dados.pagamentos, pg];
        }
      }
    } else {
      await api.atualizar('fornecedores', f.id, campos);
      st.dados.fornecedores = st.dados.fornecedores.map((x) => (x.id === f.id ? { ...x, ...campos } : x));
    }
  });
  if (novo) return;
  const reabrir = () => { desenhar(); formFornecedor(st.dados.fornecedores.find((x) => x.id === f.id)); };
  for (const p of pgs) {
    document.getElementById(`pg-${p.id}`).onclick = async () => {
      try {
        const c = { pago: !p.pago, pago_em: !p.pago ? hoje() : null };
        await api.atualizar('pagamentos', p.id, c);
        st.dados.pagamentos = st.dados.pagamentos.map((x) => (x.id === p.id ? { ...x, ...c } : x));
        reabrir();
      } catch (e) { falhou(e); }
    };
    document.getElementById(`del-${p.id}`).onclick = async () => {
      if (!confirm('Apagar esta parcela?')) return;
      try { await api.apagar('pagamentos', p.id); st.dados.pagamentos = st.dados.pagamentos.filter((x) => x.id !== p.id); reabrir(); } catch (e) { falhou(e); }
    };
  }
  document.getElementById('form-parcela').onsubmit = async (e) => {
    e.preventDefault();
    const fp = e.target;
    try {
      const pg = await api.inserir('pagamentos', { fornecedor_id: f.id, valor: Number(fp.valor.value), vencimento: fp.vencimento.value || null, pago: false });
      st.dados.pagamentos = [...st.dados.pagamentos, pg];
      reabrir();
    } catch (er) { falhou(er); }
  };
}

// ---------- CONVIDADOS ----------
const STATUS_CONV = { pendente: '⏳', sim: '✅', nao: '❌' };
function vConvidados() {
  const todos = st.dados.convidados;
  const soma = (l) => l.reduce((t, c) => t + Number(c.quantidade || 1), 0);
  const meta = Number(ajuste('convidados_meta')?.valor || 0);
  const total = soma(todos), sim = soma(todos.filter((c) => c.confirmado === 'sim')), nao = soma(todos.filter((c) => c.confirmado === 'nao'));
  const busca = st.buscaConv.toLowerCase();
  const lista = todos.filter((c) => (st.filtroConv === 'todos' || c.lado === st.filtroConv) && (!busca || `${c.nome} ${c.grupo || ''}`.toLowerCase().includes(busca)));
  const grupos = new Map();
  for (const c of lista) { const k = c.grupo || 'Sem grupo'; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(c); }
  return `
    <div class="cartao">
      <div style="display:flex;justify-content:space-between;align-items:center"><b>${total} pessoas na lista</b><button class="link" data-acao="meta-convidados">${meta ? `meta: ${meta} ✎` : 'Definir meta'}</button></div>
      <div class="resumo-gastos">
        <div><small>✅ Vão</small><b style="color:var(--ok)">${sim}</b></div>
        <div><small>⏳ Sem resposta</small><b>${total - sim - nao}</b></div>
        <div><small>❌ Não vão</small><b>${nao}</b></div>
      </div>
      ${meta ? `<div class="rot-barra"><span>Lista × meta</span><span>${total} de ${meta}</span></div><div class="barra" style="--cor:${total > meta ? 'var(--alerta)' : 'var(--ouro)'}"><i style="width:${larg(total, meta)}%"></i></div>` : ''}
      <div class="desc">👤 Lado do Otávio: ${soma(todos.filter((c) => c.lado === 'otavio'))} · 👩 Lado da Luísa: ${soma(todos.filter((c) => c.lado === 'luisa'))} · 💑 Dos dois: ${soma(todos.filter((c) => c.lado === 'ambos'))}</div>
      <div class="desc">✉️ Convites enviados: ${soma(todos.filter((c) => c.convite_enviado))} de ${total}</div>
    </div>
    <div class="chips">${[['todos', 'Todos'], ['otavio', '👤 Otávio'], ['luisa', '👩 Luísa'], ['ambos', '💑 Dos dois']].map(([id, t]) => `<button class="chip" data-acao="filtro-conv" data-id="${id}" aria-pressed="${st.filtroConv === id}">${t}</button>`).join('')}</div>
    <input id="busca-conv" class="busca" type="search" placeholder="Buscar nome ou grupo" value="${esc(st.buscaConv)}" aria-label="Buscar convidado">
    ${[...grupos].map(([g, l]) => `<div class="grupo-prazo"><h3>${esc(g)} · ${soma(l)}</h3><div class="lista">${l.map((c) => `
      <div class="item ${c.confirmado === 'sim' ? 'feito' : ''}">
        <button class="marcar" data-acao="status-conv" data-id="${c.id}" aria-label="Mudar resposta de ${esc(c.nome)}">${STATUS_CONV[c.confirmado]}</button>
        <button class="corpo item-texto" data-acao="convidado" data-id="${c.id}"><div class="titulo">${esc(c.nome)}${c.quantidade > 1 ? ` <small>+${c.quantidade - 1}</small>` : ''}</div>
          <div class="info">${{ otavio: '👤 Otávio', luisa: '👩 Luísa', ambos: '💑 Dos dois' }[c.lado]}</div></button>
        <button class="marcar" data-acao="convite-conv" data-id="${c.id}" aria-label="Convite ${c.convite_enviado ? 'enviado' : 'não enviado'}" style="${c.convite_enviado ? '' : 'opacity:.35'}">✉️</button>
      </div>`).join('')}</div></div>`).join('') || '<div class="vazio">Ninguém na lista ainda.</div>'}
    <button class="mais" data-acao="convidado" data-id="">+ Convidado</button>
    <button class="mais" data-acao="varios-convidados">+ Adicionar vários de uma vez</button>
    <div class="desc" style="text-align:center;margin-top:8px">Toque no ⏳ pra marcar quem vai (✅) ou não vai (❌), e no ✉️ quando o convite for enviado.</div>`;
}
function formConvidado(c, varios = false) {
  const novo = !c;
  c = c || { nome: '', lado: st.eu || 'ambos', grupo: '', quantidade: 1 };
  const grupos = [...new Set(st.dados.convidados.map((x) => x.grupo).filter(Boolean))];
  abrirModal(`<h2>${varios ? 'Adicionar vários' : novo ? 'Novo convidado' : esc(c.nome)}</h2>
    <form>
      ${varios ? '<div class="campo"><label for="cv-lista">Um nome por linha</label><textarea id="cv-lista" name="lista" rows="8" required placeholder="Tio João&#10;Tia Maria&#10;Primo Pedro"></textarea></div>'
        : `<div class="campo"><label for="cv-nome">Nome (pessoa ou família)</label><input id="cv-nome" name="nome" required value="${esc(c.nome)}"></div>
           <div class="campo"><label for="cv-q">Quantas pessoas</label><input id="cv-q" name="quantidade" type="number" min="1" max="20" value="${esc(c.quantidade)}"></div>`}
      <div class="linha2">
        <div class="campo"><label for="cv-lado">Lado</label><select id="cv-lado" name="lado">${[['otavio', 'Otávio'], ['luisa', 'Luísa'], ['ambos', 'Dos dois']].map(([v, t]) => `<option value="${v}" ${v === c.lado ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div class="campo"><label for="cv-grupo">Grupo</label><input id="cv-grupo" name="grupo" list="grupos-conv" value="${esc(c.grupo || '')}" placeholder="Família, Amigos…"><datalist id="grupos-conv">${['Família', 'Amigos', 'Igreja', 'Trabalho', ...grupos].filter((v, i, a) => a.indexOf(v) === i).map((g) => `<option value="${esc(g)}">`).join('')}</datalist></div>
      </div>
      <div class="acoes"><button type="button" class="botao sec" data-acao="fechar">Cancelar</button><button class="botao" type="submit" value="salvar">Salvar</button></div>
      ${novo || varios ? '' : '<div class="acoes"><button class="botao perigo" type="submit" value="apagar" formnovalidate>Tirar da lista</button></div>'}
    </form>`, async (f, botao) => {
    if (botao === 'apagar') {
      await api.apagar('convidados', c.id);
      st.dados.convidados = st.dados.convidados.filter((x) => x.id !== c.id);
      return;
    }
    const comum = { lado: f.lado.value, grupo: f.grupo.value.trim() || null };
    if (varios) {
      const nomes = f.lista.value.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 200);
      for (const nome of nomes) {
        const n = await api.inserir('convidados', { nome, quantidade: 1, confirmado: 'pendente', convite_enviado: false, ...comum });
        st.dados.convidados = [...st.dados.convidados, n];
      }
      aviso(`${nomes.length} adicionados ✅`);
    } else {
      const campos = { nome: f.nome.value.trim(), quantidade: Math.max(1, Number(f.quantidade.value || 1)), ...comum };
      if (novo) { const n = await api.inserir('convidados', { ...campos, confirmado: 'pendente', convite_enviado: false }); st.dados.convidados = [...st.dados.convidados, n]; }
      else { await api.atualizar('convidados', c.id, campos); st.dados.convidados = st.dados.convidados.map((x) => (x.id === c.id ? { ...x, ...campos } : x)); }
    }
    st.dados.convidados = [...st.dados.convidados].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  });
}
function formNumero(titulo, rotulo, chave, atual) {
  abrirModal(`<h2>${titulo}</h2><form>
    <div class="campo"><label for="fn-v">${rotulo}</label><input id="fn-v" name="v" type="number" min="0" step="1" inputmode="numeric" value="${esc(atual || '')}" required></div>
    <div class="acoes"><button type="button" class="botao sec" data-acao="fechar">Cancelar</button><button class="botao" type="submit">Salvar</button></div></form>`,
  async (f) => { await salvarAjuste(chave, String(Number(f.v.value))); });
}

// ---------- CONTAS FIXAS DO MÊS ----------
function estadoConta(c, h) {
  const mes = h.slice(0, 7), d = Number(h.slice(8));
  if (c.feito_mes === mes) return { cls: 'feito', txt: 'feito este mês ✓', urgente: false };
  if (d > c.dia) return { cls: 'atrasado', txt: `era dia ${c.dia}`, urgente: true };
  if (d === c.dia) return { cls: 'atrasado', txt: 'é hoje!', urgente: true };
  if (d >= c.dia - (c.antecedencia || 0)) return { cls: '', txt: 'amanhã', urgente: true };
  return { cls: '', txt: `dia ${c.dia}`, urgente: false };
}
function cartaoContas() {
  const contas = (st.dados.contas || []).filter((c) => c.ativa !== false);
  const h = hoje();
  const mesNome = P.MESES[Number(h.slice(5, 7)) - 1];
  return `<div class="cartao">
    <div class="secao" style="margin:0 0 8px"><h2>📌 Contas de ${mesNome}</h2><button class="link" data-acao="conta" data-id="">+ conta</button></div>
    ${contas.length ? `<div class="lista">${contas.map((c) => {
      const e = estadoConta(c, h);
      const quem = c.responsavel === 'ambos' ? '💑' : EMO[c.responsavel] + ' ' + NOME[c.responsavel];
      return `<div class="item ${e.cls}" style="box-shadow:none;border:1px solid var(--linha)">
        <button class="marcar" data-acao="conta-feita" data-id="${c.id}" aria-label="${e.cls === 'feito' ? 'Desmarcar' : 'Marcar como feita'}: ${esc(c.titulo)}">${e.cls === 'feito' ? '✓' : ''}</button>
        <button class="corpo item-texto" data-acao="conta" data-id="${c.id}"><div class="titulo">${esc(c.titulo)}${c.valor ? ` · ${reais(c.valor)}` : ''}</div>
          <div class="info">${e.urgente ? '<b>' : ''}${e.txt}${e.urgente ? '</b>' : ''} · ${quem}</div></button>
      </div>`;
    }).join('')}</div>` : '<div class="vazio" style="padding:6px">Nenhuma conta fixa.</div>'}
  </div>`;
}
function formConta(c) {
  const novo = !c;
  c = c || { titulo: '', dia: 10, valor: '', responsavel: 'ambos', antecedencia: 1, detalhes: '' };
  abrirModal(`<h2>${novo ? 'Nova conta fixa' : esc(c.titulo)}</h2>
    <p style="color:var(--suave);font-size:13px;margin-top:4px">Aparece aqui e no "bom dia" do WhatsApp, com antecedência, até alguém marcar como feita no mês.</p>
    <form>
      <div class="campo"><label for="k-t">O que é</label><input id="k-t" name="titulo" required value="${esc(c.titulo)}" placeholder="ex.: Pagar a parcela do casamento"></div>
      <div class="linha2">
        <div class="campo"><label for="k-d">Todo dia</label><input id="k-d" name="dia" type="number" min="1" max="28" required value="${esc(c.dia)}"></div>
        <div class="campo"><label for="k-v">Valor (opcional)</label><input id="k-v" name="valor" type="number" min="0" step="0.01" inputmode="decimal" value="${esc(c.valor ?? '')}"></div>
      </div>
      <div class="linha2">
        <div class="campo"><label for="k-r">Quem cuida</label><select id="k-r" name="responsavel">${[['otavio', 'Otávio'], ['luisa', 'Luísa'], ['ambos', 'Os dois']].map(([v, t]) => `<option value="${v}" ${v === c.responsavel ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div class="campo"><label for="k-a">Avisar antes</label><select id="k-a" name="antecedencia">${[0, 1, 2, 3, 5].map((n) => `<option value="${n}" ${Number(c.antecedencia) === n ? 'selected' : ''}>${n === 0 ? 'só no dia' : n === 1 ? '1 dia antes' : n + ' dias antes'}</option>`).join('')}</select></div>
      </div>
      <div class="campo"><label for="k-det">Detalhes</label><textarea id="k-det" name="detalhes">${esc(c.detalhes || '')}</textarea></div>
      <div class="acoes"><button type="button" class="botao sec" data-acao="fechar">Cancelar</button><button class="botao" type="submit" value="salvar">Salvar</button></div>
      ${novo ? '' : '<div class="acoes"><button class="botao perigo" type="submit" value="apagar" formnovalidate>Apagar conta</button></div>'}
    </form>`, async (f, botao) => {
    if (botao === 'apagar') {
      if (!confirm('Apagar esta conta fixa?')) throw new Error('cancelado');
      await api.apagar('contas_fixas', c.id);
      st.dados.contas = st.dados.contas.filter((x) => x.id !== c.id);
      return;
    }
    const campos = { titulo: f.titulo.value.trim(), dia: Number(f.dia.value), valor: f.valor.value === '' ? null : Number(f.valor.value), responsavel: f.responsavel.value, antecedencia: Number(f.antecedencia.value), detalhes: f.detalhes.value || null, ativa: true };
    if (novo) { const n = await api.inserir('contas_fixas', campos); st.dados.contas = [...st.dados.contas, n].sort((a, b) => a.dia - b.dia); }
    else { await api.atualizar('contas_fixas', c.id, campos); st.dados.contas = st.dados.contas.map((x) => (x.id === c.id ? { ...x, ...campos } : x)).sort((a, b) => a.dia - b.dia); }
  });
}

// ---------- PRÊMIOS ----------
function vPremios() {
  const grupos = [['semana', '🗓️ Da semana', 'pequeno, mas que dá vontade'], ['mes', '📅 Do mês', 'um programa'], ['ano', '🏆 Do ano', 'o grande']];
  return `${topo('Prêmios', 'quem perde paga ou faz')}
    ${grupos.map(([id, t, sub]) => {
      const l = st.dados.premios.filter((x) => x.periodo === id);
      return `<div class="secao"><h2>${t}</h2><span class="sub">${sub}</span></div>
      <div class="cartao">${l.map((x) => `<div class="premio"><span>${x.secreto ? '🔒 ' : ''}${esc(x.descricao)}${x.secreto ? ` <small style="color:var(--suave)">(secreto até ${P.formatarData(x.revelar_em || '2027-12-31')})</small>` : ''}</span>
        <button class="x" data-acao="apagar-premio" data-id="${x.id}" aria-label="Apagar">×</button></div>`).join('')
        || `<div class="vazio" style="padding:8px">${id === 'ano' ? 'O prêmio do ano pode ser secreto: só quem cadastrar vê até 31/12.' : 'Nenhum prêmio ainda.'}</div>`}
        <button class="mais" data-acao="novo-premio" data-per="${id}">+ Adicionar</button></div>`;
    }).join('')}
    <div class="secao"><h2>Como funciona</h2></div>
    <div class="cartao" style="font-size:14px">
      <p style="margin-top:0">• Cada um tem o próprio plano. Ganha quem cumprir a <b>maior porcentagem</b> do próprio plano (empate: mais pontos).</p>
      <p>• Metas do casal dão pontos para os dois.</p>
      <p>• <b>Semana perfeita</b> (toda a rotina da semana cumprida): +5 automático. Mês inteiro sem doce: +10.</p>
      <p style="margin-bottom:0">• A semana fecha domingo à noite e o mês no dia 1. O bot manda o resultado no grupo.</p>
    </div>`;
}

// ======================= ações =======================
async function inserirRegistro(m, extra = {}) {
  const pessoa = m.dono === 'casal' ? st.ver : m.dono;
  const novo = await api.inserir('registros', { meta_id: m.id, pessoa_id: pessoa, data: st.dia, quantidade: 1, origem: 'app', ...extra });
  st.dados.registros = [...st.dados.registros, novo];
}
async function apagarRegistro(id) {
  await api.apagar('registros', id);
  st.dados.registros = st.dados.registros.filter((r) => r.id !== id);
}
const meta = (id) => st.dados.metas.find((m) => m.id === id);

const acoes = {
  aba: ({ id }) => { st.aba = id; history.replaceState(null, '', '#' + id); desenhar(); scrollTo(0, 0); },
  ver: ({ p }) => { st.ver = p; desenhar(); },
  filtro: ({ p }) => { st.filtro = p; desenhar(); },
  dia: ({ n }) => { st.dia = P.addDias(st.dia, Number(n)); desenhar(); },
  per: ({ id }) => { st.per = id; desenhar(); },
  conq: ({ p }) => { st.conq = p; desenhar(); },
  casa: ({ id }) => { st.casa = id; desenhar(); },
  conta: ({ id }) => formConta(id ? st.dados.contas.find((c) => c.id === id) : null),
  async 'conta-feita'({ id }) {
    const c = st.dados.contas.find((x) => x.id === id);
    const mes = hoje().slice(0, 7);
    const feito_mes = c.feito_mes === mes ? null : mes;
    await api.atualizar('contas_fixas', id, { feito_mes });
    st.dados.contas = st.dados.contas.map((x) => (x.id === id ? { ...x, feito_mes } : x));
    if (feito_mes) aviso('Feito ✅ O lembrete deste mês para.');
    desenhar();
  },
  orcamento: () => formNumero('Orçamento do casamento', 'Valor total (R$)', 'orcamento', ajuste('orcamento')?.valor),
  'meta-convidados': () => formNumero('Meta de convidados', 'Quantas pessoas no máximo', 'convidados_meta', ajuste('convidados_meta')?.valor),
  fornecedor: ({ id }) => formFornecedor(id ? st.dados.fornecedores.find((f) => f.id === id) : null),
  async pagar({ id }) {
    const c = { pago: true, pago_em: hoje() };
    await api.atualizar('pagamentos', id, c);
    st.dados.pagamentos = st.dados.pagamentos.map((x) => (x.id === id ? { ...x, ...c } : x));
    aviso('Pagamento registrado ✅'); desenhar();
  },
  'filtro-conv': ({ id }) => { st.filtroConv = id; desenhar(); },
  convidado: ({ id }) => formConvidado(id ? st.dados.convidados.find((c) => c.id === id) : null),
  'varios-convidados': () => formConvidado(null, true),
  async 'status-conv'({ id }) {
    const c = st.dados.convidados.find((x) => x.id === id);
    const prox = { pendente: 'sim', sim: 'nao', nao: 'pendente' }[c.confirmado];
    await api.atualizar('convidados', id, { confirmado: prox });
    st.dados.convidados = st.dados.convidados.map((x) => (x.id === id ? { ...x, confirmado: prox } : x)); desenhar();
  },
  async 'convite-conv'({ id }) {
    const c = st.dados.convidados.find((x) => x.id === id);
    await api.atualizar('convidados', id, { convite_enviado: !c.convite_enviado });
    st.dados.convidados = st.dados.convidados.map((x) => (x.id === id ? { ...x, convite_enviado: !c.convite_enviado } : x)); desenhar();
  },
  ref: ({ n }) => { moverRef(Number(n)); desenhar(); },
  async alternar({ meta: id }) {
    const m = meta(id);
    const r = regsDe(m, st.ver).find((x) => x.data === st.dia);
    if (r) await apagarRegistro(r.id); else { await inserirRegistro(m); aviso(`+${num(m.pontos)} pts 🎉`); }
    desenhar();
  },
  async mais({ meta: id }) { const m = meta(id); await inserirRegistro(m); aviso(`+${num(m.pontos)} pts 🎉`); desenhar(); },
  async menos({ meta: id, tipo }) {
    const m = meta(id); const [a, b] = P.periodo(tipo, st.dia);
    const rs = regsDe(m, st.ver).filter((r) => r.data >= a && r.data <= b).sort((x, y) => (x.data === st.dia ? 1 : x.data < y.data ? -1 : 1));
    if (rs.length) await apagarRegistro(rs[rs.length - 1].id);
    desenhar();
  },
  async checklist({ meta: id }) {
    const m = meta(id);
    const rs = st.dados.registros.filter((r) => r.meta_id === id);
    if (rs.length) { for (const r of rs) await apagarRegistro(r.id); }
    else {
      const novo = await api.inserir('registros', { meta_id: id, pessoa_id: st.eu, data: hoje(), quantidade: 1, origem: 'app' });
      st.dados.registros = [...st.dados.registros, novo];
      aviso(hoje() >= m.inicio ? `✅ Pronto! +${num(m.pontos)} pts pros dois` : '✅ Marcado como pronto');
    }
    desenhar();
  },
  'editar-meta': ({ meta: id }) => formMeta(meta(id)),
  'nova-meta': () => formMeta({ dono: st.filtro, area: 'espiritual', frequencia: 'diaria', alvo: 1, pontos: 1, inicio: '2027-01-01', fim: '2027-12-31', direcao: 'baixar' }),
  'novo-item': () => formMeta({ dono: 'casal', area: 'casamento', frequencia: 'unica', alvo: 1, pontos: 5, inicio: '2027-01-01', fim: '2027-10-12', prazo: '2027-09-30', checklist: true, responsavel: 'ambos', direcao: 'baixar' }),
  'novo-premio': ({ per }) => formPremio(per),
  async 'apagar-premio'({ id }) { if (!confirm('Apagar este prêmio?')) return; await api.apagar('premios', id); st.dados.premios = st.dados.premios.filter((x) => x.id !== id); desenhar(); },
  'novo-bonus': () => formBonus(),
  async 'apagar-bonus'({ id }) { if (!confirm('Apagar este bônus?')) return; await api.apagar('bonus', id); st.dados.bonus = st.dados.bonus.filter((x) => x.id !== id); desenhar(); },
  menu: () => abrirMenu(),
  fechar: () => fecharModal(),
};

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-acao]');
  if (!el || st.ocupado) return;
  if (el.closest('#modal') && el.dataset.acao !== 'fechar') return;
  const fn = acoes[el.dataset.acao];
  if (!fn) return;
  st.ocupado = true;
  try { await fn(el.dataset, el); } catch (er) { falhou(er); } finally { st.ocupado = false; }
});
document.addEventListener('input', (e) => {
  if (e.target.id !== 'busca-conv') return;
  st.buscaConv = e.target.value;
  const pos = e.target.selectionStart;
  desenhar();
  const el = document.getElementById('busca-conv');
  if (el) { el.focus(); el.setSelectionRange(pos, pos); }
});
document.addEventListener('submit', async (e) => {
  const f = e.target.closest('[data-form="medida"]');
  if (!f) return;
  e.preventDefault();
  const v = parseFloat(String(f.valor.value).replace(',', '.'));
  if (!v) return aviso('Digite o valor');
  const m = meta(f.dataset.meta);
  try {
    const sem = regsDe(m, st.ver).find((r) => r.data >= P.inicioSemana(st.dia) && r.data <= P.fimSemana(st.dia));
    if (sem) {
      await api.atualizar('registros', sem.id, { valor: v, data: st.dia });
      st.dados.registros = st.dados.registros.map((r) => (r.id === sem.id ? { ...r, valor: v, data: st.dia } : r));
    } else await inserirRegistro(m, { valor: v });
    const ok = P.medidaOk(m, { valor: v, data: st.dia });
    aviso(ok ? `No ritmo! +${num(m.pontos)} pts 💪` : 'Anotado. Bora pra próxima semana! 💪');
    desenhar();
  } catch (er) { falhou(er); }
});

// ======================= modais =======================
function abrirModal(html, aoEnviar) {
  $modal.innerHTML = `<div class="folha" role="dialog" aria-modal="true">${html}</div>`;
  $modal.hidden = false;
  $modal.onclick = (e) => { if (e.target === $modal) fecharModal(); };
  const f = $modal.querySelector('form');
  if (f && aoEnviar) f.onsubmit = async (e) => { e.preventDefault(); try { await aoEnviar(f, e.submitter?.value); fecharModal(); desenhar(); } catch (er) { falhou(er); } };
  $modal.querySelector('input, select, textarea')?.focus();
}
function fecharModal() { $modal.hidden = true; $modal.innerHTML = ''; }

function formMeta(m) {
  const novo = !m.id;
  const opt = (obj, atual) => Object.entries(obj).map(([v, t]) => `<option value="${v}" ${v === atual ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const areas = Object.fromEntries(Object.entries(AREAS).map(([k, a]) => [k, `${a.emoji} ${a.nome}`]));
  abrirModal(`
    <h2>${novo ? 'Nova meta' : 'Editar meta'}</h2><p style="color:var(--suave);font-size:13px;margin-top:4px">Mudanças valem para o placar inteiro, inclusive o que já passou.</p>
    <form>
      <div class="campo"><label for="f-titulo">Nome</label><input id="f-titulo" name="titulo" required value="${esc(m.titulo)}"></div>
      <div class="linha2">
        <div class="campo"><label for="f-dono">De quem</label><select id="f-dono" name="dono">${opt(NOME, m.dono)}</select></div>
        <div class="campo"><label for="f-area">Área</label><select id="f-area" name="area">${opt(areas, m.area)}</select></div>
      </div>
      <div class="campo"><label for="f-freq">Tipo</label><select id="f-freq" name="frequencia">${opt(FREQ, m.frequencia)}</select></div>
      <div class="campo" data-so="diaria semanal medida"><label>Dias da semana <small>(vazio = todos)</small></label>
        <div class="dias">${P.DIAS.map((d, i) => `<label><input type="checkbox" name="dias" value="${i}" ${m.dias_semana?.includes(i) ? 'checked' : ''}>${d}</label>`).join('')}</div></div>
      <div class="linha2">
        <div class="campo" data-so="semanal mensal"><label for="f-alvo">Quantas vezes</label><input id="f-alvo" name="alvo" type="number" min="1" step="1" value="${esc(m.alvo ?? 1)}"></div>
        <div class="campo"><label for="f-pontos">Pontos por vez</label><input id="f-pontos" name="pontos" type="number" min="0" step="0.5" value="${esc(m.pontos ?? 1)}"></div>
      </div>
      <div class="linha2" data-so="medida">
        <div class="campo"><label for="f-vi">Valor inicial</label><input id="f-vi" name="valor_inicial" type="number" step="0.1" value="${esc(m.valor_inicial ?? '')}"></div>
        <div class="campo"><label for="f-va">Valor alvo</label><input id="f-va" name="valor_alvo" type="number" step="0.1" value="${esc(m.valor_alvo ?? '')}"></div>
      </div>
      <div class="linha2" data-so="medida">
        <div class="campo"><label for="f-dir">Objetivo</label><select id="f-dir" name="direcao">${opt({ baixar: 'Baixar (ou manter até)', subir: 'Subir' }, m.direcao)}</select></div>
        <div class="campo"><label for="f-un">Unidade</label><input id="f-un" name="unidade" value="${esc(m.unidade ?? '')}" placeholder="kg, cm…"></div>
      </div>
      <div class="campo" data-so="unica"><label for="f-prazo">Prazo</label><input id="f-prazo" name="prazo" type="date" value="${esc(m.prazo ?? '')}"></div>
      <div class="linha2">
        <div class="campo"><label for="f-ini">Começa</label><input id="f-ini" name="inicio" type="date" required value="${esc(m.inicio)}"></div>
        <div class="campo"><label for="f-fim">Termina</label><input id="f-fim" name="fim" type="date" required value="${esc(m.fim)}"></div>
      </div>
      <div class="campo"><label for="f-ano">Meta do ano (texto)</label><input id="f-ano" name="meta_ano" value="${esc(m.meta_ano ?? '')}" placeholder="ex.: 12 livros"></div>
      <div class="campo"><label for="f-desc">Detalhes e regras</label><textarea id="f-desc" name="descricao">${esc(m.descricao ?? '')}</textarea></div>
      <div class="acoes"><button type="button" class="botao sec" data-acao="fechar">Cancelar</button><button class="botao" type="submit" value="salvar">Salvar</button></div>
      ${novo ? '' : '<div class="acoes"><button class="botao perigo" type="submit" value="arquivar" formnovalidate>Arquivar meta</button></div>'}
    </form>`, async (f, botao) => {
    if (botao === 'arquivar') {
      if (!confirm('Arquivar esta meta? Ela sai do app e do placar (o histórico fica guardado).')) throw new Error('cancelado');
      await api.atualizar('metas', m.id, { ativa: false });
      st.dados.metas = st.dados.metas.map((x) => (x.id === m.id ? { ...x, ativa: false } : x));
      return;
    }
    const fd = new FormData(f);
    const n = (k) => (fd.get(k) === '' || fd.get(k) == null ? null : Number(fd.get(k)));
    const freq = fd.get('frequencia');
    const campos = {
      titulo: fd.get('titulo').trim(), dono: fd.get('dono'), area: fd.get('area'), frequencia: freq,
      dias_semana: ['diaria', 'semanal', 'medida'].includes(freq) && fd.getAll('dias').length ? fd.getAll('dias').map(Number) : null,
      alvo: ['semanal', 'mensal'].includes(freq) ? n('alvo') || 1 : 1, pontos: n('pontos') ?? 0,
      valor_inicial: freq === 'medida' ? n('valor_inicial') : null, valor_alvo: freq === 'medida' ? n('valor_alvo') : null,
      direcao: fd.get('direcao') || 'baixar', unidade: fd.get('unidade') || null,
      prazo: freq === 'unica' ? fd.get('prazo') || null : null,
      inicio: fd.get('inicio'), fim: fd.get('fim'), meta_ano: fd.get('meta_ano') || null, descricao: fd.get('descricao') || null,
      checklist: !!m.checklist, responsavel: m.responsavel ?? null,
    };
    if (freq === 'medida' && (campos.valor_inicial == null || campos.valor_alvo == null)) throw new Error('Preencha valor inicial e alvo');
    if (novo) {
      const criado = await api.inserir('metas', { ...campos, ordem: st.dados.metas.length, ativa: true });
      st.dados.metas = [...st.dados.metas, criado];
    } else {
      await api.atualizar('metas', m.id, campos);
      st.dados.metas = st.dados.metas.map((x) => (x.id === m.id ? { ...x, ...campos } : x));
    }
  });
  const sel = $modal.querySelector('[name="frequencia"]');
  const mostrar = () => $modal.querySelectorAll('[data-so]').forEach((el) => (el.hidden = !el.dataset.so.split(' ').includes(sel.value)));
  sel.onchange = mostrar; mostrar();
}

function formPremio(per) {
  abrirModal(`<h2>Novo prêmio</h2>
    <form>
      <div class="campo"><label for="p-per">Para</label><select id="p-per" name="periodo">
        <option value="semana" ${per === 'semana' ? 'selected' : ''}>Quem ganhar a semana</option>
        <option value="mes" ${per === 'mes' ? 'selected' : ''}>Quem ganhar o mês</option>
        <option value="ano" ${per === 'ano' ? 'selected' : ''}>Quem ganhar o ano</option></select></div>
      <div class="campo"><label for="p-desc">Prêmio</label><input id="p-desc" name="descricao" required></div>
      <label style="display:flex;gap:8px;align-items:center;margin-bottom:12px"><input type="checkbox" name="secreto"> Secreto (só eu vejo até 31/12)</label>
      <div class="acoes"><button type="button" class="botao sec" data-acao="fechar">Cancelar</button><button class="botao" type="submit">Salvar</button></div>
    </form>`, async (f) => {
    const novo = await api.inserir('premios', { periodo: f.periodo.value, descricao: f.descricao.value.trim(), secreto: f.secreto.checked, revelar_em: '2027-12-31' });
    st.dados.premios = [...st.dados.premios, novo];
  });
}

function formBonus() {
  abrirModal(`<h2>Dar bônus</h2>
    <form>
      <div class="campo"><label for="b-p">Para</label><select id="b-p" name="pessoa_id">${P.PESSOAS.map((p) => `<option value="${p}">${EMO[p]} ${NOME[p]}</option>`).join('')}</select></div>
      <div class="linha2"><div class="campo"><label for="b-pts">Pontos</label><input id="b-pts" name="pontos" type="number" step="1" value="50" required></div>
        <div class="campo"><label for="b-data">Data</label><input id="b-data" name="data" type="date" value="${hoje()}" required></div></div>
      <div class="campo"><label for="b-motivo">Motivo</label><input id="b-motivo" name="motivo" required placeholder="ex.: Meta do ano cumprida: 12 livros"></div>
      <div class="acoes"><button type="button" class="botao sec" data-acao="fechar">Cancelar</button><button class="botao" type="submit">Dar bônus</button></div>
    </form>`, async (f) => {
    const novo = await api.inserir('bonus', { pessoa_id: f.pessoa_id.value, pontos: Number(f.pontos.value), data: f.data.value, motivo: f.motivo.value.trim() });
    st.dados.bonus = [...st.dados.bonus, novo];
  });
}

function abrirMenu() {
  abrirModal(`<h2>${EMO[st.eu]} ${NOME[st.eu]}</h2>
    ${DEMO ? '<p style="color:var(--suave)">Você está no <b>modo demonstração</b>: os dados são de exemplo e ficam só neste navegador. O "hoje" foi fixado em 20/01/2027 para mostrar o jogo andando.</p>' : ''}
    <div class="cartao plano"><b>📱 WhatsApp</b><p style="margin:6px 0 0;font-size:14px;color:var(--suave)">No grupo "Nosso 2027", é só contar pro bot: "treinei hoje", "li o capítulo", "pesei 60,4", "como tá o placar?". Ele responde em até 1 minuto.</p></div>
    ${DEMO ? '' : `<div class="cartao plano"><b>🔑 Senha</b>
      <div class="acoes"><button class="botao sec" id="trocar-senha">Trocar minha senha</button></div>
      <div class="acoes"><button class="botao sec" id="gerar-codigo">Gerar código de senha pra ${NOME[st.eu === 'otavio' ? 'luisa' : 'otavio']}</button></div>
      <div id="codigo-gerado" style="font-size:14px;margin-top:8px"></div></div>`}
    <div class="acoes"><button class="botao sec" data-acao="fechar">Fechar</button><button class="botao perigo" id="sair">${DEMO ? 'Reiniciar demonstração' : 'Sair'}</button></div>`);
  document.getElementById('sair').onclick = async () => { fecharModal(); await api.sair(); iniciar(); };
  if (DEMO) return;
  document.getElementById('gerar-codigo').onclick = async () => {
    try {
      const { codigo, para } = await api.codigoSenha();
      document.getElementById('codigo-gerado').innerHTML = `Código pra ${NOME[para]}: <b style="font-size:20px;letter-spacing:2px">${esc(codigo)}</b><br><span style="color:var(--suave)">Vale 30 minutos. Na tela de login, ${NOME[para]} toca em "Esqueci a senha".</span>`;
    } catch (e) { falhou(e); }
  };
  document.getElementById('trocar-senha').onclick = () => {
    abrirModal(`<h2>Trocar minha senha</h2>
      <form>
        <div class="campo"><label for="t-s1">Nova senha</label><input id="t-s1" name="s1" type="password" autocomplete="new-password" minlength="6" required></div>
        <div class="campo"><label for="t-s2">Repita a senha</label><input id="t-s2" name="s2" type="password" autocomplete="new-password" minlength="6" required></div>
        <div class="acoes"><button type="button" class="botao sec" data-acao="fechar">Cancelar</button><button class="botao" type="submit">Salvar</button></div>
      </form>`, async (f) => {
      if (f.s1.value !== f.s2.value) throw new Error('As senhas não são iguais');
      await api.trocarSenha(f.s1.value);
      aviso('Senha trocada ✅');
    });
  };
}

addEventListener('hashchange', () => {
  const h = location.hash.slice(1);
  if (st.dados && st.eu && ABAS.some(([id]) => id === h) && h !== st.aba) { st.aba = h; fecharModal(); desenhar(); scrollTo(0, 0); }
});

iniciar();
