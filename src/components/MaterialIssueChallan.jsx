import axios from "axios";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";

const GOLD_VALUE_FACTOR = {
  "18K": 76 / 99.5,
  "14K": 58.5 / 99.5,
  "10K": 41.7 / 99.5,
  "9K": 38 / 99.5,
};

// HSN codes for individually-listed gem types on this memo. Precious /
// semi-precious stone and pearl codes weren't specified for raw-material
// issue, so those show "-" until confirmed.
const GEM_HSN_CODES = {
  labGrown: "71049120",
  natural: "71023910",
  precious: "7103",
  semiPrecious: "7103",
  pearl: "7101",
};

const formatDate = (date) => {
  if (!date) return "-";
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const y = date.getFullYear();
  return `${d}-${m}-${y}`;
};

const MaterialIssueChallan = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [karigar, setKarigar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);
  // Separate loading flag for "Save as PDF" so it doesn't disable/relabel
  // the "Save Challan Details" button (which uses `saving`) while a PDF renders.
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  // Challan No. is still entered manually per issue and saved on the
  // order so reopening the bill shows what was entered before. Challan
  // Date is no longer manual — it's derived from the invoice date.
  const [challanNo, setChallanNo] = useState("");

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
    setTimeout(() => setMessage(""), 2500);
  };

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        const res = await axios.get(
          `${import.meta.env.VITE_API_URL}/order/${orderId}`,
          { withCredentials: true },
        );
        const fetchedOrder = res.data.order;
        setOrder(fetchedOrder);

        // Prefill from whatever was already saved on this order.
        if (fetchedOrder?.challanNo) {
          setChallanNo(fetchedOrder.challanNo);
        }

        if (fetchedOrder?.assignedKarigar) {
          try {
            const karigarRes = await axios.get(
              `${import.meta.env.VITE_API_URL}/karigar/${fetchedOrder.assignedKarigar}`,
              { withCredentials: true },
            );
            setKarigar(karigarRes.data.karigar);
          } catch (karigarErr) {
            console.log(karigarErr);
            setKarigar(null);
          }
        }
      } catch (err) {
        console.log(err);
        setErrorMsg(
          err.response?.data?.message || "Unable to load this order.",
        );
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [orderId]);

  // The print header defaults to document.title ("Vite + React"). Give it
  // a proper name in case the browser's "Headers and footers" print
  // option is left on.
  useEffect(() => {
    if (order) {
      document.title = `Material Issue Challan ${order?.invoice?.[0]?.invoiceNumber || order?._id || ""} - Nyamah Jewelry`;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex justify-center items-center h-screen text-center px-4">
        <p className="text-red-600 font-medium">
          {errorMsg || "Order not found."}
        </p>
      </div>
    );
  }

  const inv = order.invoice?.[0] || {};
  const grossWeight = Number(inv.grossWeight) || 0;
  const netGoldWt = Number(inv.netGoldWt) || 0;
  const labGrownDiamondWeight = Number(inv.labGrownDiamondWeight) || 0;
  const naturalDiamondWeight = Number(inv.naturalDiamondWeight) || 0;
  const preciousStoneWeight = Number(inv.preciousStoneWeight) || 0;
  const semiPreciousStoneWeight = Number(inv.semiPreciousStoneWeight) || 0;
  const pearlWeight = Number(inv.pearlWeight) || 0;
  const goldTypeRaw = (order.product?.goldType || "").toString().trim();
  const karatLabel = goldTypeRaw.toUpperCase() || "-";
  const purityFactor = GOLD_VALUE_FACTOR[karatLabel] ?? 1;

  // Challan Date = invoice date minus 5 days. No manual entry — purely
  // derived from the invoice already saved on this order.
  const invoiceDateRaw = inv.invoiceDate ? new Date(inv.invoiceDate) : null;
  let challanDateComputed = null;
  if (invoiceDateRaw && !isNaN(invoiceDateRaw)) {
    challanDateComputed = new Date(invoiceDateRaw);
    challanDateComputed.setDate(challanDateComputed.getDate() - 10);
  }
  const challanDateFormatted = formatDate(challanDateComputed);
  // ISO (yyyy-mm-dd) form for saving to the backend.
  const challanDateIso = challanDateComputed
    ? challanDateComputed.toISOString().split("T")[0]
    : null;

  // Each individually-listed gem row: { key, label, weight, hsn }.
  const gemRows = [
    {
      key: "labGrown",
      label: "LAB GROWN DIAMOND",
      weight: labGrownDiamondWeight,
      hsn: GEM_HSN_CODES.labGrown,
    },
    {
      key: "natural",
      label: "NATURAL DIAMOND",
      weight: naturalDiamondWeight,
      hsn: GEM_HSN_CODES.natural,
    },
    {
      key: "precious",
      label: "PRECIOUS STONE",
      weight: preciousStoneWeight,
      hsn: GEM_HSN_CODES.precious,
    },
    {
      key: "semiPrecious",
      label: "SEMI-PRECIOUS STONE",
      weight: semiPreciousStoneWeight,
      hsn: GEM_HSN_CODES.semiPrecious,
    },
    {
      key: "pearl",
      label: "PEARL",
      weight: pearlWeight,
      hsn: GEM_HSN_CODES.pearl,
    },
  ].filter((row) => row.weight > 0);

  const handlePrint = () => {
    window.print();
  };

  // Renders the challan to a canvas, then drops that image into a
  // single-page A4 PDF and triggers a direct file download — no browser
  // print dialog involved.
  const handleDownloadPdf = async () => {
    const element = document.getElementById("material-issue-print-area");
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
      pdf.save(
        `Material-Issue-Challan-${inv.invoiceNumber || order?._id || orderId}.pdf`,
      );
    } catch (err) {
      console.log(err);
      showMessage("Could not generate PDF", "error");
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/order/${orderId}`,
        {
          challanNo,
          challanDate: challanDateIso,
        },
        { withCredentials: true },
      );
      setOrder(res.data.order);
      showMessage("Challan details saved.", "success");
    } catch (err) {
      console.log(err);
      showMessage(
        err.response?.data?.message || "Failed to save challan details.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      id="material-issue-page-wrapper"
      className="min-h-screen bg-gray-200 py-8 print:bg-white print:py-0"
    >
      <style>{`
  @page { size: A4; margin: 0; }
  @media print {
    .no-print { display: none !important; }
    html, body { background: white !important; margin: 0 !important; padding: 0 !important; }

    #material-issue-page-wrapper {
      min-height: 0 !important;
      height: auto !important;
    }

    body * { visibility: hidden; }
    #material-issue-print-area, #material-issue-print-area * { visibility: visible; }
    #material-issue-print-area {
      position: absolute;
      top: 10mm;
      left: 10mm;
      width: 190mm;
      min-height: 0 !important;
      height: auto !important;
      margin: 0;
      box-shadow: none !important;
      border: none !important;
    }
  }
`}</style>

      {message && (
        <div
          className={`no-print fixed top-4 right-4 z-50 rounded-lg px-4 py-3 shadow-lg text-sm font-medium text-white transition-all ${
            messageType === "error" ? "bg-red-600" : "bg-green-600"
          }`}
        >
          {message}
        </div>
      )}

      <div
        id="material-issue-print-area"
        className="w-[210mm] min-h-[297mm] mx-auto bg-white shadow-lg border border-black text-[10px] text-black print:shadow-none"
      >
        {/* Title */}
        <table className="w-full border-collapse border border-black text-[10px]">
          <tbody>
            <tr>
              <td className="border border-black text-center font-bold text-[16px] py-2">
                Material Issue For Jobwork
              </td>
            </tr>
            <tr>
              <td className="border border-black text-center text-[9px] py-1">
                Invoice issued under section 31 of the CGST Act, 2017 read
                with Rule 46 of Central Goods and Services Tax Rules,2017
              </td>
            </tr>
          </tbody>
        </table>

        {/* Supplier Details / Material Issue Details */}
        <table className="w-full border-collapse text-[10px]">
          <tbody>
            <tr>
              <td className="border border-black align-top p-2 w-1/2">
                <p className="font-semibold">Supplier Details:</p>
                <p>
                  <span className="font-semibold">Name :</span> SONI AND CO.
                </p>
                <p>
                  <span className="font-semibold">Address :</span> B55/536,
                  11th Road, Gandhi Nagar, M.I.G Group 6 Premises, Bandra
                  (East), Mumbai - 400051
                </p>
                <p className="">
                  <span className="font-semibold">GSTIN/UIN :</span>{" "}
                  27AEIFS8563G1ZI
                </p>
                <p>
                  <span className="font-semibold">PAN NO :</span> AEIFS8563G
                </p>
                <p>
                  <span className="font-semibold">State Name :</span>{" "}
                  Maharashtra
                </p>
                <p>
                  <span className="font-semibold">State Code :</span> 27
                </p>
              </td>
              <td className="border border-black align-top p-2 w-1/2">
                <p className="font-semibold">Material Issue Details:</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="font-semibold whitespace-nowrap">
                    Challan No. :
                  </span>
                  {/* <input
                    type="text"
                    value={challanNo}
                    onChange={(e) => setChallanNo(e.target.value)}
                    placeholder="e.g. MN06/2026-27"
                    className="border-b border-dotted border-gray-400 outline-none bg-transparent focus:bg-yellow-50 print:focus:bg-transparent flex-1"
                  /> */}
                  <span>{inv.invoiceNumber}</span>
                </div>
                {/* Challan Date — derived from invoice date minus 5 days,
                    no longer a manual input. */}
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-semibold whitespace-nowrap">
                    Challan Date :
                  </span>
                  <span>{challanDateFormatted}</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        {/* Customer (Karigar) Details */}
        <table className="w-full border-collapse text-[10px]">
          <tbody>
            <tr>
              <td className="border border-black align-top p-2">
                <p className="font-semibold">Customer Details:</p>
                <p>
                  <span className="font-semibold">Party Name :</span>{" "}
                  {karigar?.name || "-"}
                </p>
                <p>
                  <span className="font-semibold">Address :</span>{" "}
                  {karigar?.address || "-"}
                </p>
                <p className="">
                  <span className="font-semibold">GSTIN/UIN :</span>{" "}
                  {karigar?.gstin || "-"}
                </p>
                <p>
                  <span className="font-semibold">PAN NO :</span>{" "}
                  {karigar?.panNumber || "-"}
                </p>
                <p>
                  <span className="font-semibold">State Name :</span>{" "}
                  {karigar?.state || "-"}
                </p>
                <p>
                  <span className="font-semibold">State Code :</span>{" "}
                  {karigar?.stateCode || "-"}
                </p>
              </td>
            </tr>
          </tbody>
        </table>

        {/* Goods Table */}
        <table className="w-full border-collapse text-[10px] table-fixed">
          <thead>
            <tr>
              <th className="border border-black px-1 py-1 w-[40px]">
                Sr.No
              </th>
              <th className="border border-black px-1 py-1">
                Description Of Goods
              </th>
              <th className="border border-black px-1 py-1 w-[70px]">
                HSN/SAC
                <br />
                Code
              </th>
              <th className="border border-black px-1 py-1 w-[55px]">
                Quantity
              </th>
              <th className="border border-black px-1 py-1 w-[45px]">
                Units
              </th>
              <th className="border border-black px-1 py-1 w-[80px]">
                Amount
                <br />
                INR
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-black text-center align-top px-1 py-1">
                1
              </td>
              <td className="border border-black align-top px-1 py-1">
                GOLD(99.5)
                <br />
                <span className="text-[9px]">
                  (Clarity : {karatLabel} Gross Wts: {grossWeight.toFixed(3)}{" "}
                  gm , Net Wts: {netGoldWt.toFixed(3)} gm)
                </span>
              </td>
              <td className="border border-black text-center align-top px-1 py-1">
                71081300
              </td>
              <td className="border border-black text-right align-top px-1 py-1">
                {(netGoldWt * purityFactor).toFixed(3)}
              </td>
              <td className="border border-black text-center align-top px-1 py-1">
                gm.
              </td>
              <td className="border border-black text-right align-top px-1 py-1">
                -
              </td>
            </tr>
            {/* Each gem type gets its own row, individually — no combined
                "diamonds" total anymore. */}
            {gemRows.map((row, idx) => (
              <tr key={row.key}>
                <td className="border border-black text-center align-top px-1 py-1">
                  {idx + 2}
                </td>
                <td className="border border-black align-top px-1 py-1">
                  {row.label}
                </td>
                <td className="border border-black text-center align-top px-1 py-1">
                  {row.hsn || "-"}
                </td>
                <td className="border border-black text-right align-top px-1 py-1">
                  {row.weight.toFixed(3)}
                </td>
                <td className="border border-black text-center align-top px-1 py-1">
                  cts.
                </td>
                <td className="border border-black text-right align-top px-1 py-1">
                  -
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="font-semibold">
              <td className="border border-black text-center px-1 py-1" colSpan={5}>
                Total
              </td>
              <td className="border border-black text-right px-1 py-1">-</td>
            </tr>
          </tfoot>
        </table>

        {/* Shipping / Totals block */}
        <table className="w-full border-collapse text-[10px]">
          <tbody>
            <tr>
              <td className="border border-black align-top p-2 w-1/2" rowSpan={4}>
                <p>
                  <span className="font-semibold">Shipping Through :</span>
                </p>
                <p className="mt-4">
                  <span className="font-semibold">
                    If GR/Vehicle/A.W No.:
                  </span>
                </p>
                <p className="mt-4">
                  <span className="font-semibold">
                    Advance Voucher No. if any:
                  </span>
                </p>
              </td>
              <td className="border border-black px-2 py-1 font-semibold">
                Total Assessable Value
              </td>
              <td className="border border-black text-right px-2 py-1">-</td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-1 font-semibold">
                CGST
              </td>
              <td className="border border-black text-right px-2 py-1">-</td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-1 font-semibold">
                SGST
              </td>
              <td className="border border-black text-right px-2 py-1">-</td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-1 font-semibold">
                IGST
              </td>
              <td className="border border-black text-right px-2 py-1">-</td>
            </tr>
            <tr>
              <td className="border border-black align-top p-2"></td>
              <td className="border border-black px-2 py-1 font-semibold">
                Rounding
              </td>
              <td className="border border-black text-right px-2 py-1">-</td>
            </tr>
            <tr>
              <td className="border border-black p-2"></td>
              <td className="border border-black px-2 py-1 font-bold">
                Grand Total
              </td>
              <td className="border border-black text-right font-bold px-2 py-1">
                -
              </td>
            </tr>
          </tbody>
        </table>

        {/* Amount in words + Terms */}
        <table className="w-full border-collapse text-[9px]">
          <tbody>
            <tr>
              <td className="border border-black px-2 py-1 font-semibold">
                Total Amount In Words :-
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-2 align-top">
                <p className="font-semibold">Terms &amp; Conditions :</p>
                <p>
                  1. Objection if any to this memo should be raised within 7
                  days of it's receipt or other wise it will be considered as
                  accepted by you.
                </p>
                <p>
                  2. No claim for damage,breakage and/or pilferage after
                  delivery is given or bill is prepared and/or in transit
                  shall be entertained.
                </p>
                <p>
                  3. Interest of 2% per month will be charged on all accounts
                  unpaid after due date.
                </p>
                <p>4. Any disputes subject to Mumbai jurisdiction only.</p>
                <p className="mt-2">
                  The Diamonds herein invoiced have been purchased from
                  legitimate sources not involved in funding conflict and in
                  compliance with United Nations resolutions. The seller
                  hereby guarantees that these Diamonds are conflict free,
                  based on personal knowledge, and/or written guarantees
                  provided by the supplier of these Diamonds.
                </p>
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-2">
                No E-way bill is required to be generated as the goods
                covered under this invoice/challan are exempted as per serial
                number 4/5 of Annexure to rule 138 (14) of the CGST rules
                2017
              </td>
            </tr>
          </tbody>
        </table>

        {/* Signatures */}
        <table className="w-full border-collapse text-[10px]">
          <tbody>
            <tr>
              <td className="border border-black align-top px-2 py-6 text-left">
                <p>For SONI AND CO.</p>
                <p className="mt-8">Authorised Signatory</p>
              </td>
              <td className="border border-black align-top px-2 py-6 w-1/2">
                Receiver Sign &amp; Seal
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Action buttons (hidden on print) */}
      <div className="no-print max-w-[210mm] mx-auto mt-4 flex items-center justify-end gap-3 px-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn btn-secondary px-4 py-2 rounded-md disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {saving ? "Saving..." : "Save Challan Details"}
        </button>
        <button
          onClick={handlePrint}
          className="btn btn-primary px-4 py-2 rounded-md"
        >
          Print Invoice
        </button>
        <button
          onClick={handleDownloadPdf}
          disabled={generatingPdf}
          className="btn btn-outline px-4 py-2 rounded-md border border-gray-400 font-medium hover:bg-gray-100 disabled:opacity-60 disabled:cursor-not-allowed transition"
        >
          {generatingPdf ? "Generating PDF..." : "Save as PDF"}
        </button>
      </div>
    </div>
  );
};

export default MaterialIssueChallan;