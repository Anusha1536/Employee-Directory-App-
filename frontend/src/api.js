const BASE = 'http://localhost:5000';

export async function getEmployees() {
  const res = await fetch(`${BASE}/employees`);
  return res.json();
}

function stripEmpty(obj) {
  const out = {};
  Object.entries(obj || {}).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    const s = String(v).trim();
    if (s === '') return;
    out[k] = s;
  });
  return out;
}

export async function getEmployeesPage(page=1, limit=10, filter={}) {
  const q = stripEmpty(filter);
  q.page = page;
  q.limit = limit;
  const params = new URLSearchParams(q).toString();
  const res = await fetch(`${BASE}/employees/page?${params}`);
  // server returns { data: [...], total: N }
  return res.json();
}

export async function searchEmployees(query) {
  const q = stripEmpty(query);
  const params = new URLSearchParams(q).toString();
  const res = await fetch(`${BASE}/employees/search?${params}`);
  return res.json();
}

export async function addEmployee(data) {
  const res = await fetch(`${BASE}/employees`, {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify(data)
  });
  return res.json();
}

export async function updateEmployee(id, data) {
  const res = await fetch(`${BASE}/employees/${id}`, {
    method: 'PUT',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify(data)
  });
  return res.json();
}

export async function exportCSV(query, filename='employees.csv') {
  const q = stripEmpty(query);
  const params = new URLSearchParams(q).toString();
  const res = await fetch(`${BASE}/employees/export${params ? ('?' + params) : ''}`);
  if (!res.ok) {
    // Try to read error JSON/text for debugging
    let text = '';
    try { text = await res.text(); } catch (e) { /* ignore */ }
    console.error('Export failed', res.status, text);
    throw new Error('Export failed: ' + res.status);
  }

  // Try to use filename from Content-Disposition if the server sent it
  const cd = res.headers.get('Content-Disposition') || res.headers.get('content-disposition');
  let outName = filename;
  if (cd) {
    const m = cd.match(/filename\*?=(?:UTF-8'')?"?([^";\n]+)/i);
    if (m && m[1]) outName = decodeURIComponent(m[1]);
  }

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = outName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}