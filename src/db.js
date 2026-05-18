// ── LEITURA ──────────────────────────────────────────────────────────────────

async function dbGetConfig() {
  const [vendSnap, regrasSnap, emailsSnap] = await Promise.all([
    db.collection('config').doc('vendedoras').get(),
    db.collection('config').doc('regras').get(),
    db.collection('config').doc('emailsPermitidos').get(),
  ]);
  // Mescla com defaultRegras para garantir que campos novos (ex: limiar50k) sempre existam
  const regrasSalvas = regrasSnap.exists ? regrasSnap.data() : {};
  const regras = { ...defaultRegras(), ...regrasSalvas };

  // Se o documento estava incompleto, corrige no Firestore silenciosamente
  if (!regrasSalvas.limiar50k) {
    db.collection('config').doc('regras').set(regras).catch(() => {});
  }

  return {
    vendedoras:       vendSnap.exists   ? vendSnap.data().lista   : [],
    regras,
    emailsPermitidos: emailsSnap.exists ? emailsSnap.data().lista : [],
  };
}

async function dbGetMes(anoMes) {
  const snap = await db.collection('meses').doc(anoMes).get();
  return snap.exists ? snap.data() : null;
}

async function dbGetVendasMes(anoMes) {
  const snap = await db.collection('vendas').where('mes', '==', anoMes).get();
  const result = {};
  snap.forEach(doc => { result[doc.data().vendedora] = doc.data(); });
  return result;
}

async function dbListMeses() {
  const snap = await db.collection('meses')
    .orderBy(firebase.firestore.FieldPath.documentId(), 'desc')
    .limit(18)
    .get();
  const ids = [];
  snap.forEach(d => ids.push(d.id));
  return ids;
}

// ── ESCRITA ───────────────────────────────────────────────────────────────────

async function dbSaveVendas(anoMes, avatar, semanas) {
  const id = `${anoMes}_${avatar}`;
  await db.collection('vendas').doc(id).set({
    mes: anoMes,
    vendedora: avatar,
    semanas,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
  }, { merge: true });
}

async function dbSaveMes(anoMes, data) {
  await db.collection('meses').doc(anoMes).set(data, { merge: true });
}

async function dbSaveVendedoras(lista) {
  await db.collection('config').doc('vendedoras').set({ lista });
}

async function dbSaveRegras(regras) {
  await db.collection('config').doc('regras').set(regras);
}

async function dbSaveEmailsPermitidos(lista) {
  await db.collection('config').doc('emailsPermitidos').set({ lista });
}

// ── SEED DATA — Maio 2026 ────────────────────────────────────────────────────

async function dbSeedMaio2026() {
  await dbSaveMes('2026-05', {
    meta:  223034.99,
    super: 245338.49,
    mega:  269872.34,
    pesos: [26.43, 25.58, 25.30, 22.69],
    bonus: { meta: 0, super: 100, mega: 200, lanche: true },
    semanas: [
      { label: 'Semana 1', dataInicio: '2026-05-02', dataFim: '2026-05-09' },
      { label: 'Semana 2', dataInicio: '2026-05-11', dataFim: '2026-05-16' },
      { label: 'Semana 3', dataInicio: '2026-05-18', dataFim: '2026-05-23' },
      { label: 'Semana 4', dataInicio: '2026-05-25', dataFim: '2026-05-30' },
    ],
  });

  await dbSaveVendedoras([
    { nome: 'Nathalia', avatar: 'NA', salario: 0 },
    { nome: 'Paloma',   avatar: 'PA', salario: 0 },
  ]);

  await dbSaveRegras(defaultRegras());

  for (const avatar of ['NA', 'PA']) {
    const id   = `2026-05_${avatar}`;
    const snap = await db.collection('vendas').doc(id).get();
    if (!snap.exists) {
      await db.collection('vendas').doc(id).set({
        mes: '2026-05',
        vendedora: avatar,
        semanas: [
          { venda: 0, pedidos: 0 },
          { venda: 0, pedidos: 0 },
          { venda: 0, pedidos: 0 },
          { venda: 0, pedidos: 0 },
        ],
      });
    }
  }
}

// ── HELPERS ───────────────────────────────────────────────────────────────────

function defaultRegras() {
  return {
    pctMinimo:    0.004,   // < R$50k mensal e não bateu meta (0,4%)
    pctMinimo50k: 0.005,   // >= R$50k e não bateu meta (0,5%)
    pctMeta:      0.007,   // bateu meta (0,7%)
    pctSuper:     0.008,   // bateu supermeta (0,8%)
    pctMega:      0.009,   // bateu megameta (0,9%)
    limiar50k:    50000,
  };
}
