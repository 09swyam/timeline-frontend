import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";

const API_URL = import.meta.env.VITE_API_URL;

const MAX_IMAGES = 5;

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

// -----------------------------------------------------
// Field
// -----------------------------------------------------

const Field = ({
  label,
  name,
  type = "text",
  readOnlyValue,
  editMode,
  value,
  onChange,
}) => {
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
          <span>
            {type === "date" ? toDisplayDate(value) : value || "-"}
          </span>
        )}
      </div>
    </div>
  );
};

// -----------------------------------------------------
// Row
// -----------------------------------------------------

const Row = (props) => (
  <div className="flex border-b border-black last:border-b-0">
    <Field {...props} />
  </div>
);

// -----------------------------------------------------
// Pair Row
// -----------------------------------------------------

const PairRow = ({ left, right }) => (
  <div className="flex border-b border-black last:border-b-0">
    <div className="w-1/2 border-r border-black flex">
      {left ? <Field {...left} /> : <div className="flex-1" />}
    </div>

    <div className="w-1/2 flex">
      {right ? <Field {...right} /> : <div className="flex-1" />}
    </div>
  </div>
);

// -----------------------------------------------------
// Main Component
// -----------------------------------------------------

const KarigarChitthi = () => {
  const { orderId } = useParams();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editMode, setEditMode] = useState(true);

  // Separate loading state for PDF
  const [generatingPdf, setGeneratingPdf] = useState(false);
  // Separate loading state for Image
  const [generatingImage, setGeneratingImage] = useState(false);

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

  // Reference images
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);

  // Karigar name
  const [karigarName, setKarigarName] = useState("");
  const [karigarLoading, setKarigarLoading] = useState(false);

  // -----------------------------------------------------
  // Fetch Chitthi
  // -----------------------------------------------------

  useEffect(() => {
    if (!orderId) return;

    const fetchChitthi = async () => {
      setLoading(true);
      setError("");

      try {
        const res = await axios.get(
          `${API_URL}/order/${orderId}/chitthi`,
          {
            withCredentials: true,
          }
        );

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

        setImages(data.chitthi?.images || []);

        if (data.chitthi) {
          setChitthi({
            orderDate: toInputDate(data.chitthi.orderDate),
            deliveryDate: toInputDate(data.chitthi.deliveryDate),
            quantity: data.chitthi.quantity ?? 1,
            grossWeight: data.chitthi.grossWeight ?? 0,
            closure: data.chitthi.closure ?? "",
            remarks: data.chitthi.remarks ?? "",
            naturalDiamondWeight:
              data.chitthi.naturalDiamondWeight ?? 0,
            labGrownDiamondWeight:
              data.chitthi.labGrownDiamondWeight ?? 0,
            preciousStoneWeight:
              data.chitthi.preciousStoneWeight ?? 0,
            semiPreciousStoneWeight:
              data.chitthi.semiPreciousStoneWeight ?? 0,
            gemStoneWeight:
              data.chitthi.gemStoneWeight ?? 0,
            pearlWeight:
              data.chitthi.pearlWeight ?? 0,
          });

          setEditMode(false);
        } else {
          setChitthi({
            ...emptyChitthi,
            orderDate: toInputDate(data.createdAt),
          });

          setEditMode(true);
        }
      } catch (err) {
        console.error("Fetch chitthi error:", err);

        setError(
          err.response?.data?.message ||
            "Failed to fetch chitthi data."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchChitthi();
  }, [orderId]);

  // -----------------------------------------------------
  // Fetch Karigar
  // -----------------------------------------------------

  useEffect(() => {
    if (!orderInfo.assignedKarigar) {
      setKarigarName("");
      return;
    }

    const fetchKarigar = async () => {
      setKarigarLoading(true);

      try {
        const res = await axios.get(
          `${API_URL}/karigar/${orderInfo.assignedKarigar}`,
          {
            withCredentials: true,
          }
        );

        setKarigarName(res.data.karigar?.name || "");
      } catch (err) {
        console.error("Fetch karigar error:", err);
        setKarigarName("");
      } finally {
        setKarigarLoading(false);
      }
    };

    fetchKarigar();
  }, [orderInfo.assignedKarigar]);

  // -----------------------------------------------------
  // Document Title
  // -----------------------------------------------------

  useEffect(() => {
    if (orderInfo.orderId) {
      document.title = `Karigar Chitthi ${orderInfo.orderId} - Nyamah Jewelry`;
    }
  }, [orderInfo.orderId]);

  // -----------------------------------------------------
  // Handle Input Change
  // -----------------------------------------------------

  const handleChange = (e) => {
    const { name, value } = e.target;

    setChitthi((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // -----------------------------------------------------
  // Save Chitthi
  // -----------------------------------------------------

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

        naturalDiamondWeight:
          Number(chitthi.naturalDiamondWeight) || 0,

        labGrownDiamondWeight:
          Number(chitthi.labGrownDiamondWeight) || 0,

        preciousStoneWeight:
          Number(chitthi.preciousStoneWeight) || 0,

        semiPreciousStoneWeight:
          Number(chitthi.semiPreciousStoneWeight) || 0,

        gemStoneWeight:
          Number(chitthi.gemStoneWeight) || 0,

        pearlWeight:
          Number(chitthi.pearlWeight) || 0,
      };

      const res = await axios.patch(
        `${API_URL}/order/${orderId}/chitthi`,
        payload,
        {
          withCredentials: true,
        }
      );

      if (res.data.success) {
        alert("Chitthi saved successfully");
        setEditMode(false);
      }
    } catch (err) {
      console.error("Save chitthi error:", err);

      setError(
        err.response?.data?.message ||
          "Failed to save chitthi."
      );
    } finally {
      setSaving(false);
    }
  };

  // -----------------------------------------------------
  // Upload / Delete Images
  // -----------------------------------------------------

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    if (images.length + files.length > MAX_IMAGES) {
      setError(
        `Maximum ${MAX_IMAGES} images allowed. ${
          MAX_IMAGES - images.length
        } aur add kar sakte ho.`
      );
      return;
    }

    setUploading(true);
    setError("");

    try {
      const formData = new FormData();
      files.forEach((f) => formData.append("images", f));

      const res = await axios.post(
        `${API_URL}/order/${orderId}/chitthi/images`,
        formData,
        { withCredentials: true }
      );

      setImages(res.data.images);
    } catch (err) {
      console.error("Upload images error:", err);
      setError(
        err.response?.data?.message || "Failed to upload images."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleImageDelete = async (publicId) => {
    if (!window.confirm("Sure you want to delete this image?")) return;

    setError("");

    try {
      const res = await axios.delete(
        `${API_URL}/order/${orderId}/chitthi/images`,
        { params: { publicId }, withCredentials: true }
      );

      setImages(res.data.images);
    } catch (err) {
      console.error("Delete image error:", err);
      setError(
        err.response?.data?.message || "Failed to delete image."
      );
    }
  };

  // -----------------------------------------------------
  // Print
  // -----------------------------------------------------

  const handlePrint = () => {
    window.print();
  };

  // File name used for both PDF and image downloads
  const fileBaseName = `Karigar-Chitthi-${orderInfo.orderId || orderId}`;

  // -----------------------------------------------------
  // Download PDF
  // -----------------------------------------------------

  const handleDownloadPdf = async () => {
    const element = document.getElementById(
      "chitthi-print-area"
    );

    if (!element) return;

    setGeneratingPdf(true);

    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/png");

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageWidth =
        pdf.internal.pageSize.getWidth();

      const pageHeight =
        pdf.internal.pageSize.getHeight();

      // Small safe margin
      const margin = 5;

      const availableWidth =
        pageWidth - margin * 2;

      const availableHeight =
        pageHeight - margin * 2;

      const canvasRatio =
        canvas.width / canvas.height;

      let imgWidth = availableWidth;
      let imgHeight =
        imgWidth / canvasRatio;

      // Make sure it stays inside A4
      if (imgHeight > availableHeight) {
        imgHeight = availableHeight;
        imgWidth = imgHeight * canvasRatio;
      }

      const x =
        (pageWidth - imgWidth) / 2;

      const y =
        (pageHeight - imgHeight) / 2;

      pdf.addImage(
        imgData,
        "PNG",
        x,
        y,
        imgWidth,
        imgHeight
      );

      pdf.save(`${fileBaseName}.pdf`);
    } catch (err) {
      console.error(
        "PDF generation error:",
        err
      );

      setError("Could not generate PDF.");
    } finally {
      setGeneratingPdf(false);
    }
  };

  // -----------------------------------------------------
  // Download Image (PNG)
  // -----------------------------------------------------

  const handleDownloadImage = async () => {
    const element = document.getElementById(
      "chitthi-print-area"
    );

    if (!element) return;

    setGeneratingImage(true);

    try {
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
      });

      canvas.toBlob((blob) => {
        if (!blob) {
          setError("Could not generate image.");
          setGeneratingImage(false);
          return;
        }

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${fileBaseName}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        setGeneratingImage(false);
      }, "image/png");
    } catch (err) {
      console.error("Image generation error:", err);

      setError("Could not generate image.");
      setGeneratingImage(false);
    }
  };

  // -----------------------------------------------------
  // Loading
  // -----------------------------------------------------

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  // -----------------------------------------------------
  // UI
  // -----------------------------------------------------

  return (
    <div
      id="chitthi-page-wrapper"
      className="min-h-screen bg-gray-200 p-4 print:bg-white print:p-0"
    >
      {/* -------------------------------------------------
          Top Buttons
      -------------------------------------------------- */}

      <div className="flex justify-between items-center mb-4 print:hidden">
        <h1 className="text-2xl font-bold">
          Karigar Chitthi
        </h1>

        <div className="flex gap-2">
          {editMode ? (
            <button
              className="btn btn-primary btn-sm"
              onClick={handleSave}
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : "Save Chitthi"}
            </button>
          ) : (
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setEditMode(true)}
            >
              Edit
            </button>
          )}

          <button
            className="btn btn-secondary btn-sm"
            onClick={handlePrint}
          >
            Print
          </button>

          <button
            className="btn btn-outline btn-sm"
            onClick={handleDownloadPdf}
            disabled={generatingPdf}
          >
            {generatingPdf
              ? "Generating PDF..."
              : "Save as PDF"}
          </button>

          <button
            className="btn btn-outline btn-sm"
            onClick={handleDownloadImage}
            disabled={generatingImage}
          >
            {generatingImage
              ? "Generating Image..."
              : "Save as Image"}
          </button>
        </div>
      </div>

      {/* -------------------------------------------------
          Error
      -------------------------------------------------- */}

      {error && (
        <div className="alert alert-error mb-4 text-sm print:hidden">
          {error}
        </div>
      )}

      {/* =================================================
          A4 PAGE
      ================================================= */}

      <div
        id="chitthi-print-area"
        className="
          w-[210mm]
          h-[297mm]
          mx-auto
          bg-white
          text-black
          border-2
          border-black
          box-border
          overflow-hidden
          flex
          flex-col
        "
      >
        {/* -------------------------------------------------
            Header
        -------------------------------------------------- */}

        <div className="text-center py-3 border-b-2 border-black">
          <h2 className="text-base font-bold tracking-wide">
            KARIGAR CHITTHI
          </h2>
        </div>

        {/* -------------------------------------------------
            Order Details
        -------------------------------------------------- */}

        <Row
          label="Order No."
          readOnlyValue={orderInfo.orderId}
        />

        <Row
          label="Karigar Name"
          readOnlyValue={
            karigarLoading
              ? "Loading..."
              : karigarName ||
                orderInfo.assignedKarigar ||
                "Not Assigned"
          }
        />

        <PairRow
          left={{
            label: "Item",
            readOnlyValue:
              orderInfo.productName,
          }}
          right={{
            label: "Gold Type",
            readOnlyValue:
              orderInfo.goldType,
          }}
        />

        <PairRow
          left={{
            label: "Gold Colour",
            readOnlyValue:
              orderInfo.goldColour,
          }}
          right={{
            label: "Size / Length",
            readOnlyValue: [
              orderInfo.size,
              orderInfo.length,
            ]
              .filter(Boolean)
              .join(" / "),
          }}
        />

        {/* -------------------------------------------------
            Dates
        -------------------------------------------------- */}

        <PairRow
          left={{
            label: "Order Date",
            name: "orderDate",
            type: "date",
            editMode,
            value: chitthi.orderDate,
            onChange: handleChange,
          }}
          right={{
            label: "Delivery Date",
            name: "deliveryDate",
            type: "date",
            editMode,
            value: chitthi.deliveryDate,
            onChange: handleChange,
          }}
        />

        {/* -------------------------------------------------
            Quantity / Gross Weight
        -------------------------------------------------- */}

        <PairRow
          left={{
            label: "Quantity",
            name: "quantity",
            type: "number",
            editMode,
            value: chitthi.quantity,
            onChange: handleChange,
          }}
          right={{
            label: "Gross Wt (g)",
            name: "grossWeight",
            type: "number",
            editMode,
            value: chitthi.grossWeight,
            onChange: handleChange,
          }}
        />

        {/* -------------------------------------------------
            Diamond Weight
        -------------------------------------------------- */}

        <PairRow
          left={{
            label: "Natural Dia. Wt",
            name: "naturalDiamondWeight",
            type: "number",
            editMode,
            value:
              chitthi.naturalDiamondWeight,
            onChange: handleChange,
          }}
          right={{
            label: "Lab Grown Dia. Wt",
            name: "labGrownDiamondWeight",
            type: "number",
            editMode,
            value:
              chitthi.labGrownDiamondWeight,
            onChange: handleChange,
          }}
        />

        {/* -------------------------------------------------
            Stone Weight
        -------------------------------------------------- */}

        <PairRow
          left={{
            label: "Precious Stone Wt",
            name: "preciousStoneWeight",
            type: "number",
            editMode,
            value:
              chitthi.preciousStoneWeight,
            onChange: handleChange,
          }}
          right={{
            label: "Semi Precious Wt",
            name: "semiPreciousStoneWeight",
            type: "number",
            editMode,
            value:
              chitthi.semiPreciousStoneWeight,
            onChange: handleChange,
          }}
        />

        {/* -------------------------------------------------
            Gem Stone / Pearl
        -------------------------------------------------- */}

        <PairRow
          left={{
            label: "Gem Stone Wt",
            name: "gemStoneWeight",
            type: "number",
            editMode,
            value: chitthi.gemStoneWeight,
            onChange: handleChange,
          }}
          right={{
            label: "Pearl Wt",
            name: "pearlWeight",
            type: "number",
            editMode,
            value: chitthi.pearlWeight,
            onChange: handleChange,
          }}
        />

        {/* -------------------------------------------------
            Closure
        -------------------------------------------------- */}

        <Row
          label="Closure"
          name="closure"
          editMode={editMode}
          value={chitthi.closure}
          onChange={handleChange}
        />

        {/* -------------------------------------------------
            Remarks
        -------------------------------------------------- */}

        <div className="border-t border-black">
          <div className="px-2 py-2 text-[11px] font-semibold bg-gray-50 print:bg-transparent border-b border-black">
            Remarks
          </div>

          <div className="px-2 py-2 text-[11px] min-h-[60px]">
            {editMode ? (
              <textarea
                name="remarks"
                value={chitthi.remarks}
                onChange={handleChange}
                rows={3}
                className="w-full bg-transparent outline-none resize-none text-[11px]"
              />
            ) : (
              <span className="font-semibold">
                {chitthi.remarks || "-"}
              </span>
            )}
          </div>
        </div>

        {/* -------------------------------------------------
            Reference Images (blank space me)
        -------------------------------------------------- */}

        <div className="flex-1 min-h-0 border-t border-black px-3 py-2 overflow-hidden">
          {/* Ye controls print aur PDF me nahi aayenge */}
          <div
            className="flex justify-between items-center mb-2 print:hidden"
            data-html2canvas-ignore="true"
          >
            <h3 className="font-semibold text-[11px]">
              Reference Images ({images.length}/{MAX_IMAGES})
            </h3>

            {images.length < MAX_IMAGES && (
              <label
                className={`btn btn-xs btn-outline ${
                  uploading ? "btn-disabled" : ""
                }`}
              >
                {uploading ? "Uploading..." : "Add Images"}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  disabled={uploading}
                  onChange={handleImageUpload}
                />
              </label>
            )}
          </div>

          {images.length === 0 && (
            <p
              className="text-[11px] text-gray-400 print:hidden"
              data-html2canvas-ignore="true"
            >
              Please add reference images.
            </p>
          )}

          <div className="grid grid-cols-3 gap-2">
            {images.map((img) => (
              <div
                key={img.publicId}
                className="relative h-[50mm] border border-gray-400 flex items-center justify-center overflow-hidden"
              >
                <img
                  src={img.url}
                  alt="chitthi"
                  crossOrigin="anonymous"
                  className="max-w-full max-h-full object-contain"
                />

                <button
                  className="btn btn-xs btn-error absolute top-1 right-1 print:hidden"
                  data-html2canvas-ignore="true"
                  onClick={() => handleImageDelete(img.publicId)}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* -------------------------------------------------
            Signature Section
        -------------------------------------------------- */}

        <div className="grid grid-cols-2 gap-10 px-6 pt-4 pb-8 text-[11px]">
          <div>
            <div className="border-t border-black pt-2 text-center">
              Karigar Signature
            </div>
          </div>

          <div>
            <div className="border-t border-black pt-2 text-center">
              Authorized Signature
            </div>
          </div>
        </div>
      </div>

      {/* =================================================
          PRINT CSS
      ================================================= */}

      <style>{`
        @page {
          size: A4;
          margin: 0;
        }

        @media print {
          html,
          body {
            background: white !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 210mm !important;
            height: 297mm !important;
          }

          body {
            overflow: hidden !important;
          }

          #chitthi-page-wrapper {
            width: 210mm !important;
            height: 297mm !important;
            min-height: 297mm !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }

          body * {
            visibility: hidden;
          }

          #chitthi-print-area,
          #chitthi-print-area * {
            visibility: visible;
          }

          #chitthi-print-area {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;

            width: 210mm !important;
            height: 297mm !important;
            min-height: 297mm !important;

            margin: 0 !important;
            padding: 0 !important;

            border: 2px solid black !important;
            box-sizing: border-box !important;

            box-shadow: none !important;

            overflow: hidden !important;
          }

          input,
          textarea {
            border: none !important;
            outline: none !important;
          }
        }
      `}</style>
    </div>
  );
};

export default KarigarChitthi;