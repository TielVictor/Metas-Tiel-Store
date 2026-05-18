// ── TELA DE CONFIGURAÇÕES ─────────────────────────────────────────────────────

async function renderConfig() {
  const el  = document.getElementById('config-content');
  const cfg = window._appConfig;
  const { vendedoras, emailsPermitidos } = cfg;

  el.innerHTML = `
    <!-- Metas do mês -->
    <div class="cfg-section">
      <h2>Dados do Mês</h2>
      <div class="form-row">
        <label class="label-block">
          Mês (AAAA-MM)
          <input type="month" id="cfg-anoMes" value="${mesMesAtual()}">
        </label>
        <button class="btn-secondary" id="cfg-load-mes">Carregar / Novo</button>
      </div>

      <div id="cfg-mes-form" class="hidden">
        <div class="form-row">
          <label class="label-block">Meta da loja (R$)
            <input type="number" id="cfg-meta" min="0" step="0.01">
          </label>
          <label class="label-block">Supermeta (R$)
            <input type="number" id="cfg-super" min="0" step="0.01">
          </label>
          <label class="label-block">Megameta (R$)
            <input type="number" id="cfg-mega" min="0" step="0.01">
          </label>
        </div>

        <h3>Pesos das semanas (%)</h3>
        <p class="hint">Soma deve ser 100%. Baseado no histórico do mesmo período do ano anterior.</p>
        <div class="form-row" id="cfg-pesos-row"></div>

        <h3>Datas das semanas</h3>
        <div id="cfg-semanas-list"></div>

        <h3>Bônus do mês</h3>
        <div class="form-row">
          <label class="label-block">Bônus Supermeta (R$)
            <input type="number" id="cfg-bonus-super" min="0" step="1">
          </label>
          <label class="label-block">Bônus Megameta (R$)
            <input type="number" id="cfg-bonus-mega" min="0" step="1">
          </label>
          <label class="label-block label-check">
            <input type="checkbox" id="cfg-bonus-lanche">
            Lanche ao bater meta
          </label>
        </div>

        <button class="btn-primary" id="cfg-save-mes">Salvar Mês</button>
        <div id="cfg-mes-msg" class="form-msg"></div>
      </div>
    </div>

    <!-- Vendedoras -->
    <div class="cfg-section">
      <h2>Vendedoras</h2>
      <div id="cfg-vendedoras-list">
        ${vendedoras.map((v, i) => vendedoraRow(v, i)).join('')}
      </div>
      <button class="btn-secondary" id="cfg-add-vend">+ Adicionar vendedora</button>
      <button class="btn-primary" id="cfg-save-vend">Salvar Vendedoras</button>
      <div id="cfg-vend-msg" class="form-msg"></div>
    </div>

    <!-- E-mails com acesso -->
    <div class="cfg-section">
      <h2>E-mails com acesso</h2>
      <p class="hint">Um e-mail por linha. Deixe vazio para permitir qualquer Google login.</p>
      <textarea id="cfg-emails" rows="5">${emailsPermitidos.join('\n')}</textarea>
      <button class="btn-primary" id="cfg-save-emails">Salvar E-mails</button>
      <div id="cfg-emails-msg" class="form-msg"></div>
    </div>

    <!-- Seed -->
    <div class="cfg-section cfg-seed">
      <h2>Inicializar dados de exemplo</h2>
      <p class="hint">Popula o Firestore com os dados de <strong>Maio 2026</strong> (metas, semanas e vendedoras Nathalia e Paloma).</p>
      <button class="btn-danger" id="cfg-seed-btn">Inicializar Maio 2026</button>
      <div id="cfg-seed-msg" class="form-msg"></div>
    </div>
  `;

  // ── Carregar mês ──────────────────────────────────────────────────────────
  document.getElementById('cfg-load-mes').addEventListener('click', () => {
    loadMesForm(document.getElementById('cfg-anoMes').value);
  });

  // ── Salvar mês ────────────────────────────────────────────────────────────
  document.getElementById('cfg-save-mes').addEventListener('click', () => {
    saveMesConfig(document.getElementById('cfg-anoMes').value);
  });

  // ── Salvar vendedoras ─────────────────────────────────────────────────────
  document.getElementById('cfg-add-vend').addEventListener('click', () => {
    const list = document.getElementById('cfg-vendedoras-list');
    const idx  = list.querySelectorAll('.cfg-vend-row').length;
    list.insertAdjacentHTML('beforeend', vendedoraRow({ nome: '', avatar: '', salario: 0 }, idx));
  });

  document.getElementById('cfg-save-vend').addEventListener('click', async () => {
    const btn = document.getElementById('cfg-save-vend');
    const msg = document.getElementById('cfg-vend-msg');
    btn.disabled = true;
    try {
      const lista = Array.from(document.querySelectorAll('.cfg-vend-row')).map(row => ({
        nome:    row.querySelector('.inp-vnome').value.trim(),
        avatar:  row.querySelector('.inp-vavatar').value.trim().toUpperCase(),
        salario: parseFloat(row.querySelector('.inp-vsalario').value) || 0,
      })).filter(v => v.nome);
      await dbSaveVendedoras(lista);
      window._appConfig.vendedoras = lista;
      msg.className   = 'form-msg msg-success';
      msg.textContent = '✓ Vendedoras salvas!';
    } catch (err) {
      msg.className   = 'form-msg msg-error';
      msg.textContent = '✗ Erro: ' + err.message;
    } finally { btn.disabled = false; }
  });

  // ── Salvar e-mails ────────────────────────────────────────────────────────
  document.getElementById('cfg-save-emails').addEventListener('click', async () => {
    const btn  = document.getElementById('cfg-save-emails');
    const msg  = document.getElementById('cfg-emails-msg');
    btn.disabled = true;
    try {
      const lista = document.getElementById('cfg-emails').value
        .split('\n').map(s => s.trim()).filter(Boolean);
      await dbSaveEmailsPermitidos(lista);
      window._appConfig.emailsPermitidos = lista;
      msg.className   = 'form-msg msg-success';
      msg.textContent = '✓ E-mails salvos!';
    } catch (err) {
      msg.className   = 'form-msg msg-error';
      msg.textContent = '✗ Erro: ' + err.message;
    } finally { btn.disabled = false; }
  });

  // ── Seed ──────────────────────────────────────────────────────────────────
  document.getElementById('cfg-seed-btn').addEventListener('click', async () => {
    const btn = document.getElementById('cfg-seed-btn');
    const msg = document.getElementById('cfg-seed-msg');
    if (!confirm('Inicializar dados de Maio 2026? (Não sobrescreve vendas já existentes)')) return;
    btn.disabled    = true;
    btn.textContent = 'Inicializando...';
    try {
      await dbSeedMaio2026();
      window._appConfig = await dbGetConfig();
      msg.className   = 'form-msg msg-success';
      msg.textContent = '✓ Dados inicializados! Acesse o Ranking e selecione Mai/2026.';
    } catch (err) {
      msg.className   = 'form-msg msg-error';
      msg.textContent = '✗ Erro: ' + err.message;
    } finally {
      btn.disabled    = false;
      btn.textContent = 'Inicializar Maio 2026';
    }
  });
}

// ── HELPERS ───────────────────────────────────────────────────────────────────

function vendedoraRow(v, i) {
  return `
    <div class="cfg-vend-row">
      <input class="inp-vnome"    placeholder="Nome"       value="${v.nome || ''}">
      <input class="inp-vavatar"  placeholder="Avatar (2)" value="${v.avatar || ''}" maxlength="2" style="width:70px;text-transform:uppercase">
      <input class="inp-vsalario" placeholder="Salário"    value="${v.salario || ''}" type="number" min="0" step="0.01">
    </div>
  `;
}

async function loadMesForm(anoMes) {
  if (!anoMes) return;
  const mesData = await dbGetMes(anoMes);
  const form    = document.getElementById('cfg-mes-form');
  form.classList.remove('hidden');

  const pesos   = mesData?.pesos   || [25, 25, 25, 25];
  const semanas = mesData?.semanas || defaultSemanas();

  document.getElementById('cfg-meta').value        = mesData?.meta  || '';
  document.getElementById('cfg-super').value       = mesData?.super || '';
  document.getElementById('cfg-mega').value        = mesData?.mega  || '';
  document.getElementById('cfg-bonus-super').value = mesData?.bonus?.super  || 0;
  document.getElementById('cfg-bonus-mega').value  = mesData?.bonus?.mega   || 0;
  document.getElementById('cfg-bonus-lanche').checked = mesData?.bonus?.lanche || false;

  // Pesos
  document.getElementById('cfg-pesos-row').innerHTML = pesos.map((p, i) => `
    <label class="label-block">Semana ${i + 1} (%)
      <input type="number" min="0" max="100" step="0.01" class="inp-peso" value="${p}">
    </label>
  `).join('');

  // Datas das semanas
  document.getElementById('cfg-semanas-list').innerHTML = semanas.map((s, i) => `
    <div class="form-row">
      <label class="label-block">Semana ${i + 1} — Início
        <input type="date" class="inp-sem-ini" value="${s.dataInicio || ''}">
      </label>
      <label class="label-block">Fim
        <input type="date" class="inp-sem-fim" value="${s.dataFim || ''}">
      </label>
    </div>
  `).join('');
}

async function saveMesConfig(anoMes) {
  const msg = document.getElementById('cfg-mes-msg');
  const btn = document.getElementById('cfg-save-mes');
  btn.disabled = true;
  try {
    const pesos  = Array.from(document.querySelectorAll('.inp-peso')).map(el => parseFloat(el.value) || 0);
    const inis   = Array.from(document.querySelectorAll('.inp-sem-ini')).map(el => el.value);
    const fins   = Array.from(document.querySelectorAll('.inp-sem-fim')).map(el => el.value);
    const semanas = pesos.map((_, i) => ({
      label:      `Semana ${i + 1}`,
      dataInicio: inis[i] || '',
      dataFim:    fins[i] || '',
    }));

    await dbSaveMes(anoMes, {
      meta:   parseFloat(document.getElementById('cfg-meta').value)  || 0,
      super:  parseFloat(document.getElementById('cfg-super').value) || 0,
      mega:   parseFloat(document.getElementById('cfg-mega').value)  || 0,
      pesos,
      semanas,
      bonus: {
        super:  parseFloat(document.getElementById('cfg-bonus-super').value) || 0,
        mega:   parseFloat(document.getElementById('cfg-bonus-mega').value)  || 0,
        lanche: document.getElementById('cfg-bonus-lanche').checked,
      },
    });
    msg.className   = 'form-msg msg-success';
    msg.textContent = '✓ Mês salvo com sucesso!';
  } catch (err) {
    msg.className   = 'form-msg msg-error';
    msg.textContent = '✗ Erro: ' + err.message;
  } finally { btn.disabled = false; }
}

function defaultSemanas() {
  return [1, 2, 3, 4].map(n => ({ label: `Semana ${n}`, dataInicio: '', dataFim: '' }));
}

function mesMesAtual() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
