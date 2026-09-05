import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

const emptyChitthi = {
  orderDate: "",
  deliveryDate: "",
  quantity: 1,
  grossWeight: 0,
  closure: "",
  remarks: "",
  naturalDiamondWeight: 0,
  labGrownDiamondWeight: 0,
  preciousStoneWeight: 0,
  semiPreciousStoneWeight: 0,
  gemStoneWeight: 0,
  pearlWeight: 0,
};

const toInputDate = (date) => {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
};

const toDisplayDate = (date) => {
  if (!date) return "-";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// ---- Row ab TOP-LEVEL pe hai, component ke andar nahi ----
const Row = ({ label, name, type = "text", readOnlyValue, editMode, value, onChange }) => {
  const isReadOnly = readOnlyValue !== undefined;

  return (
    <div className="flex border-b border-black last:border-b-0">
      <div className="w-2/5 px-3 py-2 text-sm font-semibold border-r border-black bg-gray-50 print:bg-transparent">
        {label}
      </div>
      <div className="w-3/5 px-3 py-2 text-sm flex items-center min-h-[36px]">
        {isReadOnly ? (
          <span>{readOnlyValue || "-"}</span>
        ) : editMode ? (
          <input
            type={type}
            step={type === "number" ? "0.001" : undefined}
            name={name}
            value={value}
            onChange={onChange}
            className="w-full bg-transparent outline-none border-b border-dashed border-gray-400 focus:border-primary print:border-none"
          />
        ) : (
          <span>{type === "date" ? toDisplayDate(value) : value || "-"}</span>
        )}
      </div>
    </div>
  );
};

const KarigarChitthi = () => {
  const { orderId } = useParams();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editMode, setEditMode] = useState(true);

  const [orderInfo, setOrderInfo] = useState({
    orderId: "",
    assignedKarigar: "",
    productName: "",
    goldType: "",
    goldColour: "",
    size: "",
    length: "",
  });

  const [chitthi, setChitthi] = useState(emptyChitthi);

  // ---- Karigar ka naam fetch karne ke liye alag state ----
  const [karigarName, setKarigarName] = useState("");
  const [karigarLoading, setKarigarLoading] = useState(false);

  useEffect(() => {
    if (!orderId) return;

    const fetchChitthi = async () => {
      setLoading(true);
      setError("");

      try {
        const res = await axios.get(`${API_URL}/order/${orderId}/chitthi`, {
          withCredentials: true,
        });

        const data = res.data;

        setOrderInfo({
          orderId: data.orderId || "",
          assignedKarigar: data.assignedKarigar || "",
          productName: data.productName || "",
          goldType: data.goldType || "",
          goldColour: data.goldColour || "",
          size: data.size || "",
          length: data.length || "",
        });

        if (data.chitthi) {
          setChitthi({
            orderDate: toInputDate(data.chitthi.orderDate),
            deliveryDate: toInputDate(data.chitthi.deliveryDate),
            quantity: data.chitthi.quantity ?? 1,
            grossWeight: data.chitthi.grossWeight ?? 0,
            closure: data.chitthi.closure ?? "",
            remarks: data.chitthi.remarks ?? "",
            naturalDiamondWeight: data.chitthi.naturalDiamondWeight ?? 0,
            labGrownDiamondWeight: data.chitthi.labGrownDiamondWeight ?? 0,
            preciousStoneWeight: data.chitthi.preciousStoneWeight ?? 0,
            semiPreciousStoneWeight: data.chitthi.semiPreciousStoneWeight ?? 0,
            gemStoneWeight: data.chitthi.gemStoneWeight ?? 0,
            pearlWeight: data.chitthi.pearlWeight ?? 0,
          });
          setEditMode(false);
        } else {
          setChitthi({ ...emptyChitthi, orderDate: toInputDate(data.createdAt) });
          setEditMode(true);
        }
      } catch (err) {
        console.error("Fetch chitthi error:", err);
        setError(err.response?.data?.message || "Failed to fetch chitthi data.");
      } finally {
        setLoading(false);
      }
    };

    fetchChitthi();
  }, [orderId]);

  // ---- assignedKarigar (karigarId) change hote hi karigar ka naam fetch karo ----
  useEffect(() => {
    if (!orderInfo.assignedKarigar) {
      setKarigarName("");
      return;
    }

    const fetchKarigar = async () => {
      setKarigarLoading(true);
      try {
        const res = await axios.get(`${API_URL}/karigar/${orderInfo.assignedKarigar}`, {
          withCredentials: true,
        });
        setKarigarName(res.data.karigar?.name || "");
      } catch (err) {
        console.error("Fetch karigar error:", err);
        setKarigarName(""); // fallback: id hi dikha denge
      } finally {
        setKarigarLoading(false);
      }
    };

    fetchKarigar();
  }, [orderInfo.assignedKarigar]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setChitthi((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");

    try {
      const payload = {
        orderDate: chitthi.orderDate || null,
        deliveryDate: chitthi.deliveryDate || null,
        quantity: Number(chitthi.quantity) || 0,
        grossWeight: Number(chitthi.grossWeight) || 0,
        closure: chitthi.closure,
        remarks: chitthi.remarks,
        naturalDiamondWeight: Number(chitthi.naturalDiamondWeight) || 0,
        labGrownDiamondWeight: Number(chitthi.labGrownDiamondWeight) || 0,
        preciousStoneWeight: Number(chitthi.preciousStoneWeight) || 0,
        semiPreciousStoneWeight: Number(chitthi.semiPreciousStoneWeight) || 0,
        gemStoneWeight: Number(chitthi.gemStoneWeight) || 0,
        pearlWeight: Number(chitthi.pearlWeight) || 0,
      };

      const res = await axios.patch(`${API_URL}/order/${orderId}/chitthi`, payload, {
        withCredentials: true,
      });

      if (res.data.success) {
        alert("Chitthi saved successfully");
        setEditMode(false);
      }
    } catch (err) {
      console.error("Save chitthi error:", err);
      setError(err.response?.data?.message || "Failed to save chitthi.");
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => window.print();

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-4">
      <div className="flex justify-between items-center mb-4 print:hidden">
        <h1 className="text-2xl font-bold">Karigar Chitthi</h1>

        <div className="flex gap-2">
          {editMode ? (
            <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save Chitthi"}
            </button>
          ) : (
            <button className="btn btn-outline btn-sm" onClick={() => setEditMode(true)}>
              Edit
            </button>
          )}
          <button className="btn btn-secondary btn-sm" onClick={handlePrint}>
            Print
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error mb-4 text-sm print:hidden">{error}</div>
      )}

      <div id="chitthi-print-area" className="border-2 border-black bg-white text-black mx-auto">
        <div className="text-center py-2 border-b-2 border-black">
          <h2 className="text-lg font-bold tracking-wide">KARIGAR CHITTHI</h2>
        </div>

        <div className="border-b border-black">
          <Row label="Order No." readOnlyValue={orderInfo.orderId} />
          <Row
            label="Karigar Name"
            readOnlyValue={
              karigarLoading
                ? "Loading..."
                : karigarName || orderInfo.assignedKarigar || "Not Assigned"
            }
          />
          <Row label="Item" readOnlyValue={orderInfo.productName} />
          <Row label="Gold Type" readOnlyValue={orderInfo.goldType} />
          <Row label="Gold Colour" readOnlyValue={orderInfo.goldColour} />
          <Row label="Size" readOnlyValue={orderInfo.size} />
          <Row label="Length" readOnlyValue={orderInfo.length} />
        </div>

        <div>
          <Row label="Order Date" name="orderDate" type="date" editMode={editMode} value={chitthi.orderDate} onChange={handleChange} />
          <Row label="Delivery Date" name="deliveryDate" type="date" editMode={editMode} value={chitthi.deliveryDate} onChange={handleChange} />
          <Row label="Quantity" name="quantity" type="number" editMode={editMode} value={chitthi.quantity} onChange={handleChange} />
          <Row label="Gross Weight (g)" name="grossWeight" type="number" editMode={editMode} value={chitthi.grossWeight} onChange={handleChange} />
          <Row label="Natural Diamond Wt" name="naturalDiamondWeight" type="number" editMode={editMode} value={chitthi.naturalDiamondWeight} onChange={handleChange} />
          <Row label="Lab Grown Diamond Wt" name="labGrownDiamondWeight" type="number" editMode={editMode} value={chitthi.labGrownDiamondWeight} onChange={handleChange} />
          <Row label="Precious Stone Wt" name="preciousStoneWeight" type="number" editMode={editMode} value={chitthi.preciousStoneWeight} onChange={handleChange} />
          <Row label="Semi Precious Stone Wt" name="semiPreciousStoneWeight" type="number" editMode={editMode} value={chitthi.semiPreciousStoneWeight} onChange={handleChange} />
          <Row label="Gem Stone Wt" name="gemStoneWeight" type="number" editMode={editMode} value={chitthi.gemStoneWeight} onChange={handleChange} />
          <Row label="Pearl Wt" name="pearlWeight" type="number" editMode={editMode} value={chitthi.pearlWeight} onChange={handleChange} />
          <Row label="Closure" name="closure" editMode={editMode} value={chitthi.closure} onChange={handleChange} />
        </div>

        <div className="border-t border-black">
          <div className="px-3 py-2 text-sm font-semibold bg-gray-50 print:bg-transparent border-b border-black">
            Remarks
          </div>
          <div className="px-3 py-3 text-sm min-h-[50px]">
            {editMode ? (
              <textarea
                name="remarks"
                value={chitthi.remarks}
                onChange={handleChange}
                rows={2}
                className="w-full bg-transparent outline-none resize-none"
              />
            ) : (
              <span className="font-semibold text-red-600">{chitthi.remarks || "-"}</span>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          body * { visibility: hidden; }
          #chitthi-print-area, #chitthi-print-area * { visibility: visible; }
          #chitthi-print-area { position: absolute; top: 0; left: 0; width: 100%; }
        }
      `}</style>
    </div>
  );
};

export default KarigarChitthi;