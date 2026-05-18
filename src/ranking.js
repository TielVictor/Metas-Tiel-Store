// ── FORMATAÇÃO ────────────────────────────────────────────────────────────────

function brl(v) {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// ── CÁLCULO DE COMISSÃO ───────────────────────────────────────────────────────
// Avaliado semana a semana, individualmente (não retroativo ao mês)

function calcComissaoSemana(vendaSemana, totalMes, metaSem, superSem, megaSem, regras) {
  let pct;
  if (vendaSemana >= megaSem)            pct = regras.pctMega;
  else if (vendaSemana >= superSem)      pct = regras.pctSuper;
  else if (vendaSemana >= metaSem)       pct = regras.pctMeta;
  else if (totalMes >= regras.limiar50k) pct = regras.pctMinimo50k; // limiar é sobre o total MENSAL
  else                                   pct = regras.pctMinimo;
  return { pct, comissao: vendaSemana * pct };
}

function calcNivel(vendas, metaSem, superSem, megaSem) {
  if (vendas >= megaSem)  return 'mega';
  if (vendas >= superSem) return 'super';
  if (vendas >= metaSem)  return 'meta';
  return 'abaixo';
}

// ── RENDER RANKING ────────────────────────────────────────────────────────────

async function renderRanking(anoMes) {
  const el = document.getElementById('ranking-content');
  el.innerHTML = '<div class="loading">Carregando...</div>';

  try {
    const [mesData, vendasMap] = await Promise.all([
      dbGetMes(anoMes),
      dbGetVendasMes(anoMes),
    ]);
    const cfg = window._appConfig;

    if (!mesData) {
      el.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📋</div>
          <p>Nenhum dado para <strong>${fmtMes(anoMes)}</strong>.</p>
          <p>Configure o mês na aba <em>Config</em> e clique em <em>Inicializar Maio 2026</em>.</p>
        </div>`;
      return;
    }

    const { vendedoras, regras } = cfg;
    const nVend = vendedoras.length || 1;

    const rows = vendedoras.map(v => {
      const vendasDoc = vendasMap[v.avatar] || {
        semanas: mesData.semanas.map(() => ({ venda: 0, pedidos: 0 })),
      };

      // Total mensal usado para a regra do limiar de R$50k (conforme regulamento: critério é mensal)
      const totalVendasMes = (vendasDoc.semanas || []).reduce((acc, s) => acc + (s?.venda || 0), 0);

      let totalVendas = 0, totalPedidos = 0, totalComissao = 0;

      const semanasCalc = mesData.semanas.map((sem, i) => {
        const s = vendasDoc.semanas[i] || { venda: 0, pedidos: 0 };
        const venda   = s.venda   || 0;
        const pedidos = s.pedidos || 0;
        const peso    = (mesData.pesos[i] || 0) / 100;

        const metaSem  = (mesData.meta  / nVend) * peso;
        const superSem = (mesData.super / nVend) * peso;
        const megaSem  = (mesData.mega  / nVend) * peso;

        const { pct, comissao } = calcComissaoSemana(venda, totalVendasMes, metaSem, superSem, megaSem, regras);
        const nivel = calcNivel(venda, metaSem, superSem, megaSem);

        totalVendas   += venda;
        totalPedidos  += pedidos;
        totalComissao += comissao;

        return { label: sem.label, venda, pedidos, metaSem, superSem, megaSem, pct, comissao, nivel };
      });

      const metaTotal  = mesData.meta  / nVend;
      const superTotal = mesData.super / nVend;
      const megaTotal  = mesData.mega  / nVend;
      const nivelMes   = calcNivel(totalVendas, metaTotal, superTotal, megaTotal);
      const ticketMedio = totalPedidos > 0 ? totalVendas / totalPedidos : 0;

      return { v, totalVendas, totalPedidos, totalComissao, semanasCalc, metaTotal, superTotal, megaTotal, nivelMes, ticketMedio };
    });

    rows.sort((a, b) => b.totalVendas - a.totalVendas);
    el.innerHTML = rows.map((r, idx) => buildCard(r, idx)).join('');
  } catch (err) {
    el.innerHTML = `<div class="msg-error">Erro ao carregar: ${err.message}</div>`;
  }
}

function buildCard(r, idx) {
  const { v, totalVendas, totalPedidos, totalComissao, semanasCalc, metaTotal, superTotal, megaTotal, nivelMes, ticketMedio } = r;

  const progMeta  = Math.min(100, metaTotal  > 0 ? (totalVendas / metaTotal)  * 100 : 0);
  const progSuper = Math.min(100, superTotal > 0 ? (totalVendas / superTotal) * 100 : 0);
  const progMega  = Math.min(100, megaTotal  > 0 ? (totalVendas / megaTotal)  * 100 : 0);

  const medalhas   = ['🥇', '🥈', '🥉'];
  const nivelTexto = { meta: 'Meta ✓', super: 'Supermeta ✓', mega: 'Megameta ✓', abaixo: 'Abaixo da meta' };
  const nivelCls   = { meta: 'badge-meta', super: 'badge-super', mega: 'badge-mega', abaixo: 'badge-abaixo' };

  const semanasRows = semanasCalc.map(s => `
    <tr class="sem-nivel-${s.nivel}">
      <td>${s.label}</td>
      <td>${brl(s.venda)}</td>
      <td>${brl(s.metaSem)}</td>
      <td>${brl(s.superSem)}</td>
      <td>${(s.pct * 100).toFixed(1)}%</td>
      <td class="td-comissao">${brl(s.comissao)}</td>
    </tr>
  `).join('');

  return `
    <div class="ranking-card card-${nivelMes}">
      <div class="card-header">
        <div class="avatar">${v.avatar}</div>
        <div class="card-info">
          <h2>${medalhas[idx] || ''}  ${v.nome}</h2>
          <span class="badge ${nivelCls[nivelMes]}">${nivelTexto[nivelMes]}</span>
        </div>
        <div class="card-total">
          <div class="total-valor">${brl(totalVendas)}</div>
          <div class="total-sub">${totalPedidos} pedidos</div>
        </div>
      </div>

      <div class="progress-group">
        <div class="progress-item">
          <div class="progress-label">
            <span>Meta <em>${brl(metaTotal)}</em></span>
            <span>${progMeta.toFixed(1)}%</span>
          </div>
          <div class="progress-bar"><div class="fill fill-meta" style="width:${progMeta}%"></div></div>
        </div>
        <div class="progress-item">
          <div class="progress-label">
            <span>Supermeta <em>${brl(superTotal)}</em></span>
            <span>${progSuper.toFixed(1)}%</span>
          </div>
          <div class="progress-bar"><div class="fill fill-super" style="width:${progSuper}%"></div></div>
        </div>
        <div class="progress-item">
          <div class="progress-label">
            <span>Megameta <em>${brl(megaTotal)}</em></span>
            <span>${progMega.toFixed(1)}%</span>
          </div>
          <div class="progress-bar"><div class="fill fill-mega" style="width:${progMega}%"></div></div>
        </div>
      </div>

      <div class="stats-row">
        <div class="stat">
          <span class="stat-label">Ticket Médio</span>
          <span class="stat-val">${brl(ticketMedio)}</span>
        </div>
        <div class="stat">
          <span class="stat-label">Comissão do Mês</span>
          <span class="stat-val comissao-destaque">${brl(totalComissao)}</span>
        </div>
      </div>

      <details class="semanas-detail">
        <summary>Ver detalhes por semana ▾</summary>
        <div class="table-wrap">
          <table class="semanas-table">
            <thead>
              <tr>
                <th>Semana</th>
                <th>Vendas</th>
                <th>Meta</th>
                <th>Supermeta</th>
                <th>%</th>
                <th>Comissão</th>
              </tr>
            </thead>
            <tbody>
              ${semanasRows}
              <tr class="total-row">
                <td><strong>Total</strong></td>
                <td><strong>${brl(totalVendas)}</strong></td>
                <td colspan="2"></td>
                <td></td>
                <td class="td-comissao"><strong>${brl(totalComissao)}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </div>
  `;
}
