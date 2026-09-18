import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";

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

// ---- Field = ek single label+value block (no outer border, parent decides border) ----
const Field = ({ label, name, type = "text", readOnlyValue, editMode, value, onChange }) => {
  const isReadOnly = readOnlyValue !== undefined;

  return (
    <div className="flex flex-1 min-w-0">
      <div className="w-[42%] px-2 py-1 text-[11px] font-semibold border-r border-black bg-gray-50 print:bg-transparent leading-tight flex items-center">
        {label}
      </div>
      <div className="w-[58%] px-2 py-1 text-[11px] flex items-center min-h-[26px] leading-tight">
        {isReadOnly ? (
          <span className="truncate">{readOnlyValue || "-"}</span>
        ) : editMode ? (
          <input
            type={type}
            step={type === "number" ? "0.001" : undefined}
            name={name}
            value={value}
            onChange={onChange}
            className="w-full bg-transparent outline-none border-b border-dashed border-gray-400 focus:border-primary print:border-none text-[11px]"
          />
        ) : (
          <span>{type === "date" ? toDisplayDate(value) : value || "-"}</span>
        )}
      </div>
    </div>
  );
};

// ---- Row = full width single Field with its own bottom border ----
const Row = (props) => (
  <div className="flex border-b border-black last:border-b-0">
    <Field {...props} />
  </div>
);

// ---- PairRow = do Fields side by side, beech me divider, ek hi bottom border ----
const PairRow = ({ left, right }) => (
  <div className="flex border-b border-black last:border-b-0">
    <div className="w-1/2 border-r border-black flex">
      <Field {...left} />
    </div>
    <div className="w-1/2 flex">
      <Field {...right} />
    </div>
  </div>
);

const KarigarChitthi = () => {
  const { orderId } = useParams();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editMode, setEditMode] = useState(true);
  // Separate loading flag for "Save as PDF" so it doesn't disable/relabel
  // the "Save Chitthi" button (which uses `saving`) while a PDF renders.
  const [generatingPdf, setGeneratingPdf] = useState(false);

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

  // The print header defaults to document.title ("Vite + React"). Give it
  // a proper name in case the browser's "Headers and footers" print
  // option is left on.
  useEffect(() => {
    if (orderInfo.orderId) {
      document.title = `Karigar Chitthi ${orderInfo.orderId} - Nyamah Jewelry`;
    }
  }, [orderInfo.orderId]);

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

  // Renders the chitthi card to a canvas, then drops that image into a
  // single-page A4 PDF and triggers a direct file download — no browser
  // print dialog involved.
  const handleDownloadPdf = async () => {
    const element = document.getElementById("chitthi-print-area");
    if (!element) return;

    setGeneratingPdf(true);
    try {
      const canvas = await html2canvas(element, {
        scale: 2, // render at 2x for crisper text/lines in the PDF
        useCORS: true,
        backgroundColor: "#ffffff",
      });
      const imgData = canvas.toDataURL("image/png");

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Karigar-Chitthi-${orderInfo.orderId || orderId}.pdf`);
    } catch (err) {
      console.error("PDF generation error:", err);
      setError("Could not generate PDF.");
    } finally {
      setGeneratingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  return (
    <div id="chitthi-page-wrapper" className="max-w-3xl mx-auto p-4">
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
          <button
            className="btn btn-outline btn-sm"
            onClick={handleDownloadPdf}
            disabled={generatingPdf}
          >
            {generatingPdf ? "Generating PDF..." : "Save as PDF"}
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error mb-4 text-sm print:hidden">{error}</div>
      )}

      {/* ---- Compact card, reference photo jaisa: left me info, right me khaali photo box ---- */}
      <div
        id="chitthi-print-area"
        className="max-w-xl mx-auto border-2 border-black bg-white text-black flex"
      >
        {/* Left: info table */}
        <div className="flex-1 min-w-0">
          <div className="text-center py-1.5 border-b-2 border-black">
            <h2 className="text-sm font-bold tracking-wide">KARIGAR CHITTHI</h2>
          </div>

          <Row label="Order No." readOnlyValue={orderInfo.orderId} />
          <Row
            label="Karigar Name"
            readOnlyValue={
              karigarLoading
                ? "Loading..."
                : karigarName || orderInfo.assignedKarigar || "Not Assigned"
            }
          />
          <PairRow
            left={{ label: "Item", readOnlyValue: orderInfo.productName }}
            right={{ label: "Gold Type", readOnlyValue: orderInfo.goldType }}
          />
          <PairRow
            left={{ label: "Gold Colour", readOnlyValue: orderInfo.goldColour }}
            right={{ label: "Size / Length", readOnlyValue: [orderInfo.size, orderInfo.length].filter(Boolean).join(" / ") }}
          />

          <PairRow
            left={{ label: "Order Date", name: "orderDate", type: "date", editMode, value: chitthi.orderDate, onChange: handleChange }}
            right={{ label: "Delivery Date", name: "deliveryDate", type: "date", editMode, value: chitthi.deliveryDate, onChange: handleChange }}
          />
          <PairRow
            left={{ label: "Quantity", name: "quantity", type: "number", editMode, value: chitthi.quantity, onChange: handleChange }}
            right={{ label: "Gross Wt (g)", name: "grossWeight", type: "number", editMode, value: chitthi.grossWeight, onChange: handleChange }}
          />
          <PairRow
            left={{ label: "Natural Dia. Wt", name: "naturalDiamondWeight", type: "number", editMode, value: chitthi.naturalDiamondWeight, onChange: handleChange }}
            right={{ label: "Lab Grown Dia. Wt", name: "labGrownDiamondWeight", type: "number", editMode, value: chitthi.labGrownDiamondWeight, onChange: handleChange }}
          />
          <PairRow
            left={{ label: "Precious Stone Wt", name: "preciousStoneWeight", type: "number", editMode, value: chitthi.preciousStoneWeight, onChange: handleChange }}
            right={{ label: "Semi Precious Wt", name: "semiPreciousStoneWeight", type: "number", editMode, value: chitthi.semiPreciousStoneWeight, onChange: handleChange }}
          />
          <PairRow
            // left={{ label: "Gem Stone Wt", name: "gemStoneWeight", type: "number", editMode, value: chitthi.gemStoneWeight, onChange: handleChange }}
            right={{ label: "Pearl Wt", name: "pearlWeight", type: "number", editMode, value: chitthi.pearlWeight, onChange: handleChange }}
          />
          <Row label="Closure" name="closure" editMode={editMode} value={chitthi.closure} onChange={handleChange} />

          <div className="border-t border-black">
            <div className="px-2 py-1 text-[11px] font-semibold bg-gray-50 print:bg-transparent border-b border-black">
              Remarks
            </div>
            <div className="px-2 py-1.5 text-[11px] min-h-[34px]">
              {editMode ? (
                <textarea
                  name="remarks"
                  value={chitthi.remarks}
                  onChange={handleChange}
                  rows={2}
                  className="w-full bg-transparent outline-none resize-none text-[11px]"
                />
              ) : (
                <span className="font-semibold text-red-600">{chitthi.remarks || "-"}</span>
              )}
            </div>
          </div>
        </div>

        {/* Right: khaali box — print ke baad yaha haath se photo paste karo */}
        <div className="w-[170px] shrink-0 border-l-2 border-black flex items-center justify-center p-1.5">
          <div className="w-full h-full min-h-[260px] border border-dashed border-gray-400 print:border-black flex items-center justify-center text-center px-1">
            <span className="text-[9px] text-gray-400 print:hidden leading-tight">
              Reference Photo <br /> Paste Here
            </span>
          </div>
        </div>
      </div>

      <style>{`
        @page { size: A4; margin: 0; }
        @media print {
          html, body { background: white !important; margin: 0 !important; padding: 0 !important; }

          #chitthi-page-wrapper {
            min-height: 0 !important;
            height: auto !important;
          }

          body * { visibility: hidden; }
          #chitthi-print-area, #chitthi-print-area * { visibility: visible; }
          #chitthi-print-area {
            position: absolute;
            top: 10mm;
            left: 10mm;
            width: 190mm;
            max-width: 190mm;
            min-height: 0 !important;
            height: auto !important;
            margin: 0;
          }
        }
      `}</style>
    </div>
  );
};

export default KarigarChitthi;