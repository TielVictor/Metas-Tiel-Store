// ── LANÇAMENTO DE VENDAS ──────────────────────────────────────────────────────

async function renderLancamento(anoMes, semanaIdx) {
  const el = document.getElementById('lancamento-content');
  el.innerHTML = '<div class="loading">Carregando...</div>';

  try {
    const [mesData, vendasMap] = await Promise.all([
      dbGetMes(anoMes),
      dbGetVendasMes(anoMes),
    ]);
    const cfg = window._appConfig;

    if (!mesData) {
      el.innerHTML = `<div class="empty-state">
        <div class="empty-icon">📋</div>
        <p>Mês não configurado. Acesse <em>Config</em> primeiro.</p>
      </div>`;
      return;
    }

    const { vendedoras } = cfg;
    const nVend = vendedoras.length || 1;
    const idx   = semanaIdx >= 0 ? semanaIdx : 0;
    const sem   = mesData.semanas[idx] || {};
    const peso  = (mesData.pesos[idx] || 0) / 100;

    const metaSem  = (mesData.meta  / nVend) * peso;
    const superSem = (mesData.super / nVend) * peso;
    const megaSem  = (mesData.mega  / nVend) * peso;

    const inputsHTML = vendedoras.map(v => {
      const vendasDoc = vendasMap[v.avatar] || {};
      const s = (vendasDoc.semanas || [])[idx] || { venda: 0, pedidos: 0 };
      return `
        <div class="lanc-vendedora">
          <div class="lanc-avatar">${v.avatar}</div>
          <div class="lanc-fields">
            <h3>${v.nome}</h3>
            <label>
              Valor de vendas (R$)
              <input type="number" min="0" step="0.01" inputmode="decimal"
                class="inp-lanc inp-venda" data-avatar="${v.avatar}"
                value="${s.venda || ''}">
            </label>
            <label>
              Nº de pedidos
              <input type="number" min="0" step="1" inputmode="numeric"
                class="inp-lanc inp-pedidos" data-avatar="${v.avatar}"
                value="${s.pedidos || ''}">
            </label>
          </div>
        </div>
      `;
    }).join('');

    el.innerHTML = `
      <div class="lanc-ref">
        <h3>${sem.label || 'Semana ' + (idx + 1)}
          <small>${sem.dataInicio || ''} – ${sem.dataFim || ''}</small>
        </h3>
        <div class="chips">
          <span class="chip chip-meta">Meta: ${brl(metaSem)}</span>
          <span class="chip chip-super">Supermeta: ${brl(superSem)}</span>
          <span class="chip chip-mega">Megameta: ${brl(megaSem)}</span>
        </div>
      </div>

      <form id="lanc-form">
        ${inputsHTML}
        <button type="submit" class="btn-primary btn-bloco">Salvar Lançamento</button>
      </form>
      <div id="lanc-msg" class="form-msg"></div>
    `;

    document.getElementById('lanc-form').addEventListener('submit', async e => {
      e.preventDefault();
      await salvarLancamento(anoMes, idx, mesData, vendasMap, cfg.vendedoras);
    });

  } catch (err) {
    el.innerHTML = `<div class="msg-error">Erro: ${err.message}</div>`;
  }
}

async function salvarLancamento(anoMes, semanaIdx, mesData, vendasMap, vendedoras) {
  const btn = document.querySelector('#lanc-form .btn-bloco');
  const msg = document.getElementById('lanc-msg');
  btn.disabled = true;
  btn.textContent = 'Salvando...';
  msg.textContent = '';

  try {
    for (const v of vendedoras) {
      const inputVenda   = document.querySelector(`.inp-venda[data-avatar="${v.avatar}"]`);
      const inputPedidos = document.querySelector(`.inp-pedidos[data-avatar="${v.avatar}"]`);

      const vendasDoc = vendasMap[v.avatar] || {};
      const semanas   = [...(vendasDoc.semanas || mesData.semanas.map(() => ({ venda: 0, pedidos: 0 })))];
      while (semanas.length < mesData.semanas.length) semanas.push({ venda: 0, pedidos: 0 });

      semanas[semanaIdx] = {
        venda:   parseFloat(inputVenda?.value)   || 0,
        pedidos: parseInt(inputPedidos?.value)   || 0,
      };

      await dbSaveVendas(anoMes, v.avatar, semanas);
    }

    msg.className   = 'form-msg msg-success';
    msg.textContent = '✓ Dados salvos com sucesso!';

    // Atualiza o map em memória para refletir sem recarregar
    for (const v of vendedoras) {
      if (!vendasMap[v.avatar]) vendasMap[v.avatar] = { semanas: [] };
      vendasMap[v.avatar].semanas[semanaIdx] = {
        venda:   parseFloat(document.querySelector(`.inp-venda[data-avatar="${v.avatar}"]`)?.value)   || 0,
        pedidos: parseInt(document.querySelector(`.inp-pedidos[data-avatar="${v.avatar}"]`)?.value)   || 0,
      };
    }
  } catch (err) {
    msg.className   = 'form-msg msg-error';
    msg.textContent = '✗ Erro ao salvar: ' + err.message;
  } finally {
    btn.disabled    = false;
    btn.textContent = 'Salvar Lançamento';
  }
}
