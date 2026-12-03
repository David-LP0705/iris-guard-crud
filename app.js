// ====== CONFIGURE AQUI (Supabase > Project Settings > API) ======
const SUPABASE_URL = 'https://xpvkhmowmgliekgzozpq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_O0A4CyZb_oX2YidCdTQCsA_Kq3etGSe';
// ================================================================

const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const CLASSES = ['baixo', 'medio', 'alto', 'critico'];
const bairroRef = { table: 'bairro', pk: 'id_bairro', label: 'nome' };

// Cada entidade: tabela, PK, select (com JOIN), campos do formulario e colunas da listagem
const ENT = {
  bairro: {
    title: 'Bairros', table: 'bairro', pk: 'id_bairro', select: '*', order: 'nome',
    fields: [
      { n: 'nome', l: 'Nome', t: 'text', req: true, max: 80 },
      { n: 'rpa', l: 'RPA (1 a 6)', t: 'number', req: true, min: 1, max: 6 },
    ],
    cols: [['ID', r => r.id_bairro], ['Nome', r => r.nome], ['RPA', r => r.rpa]],
  },
  celula: {
    title: 'Células geográficas', table: 'celula_geografica', pk: 'id_celula',
    select: '*, bairro(nome)', order: 'id_celula',
    fields: [
      { n: 'id_bairro', l: 'Bairro', t: 'ref', req: true, ref: bairroRef },
      { n: 'latitude', l: 'Latitude', t: 'number', req: true, step: '0.000001', min: -90, max: 90 },
      { n: 'longitude', l: 'Longitude', t: 'number', req: true, step: '0.000001', min: -180, max: 180 },
      { n: 'classe_risco', l: 'Classe de risco', t: 'opt', req: true, opts: CLASSES },
      { n: 'impermeabilizacao', l: 'Impermeabilização (%)', t: 'number', req: true, step: '0.01', min: 0, max: 100 },
      { n: 'declividade', l: 'Declividade', t: 'number', req: true, step: '0.01', min: 0 },
      { n: 'fg', l: 'FG (0 a 1)', t: 'number', req: true, step: '0.001', min: 0, max: 1 },
    ],
    cols: [['ID', r => r.id_celula], ['Bairro', r => r.bairro?.nome], ['Lat', r => r.latitude], ['Long', r => r.longitude],
           ['Risco', r => r.classe_risco], ['Imperm. %', r => r.impermeabilizacao], ['Decliv.', r => r.declividade], ['FG', r => r.fg]],
  },
  abrigo: {
    title: 'Abrigos', table: 'abrigo', pk: 'id_abrigo', select: '*, bairro(nome)', order: 'nome',
    fields: [
      { n: 'id_bairro', l: 'Bairro', t: 'ref', req: true, ref: bairroRef },
      { n: 'nome', l: 'Nome', t: 'text', req: true, max: 120 },
      { n: 'endereco', l: 'Endereço', t: 'text', req: true, max: 150 },
      { n: 'latitude', l: 'Latitude', t: 'number', req: true, step: '0.000001' },
      { n: 'longitude', l: 'Longitude', t: 'number', req: true, step: '0.000001' },
      { n: 'capacidade', l: 'Capacidade', t: 'number', req: true, min: 1, step: '1' },
    ],
    cols: [['ID', r => r.id_abrigo], ['Nome', r => r.nome], ['Bairro', r => r.bairro?.nome], ['Endereço', r => r.endereco],
           ['Lat', r => r.latitude], ['Long', r => r.longitude], ['Capacidade', r => r.capacidade]],
  },
};

let cur = 'bairro', editId = null, rows = [];
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function say(text, type) {
  const m = $('msg'); m.textContent = text; m.className = type;
  clearTimeout(say.t); say.t = setTimeout(() => (m.className = ''), 7000);
}

// Traduz erros do Postgres (via PostgREST) em mensagens claras
function friendly(err, op) {
  const d = `${err.message || ''} ${err.details || ''}`;
  const col = (d.match(/column "([^"]+)"/) || [])[1];
  switch (err.code) {
    case '23503':
      return op === 'delete'
        ? 'Não é possível excluir: existem registros de outras tabelas que dependem deste (chave estrangeira). Remova ou altere os dependentes primeiro.'
        : 'O registro relacionado selecionado não existe mais. Recarregue a página e escolha outro.';
    case '23502': return `O campo "${col || 'obrigatório'}" é obrigatório e não pode ficar vazio.`;
    case '23505': return 'Já existe um registro com esse valor único (nome, ou par latitude/longitude, repetido). Use um valor diferente.';
    case '23514': return 'Algum valor está fora do permitido pelo banco (verifique faixas como RPA 1–6, FG 0–1, percentuais 0–100).';
    case '22P02':
    case '22003': return 'Um dos valores informados tem formato inválido ou é grande demais para o campo.';
    case '22001': return 'Um dos textos é maior do que o tamanho permitido no campo.';
    default: return `Erro do banco: ${err.message}`;
  }
}

function buildNav() {
  $('nav').innerHTML = Object.entries(ENT).map(([k, e]) =>
    `<button data-k="${k}" class="${k === cur ? 'on' : ''}">${e.title}</button>`).join('');
  $('nav').onclick = ev => { const k = ev.target.dataset.k; if (k) { cur = k; editId = null; show(); } };
}

async function buildForm() {
  const e = ENT[cur];
  $('formTitle').textContent = (editId ? 'Editar ' : 'Cadastrar ') + e.title.toLowerCase();
  let html = '';
  for (const f of e.fields) {
    const req = f.req ? 'required' : '';
    if (f.t === 'ref') {
      const { data, error } = await db.from(f.ref.table).select(`${f.ref.pk}, ${f.ref.label}`).order(f.ref.label);
      if (error) say(friendly(error), 'err');
      html += `<label>${f.l}<select id="f_${f.n}" ${req}><option value="">Selecione…</option>` +
        (data || []).map(o => `<option value="${o[f.ref.pk]}">${esc(o[f.ref.label])}</option>`).join('') + '</select></label>';
    } else if (f.t === 'opt') {
      html += `<label>${f.l}<select id="f_${f.n}" ${req}><option value="">Selecione…</option>` +
        f.opts.map(o => `<option value="${o}">${o}</option>`).join('') + '</select></label>';
    } else {
      const attrs = ['min', 'max', 'step'].filter(a => f[a] !== undefined).map(a => `${a}="${f[a]}"`).join(' ');
      const ml = f.t === 'text' && f.max ? `maxlength="${f.max}"` : '';
      html += `<label>${f.l}<input id="f_${f.n}" type="${f.t}" ${attrs} ${ml} ${req}></label>`;
    }
  }
  html += `<div class="actions"><button class="p" type="submit">${editId ? 'Salvar alterações' : 'Cadastrar'}</button>` +
    (editId ? '<button class="s" type="button" id="cancel">Cancelar</button>' : '') + '</div>';
  $('form').innerHTML = html;
  if (editId) {
    const r = rows.find(x => x[e.pk] === editId);
    e.fields.forEach(f => { $('f_' + f.n).value = r[f.n] ?? ''; });
    $('cancel').onclick = () => { editId = null; buildForm(); };
  }
}

$('form').onsubmit = async ev => {
  ev.preventDefault();
  const e = ENT[cur], payload = {};
  for (const f of e.fields) {
    const v = $('f_' + f.n).value.trim();
    payload[f.n] = v === '' ? null : (f.t === 'number' || f.t === 'ref' ? Number(v) : v);
  }
  const q = editId ? db.from(e.table).update(payload).eq(e.pk, editId) : db.from(e.table).insert(payload);
  const { error } = await q;
  if (error) return say(friendly(error, editId ? 'update' : 'create'), 'err');
  say(editId ? 'Registro atualizado com sucesso.' : 'Registro cadastrado com sucesso.', 'ok');
  editId = null; show();
};

async function loadList() {
  const e = ENT[cur];
  $('listTitle').textContent = e.title;
  const { data, error } = await db.from(e.table).select(e.select).order(e.order);
  if (error) { say(friendly(error), 'err'); rows = []; }
  else rows = data;
  if (!rows.length) { $('list').innerHTML = '<div class="empty">Nenhum registro encontrado.</div>'; return; }
  $('list').innerHTML = '<table><thead><tr>' + e.cols.map(c => `<th>${c[0]}</th>`).join('') + '<th></th></tr></thead><tbody>' +
    rows.map(r => '<tr>' + e.cols.map(c => `<td>${esc(c[1](r))}</td>`).join('') +
      `<td><button class="mini" data-a="edit" data-id="${r[e.pk]}">Editar</button> ` +
      `<button class="mini del" data-a="del" data-id="${r[e.pk]}">Excluir</button></td></tr>`).join('') +
    '</tbody></table>';
}

$('list').onclick = async ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const e = ENT[cur], id = Number(b.dataset.id);
  if (b.dataset.a === 'edit') { editId = id; await buildForm(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  if (b.dataset.a === 'del') {
    if (!confirm('Excluir este registro?')) return;
    const { error } = await db.from(e.table).delete().eq(e.pk, id);
    if (error) return say(friendly(error, 'delete'), 'err');
    say('Registro excluído.', 'ok'); show();
  }
};

async function show() { buildNav(); await buildForm(); await loadList(); }
show();
