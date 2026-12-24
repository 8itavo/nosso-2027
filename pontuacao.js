// Regras de pontuação do jogo 2027 — usado pelo app e pelo bot (mesmo arquivo).
// Datas são sempre strings 'YYYY-MM-DD' no fuso de Brasília.

export const CASAMENTO = '2027-10-12';
export const PESSOAS = ['otavio', 'luisa'];
export const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
export const DIAS_LONGO = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

// ---------- datas ----------
const D = (iso) => new Date(iso + 'T00:00:00Z');
const iso = (d) => d.toISOString().slice(0, 10);

export function hojeISO(agora = new Date()) {
  // Brasília = UTC-3 (sem horário de verão)
  return iso(new Date(agora.getTime() - 3 * 3600 * 1000));
}
export const addDias = (s, n) => iso(new Date(D(s).getTime() + n * 86400000));
export const diffDias = (a, b) => Math.round((D(b) - D(a)) / 86400000); // b - a
export const diaSemana = (s) => D(s).getUTCDay();
export const inicioSemana = (s) => addDias(s, -((diaSemana(s) + 6) % 7)); // segunda
export const fimSemana = (s) => addDias(inicioSemana(s), 6);
export const inicioMes = (s) => s.slice(0, 8) + '01';
export function fimMes(s) {
  const d = D(inicioMes(s));
  d.setUTCMonth(d.getUTCMonth() + 1);
  return addDias(iso(d), -1);
}
export const diasNoMes = (s) => Number(fimMes(s).slice(8, 10));
export function inicioTrimestre(s) {
  const m = Number(s.slice(5, 7));
  const t = Math.floor((m - 1) / 3) * 3 + 1;
  return `${s.slice(0, 4)}-${String(t).padStart(2, '0')}-01`;
}
export const fimTrimestre = (s) => fimMes(addDias(inicioTrimestre(s), 62));
export const inicioSemestre = (s) => `${s.slice(0, 4)}-${Number(s.slice(5, 7)) <= 6 ? '01' : '07'}-01`;
export const fimSemestre = (s) => (Number(s.slice(5, 7)) <= 6 ? `${s.slice(0, 4)}-06-30` : `${s.slice(0, 4)}-12-31`);
export const inicioAno = (s) => `${s.slice(0, 4)}-01-01`;
export const fimAno = (s) => `${s.slice(0, 4)}-12-31`;
const max = (a, b) => (a > b ? a : b);
const min = (a, b) => (a < b ? a : b);

export function periodo(tipo, ref) {
  switch (tipo) {
    case 'semana': return [inicioSemana(ref), fimSemana(ref)];
    case 'mes': return [inicioMes(ref), fimMes(ref)];
    case 'trimestre': return [inicioTrimestre(ref), fimTrimestre(ref)];
    case 'semestre': return [inicioSemestre(ref), fimSemestre(ref)];
    default: return [inicioAno(ref), fimAno(ref)];
  }
}

export function formatarData(s, comAno = false) {
  const [y, m, d] = s.split('-');
  return comAno ? `${d}/${m}/${y}` : `${d}/${m}`;
}
export const diasParaCasamento = (hoje) => diffDias(hoje, CASAMENTO);

// ---------- metas ----------
export const pessoasDaMeta = (m) => (m.dono === 'casal' ? PESSOAS : [m.dono]);
const agendado = (m, s) => !m.dias_semana || m.dias_semana.length === 0 || m.dias_semana.includes(diaSemana(s));

const _indice = new WeakMap();
function porMeta(registros) {
  let idx = _indice.get(registros);
  if (!idx) {
    idx = new Map();
    for (const r of registros) {
      if (!idx.has(r.meta_id)) idx.set(r.meta_id, []);
      idx.get(r.meta_id).push(r);
    }
    _indice.set(registros, idx);
  }
  return idx;
}
export function regsDaMeta(m, pessoa, registros) {
  const rs = porMeta(registros).get(m.id) || [];
  return m.dono === 'casal' ? rs : rs.filter((r) => r.pessoa_id === pessoa);
}

export function alvoMedida(m, s) {
  const total = Math.max(1, diffDias(m.inicio, m.fim));
  const f = Math.min(1, Math.max(0, diffDias(m.inicio, s) / total));
  return Number(m.valor_inicial) + (Number(m.valor_alvo) - Number(m.valor_inicial)) * f;
}
export function medidaOk(m, r) {
  if (r.valor == null) return false;
  const alvo = alvoMedida(m, r.data);
  return m.direcao === 'subir' ? Number(r.valor) >= alvo - 0.05 : Number(r.valor) <= alvo + 0.05;
}

function porPeriodo(regs, chaveFn) {
  const g = new Map();
  for (const r of regs) {
    const k = chaveFn(r.data);
    if (!g.has(k)) g.set(k, []);
    g.get(k).push(r);
  }
  return g;
}
const soma = (rs) => rs.reduce((t, r) => t + Number(r.quantidade ?? 1), 0);

/**
 * Resultado de uma meta para uma pessoa num intervalo [a, b].
 * feito/previsto em unidades (dias, treinos, livros...), pontos/possiveis em pontos.
 * `possiveis` conta só até `hoje` (o que já era pra ter sido feito).
 */
export function resultadoMeta(m, pessoa, registros, a, b, hoje) {
  const ini = max(a, m.inicio), fim = min(b, m.fim);
  const out = { feito: 0, previsto: 0, pontos: 0, possiveis: 0 };
  const regsAll = regsDaMeta(m, pessoa, registros);

  if (m.frequencia === 'unica') {
    const prazo = m.prazo || m.fim;
    const feitoReg = regsAll.filter((r) => r.data >= m.inicio).sort((x, y) => (x.data < y.data ? -1 : 1))[0];
    if (feitoReg) {
      if (feitoReg.data >= a && feitoReg.data <= b) {
        out.feito = 1; out.previsto = 1; out.possiveis = Number(m.pontos);
        out.pontos = feitoReg.data <= prazo ? Number(m.pontos) : Math.round(Number(m.pontos) / 2);
      }
    } else if (prazo >= a && prazo <= b) {
      out.previsto = 1;
      if (prazo <= hoje) out.possiveis = Number(m.pontos);
    }
    return out;
  }
  if (ini > fim) return out;
  const regs = regsAll.filter((r) => r.data >= ini && r.data <= fim);
  const pts = Number(m.pontos), alvo = Number(m.alvo || 1);
  const fimCap = min(fim, hoje);

  // previsto (período todo) e possíveis (até hoje)
  const nDias = m.dias_semana && m.dias_semana.length ? m.dias_semana.length : 7;
  for (let d = ini; d <= fim; d = addDias(d, 1)) {
    let u = 0;
    if (m.frequencia === 'diaria') u = agendado(m, d) ? 1 : 0;
    else if (m.frequencia === 'semanal' || m.frequencia === 'medida') u = agendado(m, d) ? alvo / nDias : 0;
    else if (m.frequencia === 'mensal') u = alvo / diasNoMes(d);
    out.previsto += u;
    if (d <= fimCap) out.possiveis += u * pts;
  }

  if (m.frequencia === 'diaria') {
    const dias = new Set(regs.filter((r) => agendado(m, r.data)).map((r) => r.data));
    out.feito = dias.size;
    out.pontos = dias.size * pts;
  } else if (m.frequencia === 'semanal') {
    for (const rs of porPeriodo(regs, inicioSemana).values()) {
      const q = Math.min(soma(rs), alvo);
      out.feito += q; out.pontos += q * pts;
    }
  } else if (m.frequencia === 'mensal') {
    for (const rs of porPeriodo(regs, inicioMes).values()) {
      const q = Math.min(soma(rs), alvo);
      out.feito += q; out.pontos += q * pts;
    }
  } else if (m.frequencia === 'medida') {
    for (const rs of porPeriodo(regs, inicioSemana).values()) {
      if (rs.some((r) => medidaOk(m, r))) { out.feito += 1; out.pontos += pts; }
    }
  }
  out.previsto = Math.round(out.previsto * 10) / 10;
  return out;
}

// Semana perfeita olha só a rotina da semana (diárias, semanais e medidas);
// metas do mês e itens únicos entram nos pontos, mas não no "perfeito".
const ROTINA = ['diaria', 'semanal', 'medida'];

/** Bônus automáticos: semana perfeita (+5) e mês completo de metas com bonus_mes. */
function bonusAutomaticos(dados, a, b, hoje) {
  const lista = [];
  // semana perfeita: semanas completas (segunda dentro do intervalo e domingo já passou)
  for (let seg = inicioSemana(a) < a ? addDias(inicioSemana(a), 7) : a; seg <= b; seg = addDias(seg, 7)) {
    const dom = addDias(seg, 6);
    if (dom >= hoje) break;
    const r = calcular(dados, seg, dom, hoje, { semBonusAuto: true });
    for (const p of PESSOAS) {
      const ro = r[p].rotina;
      if (ro.possiveis > 0 && ro.pontos >= ro.possiveis - 0.01) {
        lista.push({ pessoa_id: p, data: dom, pontos: 5, motivo: `Semana perfeita (${formatarData(seg)}–${formatarData(dom)})`, auto: true });
      }
    }
  }
  // mês completo
  for (let m1 = inicioMes(a) < a ? inicioMes(addDias(fimMes(a), 1)) : a; m1 <= b; m1 = addDias(fimMes(m1), 1)) {
    const ult = fimMes(m1);
    if (ult >= hoje) break;
    for (const m of dados.metas.filter((x) => x.ativa !== false && Number(x.bonus_mes) > 0)) {
      if (m.inicio > ult || m.fim < m1) continue;
      for (const p of pessoasDaMeta(m)) {
        const r = resultadoMeta(m, p, dados.registros, m1, ult, hoje);
        if (r.possiveis > 0 && r.pontos >= r.possiveis - 0.01) {
          lista.push({ pessoa_id: p, data: ult, pontos: Number(m.bonus_mes), motivo: `${m.titulo}: ${MESES[Number(m1.slice(5, 7)) - 1]} completo`, auto: true });
        }
      }
    }
  }
  return lista;
}

/**
 * Placar de um intervalo. Retorna { otavio: {...}, luisa: {...}, lider }.
 * Quem lidera é quem cumpriu a maior % do próprio plano; empate → mais pontos.
 */
export function calcular(dados, a, b, hoje, opts = {}) {
  const res = {};
  for (const p of PESSOAS) res[p] = { pontos: 0, possiveis: 0, bonus: 0, total: 0, pct: null, porArea: {}, bonusLista: [], rotina: { pontos: 0, possiveis: 0 } };
  for (const m of dados.metas) {
    if (m.ativa === false) continue;
    for (const p of pessoasDaMeta(m)) {
      const r = resultadoMeta(m, p, dados.registros, a, b, hoje);
      res[p].pontos += r.pontos;
      res[p].possiveis += r.possiveis;
      if (ROTINA.includes(m.frequencia)) { res[p].rotina.pontos += r.pontos; res[p].rotina.possiveis += r.possiveis; }
      const ar = (res[p].porArea[m.area] ||= { pontos: 0, possiveis: 0 });
      ar.pontos += r.pontos; ar.possiveis += r.possiveis;
    }
  }
  const bonus = [
    ...(dados.bonus || []).filter((x) => x.data >= a && x.data <= b),
    ...(opts.semBonusAuto ? [] : bonusAutomaticos(dados, a, b, hoje)),
  ];
  for (const x of bonus) {
    if (!res[x.pessoa_id]) continue;
    res[x.pessoa_id].bonus += Number(x.pontos);
    res[x.pessoa_id].bonusLista.push(x);
  }
  for (const p of PESSOAS) {
    const r = res[p];
    r.pontos = Math.round(r.pontos * 10) / 10;
    r.possiveis = Math.round(r.possiveis * 10) / 10;
    r.total = Math.round((r.pontos + r.bonus) * 10) / 10;
    r.pct = r.possiveis > 0 ? Math.round((1000 * r.pontos) / r.possiveis) / 10 : null;
  }
  const [o, l] = [res.otavio, res.luisa];
  const po = o.pct ?? -1, pl = l.pct ?? -1;
  res.lider = po === pl ? (o.total === l.total ? null : o.total > l.total ? 'otavio' : 'luisa') : po > pl ? 'otavio' : 'luisa';
  if (po < 0 && pl < 0 && o.total === l.total) res.lider = null;
  return res;
}

/** Sequência de dias seguidos (metas diárias). Se hoje ainda não foi feito, conta até ontem. */
export function sequencia(m, pessoa, registros, hoje) {
  const dias = new Set(regsDaMeta(m, pessoa, registros).map((r) => r.data));
  let d = dias.has(hoje) ? hoje : addDias(hoje, -1);
  let n = 0;
  while (d >= m.inicio) {
    if (!agendado(m, d)) { d = addDias(d, -1); continue; }
    if (!dias.has(d)) break;
    n++; d = addDias(d, -1);
  }
  return n;
}

/** O que está previsto para uma pessoa num dia (para lembretes e tela Hoje). */
export function previstoNoDia(dados, pessoa, dia) {
  const itens = [];
  for (const m of dados.metas) {
    if (m.ativa === false || !pessoasDaMeta(m).includes(pessoa)) continue;
    if (m.frequencia === 'unica' || dia < m.inicio || dia > m.fim) continue;
    const regs = regsDaMeta(m, pessoa, dados.registros);
    if (m.frequencia === 'diaria' && agendado(m, dia)) {
      itens.push({ meta: m, feito: regs.some((r) => r.data === dia) });
    } else if ((m.frequencia === 'semanal' || m.frequencia === 'medida') && m.dias_semana?.includes(diaSemana(dia))) {
      const sem = regs.filter((r) => r.data >= inicioSemana(dia) && r.data <= fimSemana(dia));
      const ok = m.frequencia === 'medida' ? sem.length > 0 : soma(sem) >= Number(m.alvo || 1);
      itens.push({ meta: m, feito: ok || regs.some((r) => r.data === dia) });
    }
  }
  return itens;
}

export function descreverFrequencia(m) {
  const dias = m.dias_semana?.length ? ` (${m.dias_semana.map((d) => DIAS[d]).join(', ')})` : '';
  switch (m.frequencia) {
    case 'diaria': return dias ? `Nos dias${dias}` : 'Todo dia';
    case 'semanal': return `${m.alvo}x por semana${dias}`;
    case 'mensal': return `${m.alvo} por mês`;
    case 'medida': return `Medição semanal${dias}`;
    case 'unica': return m.prazo ? `Até ${formatarData(m.prazo)}` : 'Uma vez';
    default: return '';
  }
}
