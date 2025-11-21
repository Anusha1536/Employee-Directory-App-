import React, { useEffect, useState } from 'react';
import { getEmployees, addEmployee, updateEmployee, getEmployeesPage, exportCSV, searchEmployees } from '../api';
import EmployeeForm from './EmployeeForm';

export default function EmployeeList() {
  const [employees, setEmployees] = useState([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState({});

  useEffect(() => { loadPage(page); }, [page]);

  async function loadPage(p) {
    const q = getCleanFilter();
    const resp = await getEmployeesPage(p, limit, q);
    // resp is { data: [...], total: N }
    if (resp) {
      setEmployees(resp.data || []);
      setTotal(resp.total || 0);
    } else {
      setEmployees([]);
      setTotal(0);
    }
  }

  async function handleAdd(emp) {
    await addEmployee(emp);
    loadPage(page);
  }

  async function handleUpdate(id, emp) {
    await updateEmployee(id, emp);
    loadPage(page);
    setEditing(null);
  }

  function getCleanFilter() {
    const q = {};
    if (filter.department && filter.department.trim()) q.department = filter.department.trim();
    if (filter.designation && filter.designation.trim()) q.designation = filter.designation.trim();
    if (filter.join_date && filter.join_date.trim()) {
      let jd = filter.join_date.trim();
      // convert dd-mm-yyyy to yyyy-mm-dd if needed
      const m = jd.match(/^(\d{2})-(\d{2})-(\d{4})$/);
      if (m) jd = `${m[3]}-${m[2]}-${m[1]}`;
      q.join_date = jd;
    }
    return q;
  }

  async function handleSearch() {
    // Use paginated endpoint with filters so results and pagination stay consistent
    setPage(1);
    await loadPage(1);
  }

  function formatDate(d) {
    if (!d) return '';
    // Accept ISO string or date-only string
    const dt = new Date(d);
    if (isNaN(dt.getTime())) return d;
    const dd = String(dt.getDate()).padStart(2, '0');
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const yyyy = dt.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  }

  return (
    <div>
      <div style={{ marginBottom: 10 }}>
        <button onClick={() => setEditing({})}>Add Employee</button>
        <input placeholder="Department" onChange={e => setFilter({...filter, department: e.target.value})} />
        <input placeholder="Designation" onChange={e => setFilter({...filter, designation: e.target.value})} />
        <input placeholder="Join date (YYYY-MM-DD)" onChange={e => setFilter({...filter, join_date: e.target.value})} />
        <button onClick={handleSearch}>Search</button>
        <button onClick={() => exportCSV(getCleanFilter())}>Export CSV</button>
      </div>

      {editing && <EmployeeForm initial={editing} onSave={(data) => {
        if (editing.id) handleUpdate(editing.id, data); else handleAdd(data);
      }} onCancel={() => setEditing(null)} />}

      <table border="1" cellPadding="6">
        <thead>
          <tr><th>ID</th><th>Name</th><th>Email</th><th>Department</th><th>Designation</th><th>Join Date</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {employees.map(emp =>
            <tr key={emp.id}>
              <td>{emp.id}</td>
              <td>{emp.name}</td>
              <td>{emp.email}</td>
              <td>{emp.department}</td>
              <td>{emp.designation}</td>
              <td>{formatDate(emp.join_date)}</td>
              <td>
                <button onClick={() => setEditing(emp)}>Edit</button>
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div style={{ marginTop: 10 }}>
        <button onClick={() => setPage(p => Math.max(1, p-1))}>Prev</button>
        <span> Page {page} of {Math.max(1, Math.ceil(total / limit))} </span>
        <button onClick={() => { if (page * limit < total) setPage(p => p+1); }} disabled={page * limit >= total}>Next</button>
      </div>
    </div>
  );
}