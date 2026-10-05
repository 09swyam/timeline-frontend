// pages/HsnManager.jsx  (add a route e.g. /hsn)
import axios from "axios";
import { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL;
const empty = { name: "", code: "", gstRate: "" };

const HsnManager = () => {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState("");

  const load = async () => {
    const res = await axios.get(`${API}/hsn?all=true`, { withCredentials: true });
    setList(res.data.hsnCodes);
  };
  useEffect(() => { load(); }, []);

  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(""), 2500); };

  const submit = async (e) => {
    e.preventDefault();
    try {
      const body = { ...form, gstRate: Number(form.gstRate) };
      const res = editingId
        ? await axios.patch(`${API}/hsn/${editingId}`, body, { withCredentials: true })
        : await axios.post(`${API}/hsn`, body, { withCredentials: true });
      flash(res.data.message);
      setForm(empty);
      setEditingId(null);
      load();
    } catch (err) {
      flash(err.response?.data?.message || "Something went wrong");
    }
  };

  const edit = (h) => {
    setEditingId(h._id);
    setForm({ name: h.name, code: h.code, gstRate: h.gstRate });
  };

  const toggleActive = async (h) => {
    await axios.patch(`${API}/hsn/${h._id}`, { isActive: !h.isActive }, { withCredentials: true });
    load();
  };

  const remove = async (h) => {
    if (!window.confirm(`Delete "${h.name}"?`)) return;
    try {
      const res = await axios.delete(`${API}/hsn/${h._id}`, { withCredentials: true });
      flash(res.data.message);
      load();
    } catch (err) {
      flash(err.response?.data?.message || "Delete failed");
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <form onSubmit={submit} className="fieldset bg-base-100 border border-base-300 rounded-box shadow-lg p-6 mb-6">
        <h2 className="text-2xl font-bold mb-4">{editingId ? "Edit HSN" : "Add HSN"}</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="md:col-span-2">
            <label className="label">Name / Description *</label>
            <input className="input input-bordered w-full" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label className="label">HSN Code *</label>
            <input className="input input-bordered w-full" value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })} required />
          </div>
          <div>
            <label className="label">GST % *</label>
            <input type="number" step="0.001" min="0" className="input input-bordered w-full"
              value={form.gstRate}
              onChange={(e) => setForm({ ...form, gstRate: e.target.value })} required />
          </div>
        </div>
        <div className="flex gap-3 justify-end mt-4">
          {msg && <span className="self-center text-sm">{msg}</span>}
          {editingId && (
            <button type="button" className="btn" onClick={() => { setEditingId(null); setForm(empty); }}>
              Cancel
            </button>
          )}
          <button className="btn btn-primary">{editingId ? "Update" : "Add"}</button>
        </div>
      </form>

      <div className="overflow-x-auto bg-base-100 rounded-box shadow-lg">
        <table className="table">
          <thead>
            <tr><th>Name</th><th>HSN</th><th>GST %</th><th>Active</th><th></th></tr>
          </thead>
          <tbody>
            {list.map((h) => (
              <tr key={h._id}>
                <td>{h.name}</td>
                <td>{h.code}</td>
                <td>{h.gstRate}</td>
                <td>
                  <input type="checkbox" className="toggle toggle-sm" checked={h.isActive}
                    onChange={() => toggleActive(h)} />
                </td>
                <td className="flex gap-2">
                  <button className="btn btn-sm" onClick={() => edit(h)}>Edit</button>
                  <button className="btn btn-sm btn-error" onClick={() => remove(h)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default HsnManager;