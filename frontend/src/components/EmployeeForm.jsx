import React, { useState } from 'react';

export default function EmployeeForm({ initial={}, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: initial.name || '',
    email: initial.email || '',
    department: initial.department || '',
    designation: initial.designation || '',
    join_date: initial.join_date || ''
  });

  function update(k, v) { setForm({ ...form, [k]: v }); }

  return (
    <div style={{ marginBottom: 10, padding: 10, border: '1px solid #ccc' }}>
      <input placeholder="Name" value={form.name} onChange={e => update('name', e.target.value)} /><br/>
      <input placeholder="Email" value={form.email} onChange={e => update('email', e.target.value)} /><br/>
      <input placeholder="Department" value={form.department} onChange={e => update('department', e.target.value)} /><br/>
      <input placeholder="Designation" value={form.designation} onChange={e => update('designation', e.target.value)} /><br/>
      <input placeholder="Join Date (YYYY-MM-DD)" value={form.join_date} onChange={e => update('join_date', e.target.value)} /><br/>
      <button onClick={() => onSave(form)}>Save</button>
      <button onClick={onCancel}>Cancel</button>
    </div>
  );
}