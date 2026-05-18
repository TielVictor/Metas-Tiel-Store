// ── BOOTSTRAP ─────────────────────────────────────────────────────────────────

(function () {
  // Auth
  auth.onAuthStateChanged(async user => {
    if (!user) { showScreen('auth'); return; }

    try {
      const cfg = await dbGetConfig();
      window._appConfig = cfg;

      const allowed = cfg.emailsPermitidos || [];
      if (allowed.length > 0 && !allowed.includes(user.email)) {
        await auth.signOut();
        alert('Acesso não autorizado para: ' + user.email + '\nContacte a gestora.');
        showScreen('auth');
        return;
      }
    } catch (e) {
      // Firebase ainda não tem dados — primeira execução
      window._appConfig = { vendedoras: [], regras: defaultRegras(), emailsPermitidos: [] };
    }

    document.getElementById('user-display').textContent =
      (auth.currentUser.displayName || auth.currentUser.email).split(' ')[0];

    showScreen('app');
    await initApp();
  });

  document.getElementById('btn-login').addEventListener('click', () => {
    const provider = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(provider).catch(err => {
      alert('Erro ao entrar: ' + err.message);
    });
  });

  document.getElementById('btn-logout').addEventListener('click', () => {
    auth.signOut();
  });

  // Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.add('hidden'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.remove('hidden');
      onTabActivate(btn.dataset.tab);
    });
  });

  // Seletores de mês/semana
  document.getElementById('ranking-mes').addEventListener('change', e => {
    renderRanking(e.target.value);
  });

  document.getElementById('lanc-mes').addEventListener('change', e => {
    populateSemanas(e.target.value);
  });

  document.getElementById('lanc-semana').addEventListener('change', e => {
    renderLancamento(
      document.getElementById('lanc-mes').value,
      parseInt(e.target.value) || 0
    );
  });
})();

// ── INIT APP ──────────────────────────────────────────────────────────────────

async function initApp() {
  const hoje  = mesMesAtual();
  let meses = [];

  try { meses = await dbListMeses(); } catch (e) { /* sem dados ainda */ }

  if (!meses.includes(hoje)) meses.unshift(hoje);

  const opts = meses.map(m => `<option value="${m}">${fmtMes(m)}</option>`).join('');
  document.getElementById('ranking-mes').innerHTML = opts;
  document.getElementById('lanc-mes').innerHTML    = opts;

  renderRanking(meses[0]);
  populateSemanas(meses[0]);
}

async function populateSemanas(anoMes) {
  const mesData = await dbGetMes(anoMes).catch(() => null);
  const sel     = document.getElementById('lanc-semana');

  if (mesData?.semanas?.length) {
    sel.innerHTML = mesData.semanas.map((s, i) =>
      `<option value="${i}">${s.label} (${s.dataInicio} – ${s.dataFim})</option>`
    ).join('');
  } else {
    sel.innerHTML = [1, 2, 3, 4].map((n, i) =>
      `<option value="${i}">Semana ${n}</option>`
    ).join('');
  }

  renderLancamento(anoMes, parseInt(sel.value) || 0);
}

function onTabActivate(tab) {
  if (tab === 'ranking') {
    renderRanking(document.getElementById('ranking-mes').value);
  } else if (tab === 'lancamento') {
    populateSemanas(document.getElementById('lanc-mes').value);
  } else if (tab === 'config') {
    renderConfig();
  }
}

// ── HELPERS GLOBAIS ───────────────────────────────────────────────────────────

function showScreen(screen) {
  document.getElementById('auth-screen').classList.toggle('hidden', screen !== 'auth');
  document.getElementById('app').classList.toggle('hidden', screen !== 'app');
}

function mesMesAtual() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function fmtMes(anoMes) {
  const [ano, mes] = anoMes.split('-');
  const nomes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  return `${nomes[parseInt(mes) - 1]}/${ano}`;
}
