import axios from "axios";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";

const GOLD_VALUE_FACTOR = {
  "18K": 76/99.5,
  "14K": 58.5/99.5,
  "10K": 41.7/99.5,
  "9K": 38/99.5,
};

const numberToWords = (num) => {
  if (num === null || num === undefined || isNaN(num)) return "-";
  num = Math.round(num);
  if (num === 0) return "Zero Rupees Only";

  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];
  const twoDigits = (n) => {
    if (n < 20) return ones[n];
    return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
  };
  const threeDigits = (n) => {
    if (n < 100) return twoDigits(n);
    return (
      ones[Math.floor(n / 100)] +
      " Hundred" +
      (n % 100 ? " " + twoDigits(n % 100) : "")
    );
  };
  let result = "";
  const crore = Math.floor(num / 10000000);
  num %= 10000000;
  const lakh = Math.floor(num / 100000);
  num %= 100000;
  const thousand = Math.floor(num / 1000);
  num %= 1000;
  const hundred = num;
  if (crore) result += threeDigits(crore) + " Crore ";
  if (lakh) result += threeDigits(lakh) + " Lakh ";
  if (thousand) result += threeDigits(thousand) + " Thousand ";
  if (hundred) result += threeDigits(hundred);
  return result.trim() + " Rupees Only";
};

const LabourBill = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [karigar, setKarigar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);
  // Separate loading flag for "Save as PDF" so it doesn't disable/relabel
  // the "Save Labour Charge" button (which uses `saving`) while a PDF renders.
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  // Labour charge (₹/g) is entered manually on this bill, not pulled
  // automatically from the invoice.
  const [labourRate, setLabourRate] = useState("");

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

        // If this order already has a saved labour charge, prefill it so
        // reopening the bill shows what was entered before.
        if (
          fetchedOrder?.labourCharged !== undefined &&
          fetchedOrder?.labourCharged !== null
        ) {
          setLabourRate(String(fetchedOrder.labourCharged));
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
      document.title = `Labour Bill ${order?.invoice?.[0]?.invoiceNumber || order?._id || ""} - Nyamah Jewelry`;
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
  const diamondWeightTotal = labGrownDiamondWeight + naturalDiamondWeight;
  const labourTotal = (Number(labourRate) || 0) * netGoldWt;
  const goldTypeRaw = (order.product?.goldType || "").toString().trim();
  const karatLabel = goldTypeRaw.toUpperCase() || "-";
  const purityFactor = GOLD_VALUE_FACTOR[karatLabel] ?? 1;
  const pureGoldWeight = netGoldWt * purityFactor;

  // Bill date is fixed to 4 days before the invoice date (falls back to
  // the order's creation date, minus 4 days, if no invoice date exists).
  const billDate = inv.invoiceDate
    ? new Date(inv.invoiceDate)
    : order.createdAt
      ? new Date(order.createdAt)
      : null;
  if (billDate) {
    billDate.setDate(billDate.getDate() - 4);
  }
  const billDateFormatted = billDate
    ? billDate.toLocaleDateString("en-GB").split("/").join("-")
    : "-";

  const handlePrint = () => {
    window.print();
  };

  // Renders the bill to a canvas, then drops that image into a
  // single-page A4 PDF and triggers a direct file download — no browser
  // print dialog involved.
  const handleDownloadPdf = async () => {
    const element = document.getElementById("labour-bill-print-area");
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
        `Labour-Bill-${inv.invoiceNumber || order?._id || orderId}.pdf`,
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
        { labourCharged: Number(labourRate) || 0 },
        { withCredentials: true },
      );
      setOrder(res.data.order);
      showMessage("Labour charge saved.", "success");
    } catch (err) {
      console.log(err);
      showMessage(
        err.response?.data?.message || "Failed to save labour charge.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

   const handleCompleteOrder = async () => {
    try {
      setSaving(true);

      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/order/${orderId}`,
        { completed: true },
        { withCredentials: true },
      );
      console.log(res.data);
      setOrder(res.data.order);
      showMessage("Order marked as completed.", "success");
    } catch (err) {
      showMessage(
        err.response?.data?.message || "Something went wrong.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };


  return (
    <div
      id="labour-bill-page-wrapper"
      className="min-h-screen bg-gray-200 py-8 print:bg-white print:py-0"
    >
      <style>{`
  @page { size: A4; margin: 0; }
  @media print {
    .no-print { display: none !important; }
    html, body { background: white !important; margin: 0 !important; padding: 0 !important; }

    #labour-bill-page-wrapper {
      min-height: 0 !important;
      height: auto !important;
    }

    body * { visibility: hidden; }
    #labour-bill-print-area, #labour-bill-print-area * { visibility: visible; }
    #labour-bill-print-area {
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
        id="labour-bill-print-area"
        className="w-[210mm] min-h-[148mm] mx-auto bg-white shadow-lg border border-black text-[11px] text-black p-6 print:shadow-none"
      >
        {/* Header */}
        <div className="text-center">
          <h1 className="text-lg font-bold tracking-wide">
            {karigar?.name || ""}
          </h1>
          <h1 className="text-sm tracking-wide m-4">
            {karigar?.address || ""}
          </h1>
        </div>
        {/* Header */}
        <div className="text-center">
          <h1 className="text-sm font-bold tracking-wide m-4">Labour Bill</h1>
        </div>
        <div className="flex justify-between items-start mb-4">
          <div className="text-sm leading-5 mt-4">
            <p className="font-bold">For</p>
            <p>Soni and Co.,</p>
            <p>B55/536, 11th Road, Gandhi Nagar,</p>
            <p>M.I.G Group 6 Premises, Bandra (East),</p>
            <p>Mumbai - 400051</p>
            <p className="mt-4">Pan no: AEIFS8563G</p>
            <p>GST: 27AEIFS8563G1ZI</p>
          </div>
          <div>
            <p className="font-bold">Bill No : {inv.invoiceNumber}</p>
            <p className="font-bold">Date : {billDateFormatted}</p>
          </div>
        </div>

        <p className="text-sm mb-3">
          Please receive herewith finished gold jewelry, materials provided by
          you and jewelry made as per your instructions.
        </p>

        {/* Table */}
        <table className="w-full border-collapse text-[11px] mb-4">
          <thead>
            <tr>
              <th className="border border-black px-2 py-1 w-[10%]">
                Sr. no.
              </th>
              <th className="border border-black px-2 py-1">Description</th>
              <th className="border border-black px-2 py-1 w-[16%]">
                Weight
                <br />
                grms/cts
              </th>
              <th className="border border-black px-2 py-1 w-[14%]">
                Gold
                <br />
                charges
              </th>
              <th className="border border-black px-2 py-1 w-[14%]">
                Labour
                <br />
                charges
              </th>
              <th className="border border-black px-2 py-1 w-[16%]">
                Remarks
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-black text-center px-2 py-1">
                1
              </td>
              <td className="border border-black px-2 py-1">
                {order.product?.productName || "-"}
                {karatLabel !== "-" ? ` ${karatLabel}` : ""}
              </td>
              <td className="border border-black px-2 py-1"></td>
              <td className="border border-black px-2 py-1"></td>
              <td className="border border-black px-2 py-1"></td>
              <td className="border border-black px-2 py-1"></td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-1"></td>
              <td className="border border-black px-2 py-1">Gross weight</td>
              <td className="border border-black text-right px-2 py-1">
                {grossWeight.toFixed(3)}
              </td>
              <td className="border border-black px-2 py-1"></td>
              <td className="border border-black px-2 py-1"></td>
              <td className="border border-black px-2 py-1"></td>
            </tr>
            {diamondWeightTotal > 0 && (
              <tr>
                <td className="border border-black px-2 py-1"></td>
                <td className="border border-black px-2 py-1">
                  Lab/Natural diamonds
                </td>
                <td className="border border-black text-right px-2 py-1">
                  {diamondWeightTotal.toFixed(3)}
                </td>
                <td className="border border-black px-2 py-1"></td>
                <td className="border border-black px-2 py-1"></td>
                <td className="border border-black px-2 py-1"></td>
              </tr>
            )}
            <tr>
              <td className="border border-black px-2 py-1"></td>
              <td className="border border-black px-2 py-1">Net weight</td>
              <td className="border border-black text-right px-2 py-1">
                {netGoldWt.toFixed(3)}
              </td>
              <td className="border border-black px-2 py-1"></td>
              {/* Labour charge is entered here manually — this is the
                  only editable field on the bill, everything else is
                  read from the order/invoice. */}
              <td className="border border-black px-2 py-1 no-print-border">
                <input
                  type="number"
                  inputMode="decimal"
                  value={labourRate}
                  onChange={(e) => setLabourRate(e.target.value)}
                  placeholder="₹/g"
                  className="w-full text-right outline-none bg-transparent focus:bg-yellow-50 print:focus:bg-transparent"
                />
              </td>
              <td className="border border-black px-2 py-1"></td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-1"></td>
              <td className="border border-black px-2 py-1">PG</td>
              <td className="border border-black text-right px-2 py-1">
                {pureGoldWeight.toFixed(3)}
              </td>
              <td className="border border-black px-2 py-1"></td>
              <td className="border border-black px-2 py-1"></td>
              <td className="border border-black px-2 py-1"></td>
            </tr>
          </tbody>
          <tfoot>
            <tr className="font-semibold">
              <td
                className="border border-black text-right px-2 py-1"
                colSpan={4}
              >
                Total
              </td>
              <td className="border border-black text-right px-2 py-1">
                {labourTotal.toFixed(0)}
              </td>
              <td className="border border-black px-2 py-1"></td>
            </tr>
          </tfoot>
        </table>

        <p className="text-sm mb-4">
          <span className="font-semibold">Description of goods :</span>{" "}
          {numberToWords(labourTotal)}
        </p>

        {/* Signatures */}
        <div className="flex justify-between items-end mt-10 text-sm">
          <div>
            <p>Reciever's signature: ____________________</p>
            <p className="mt-1">Name: Shrishti Soni</p>
            <p className="mt-1">Pan No.: DPIPS0006A</p>
          </div>
          <div className="text-right">
            <p>signature: ____________________</p>
            <p>Name : {karigar?.name || "-"}</p>
            <p>Pan no.: {karigar?.panNumber || "-"}</p>
          </div>
        </div>
      </div>

      {/* Action buttons (hidden on print) */}
      <div className="no-print max-w-[210mm] mx-auto mt-4 flex items-center justify-end gap-3 px-2">
        <button
          onClick={handleSave}
          disabled={saving}
          className="btn btn-secondary px-4 py-2 rounded-md disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {saving ? "Saving..." : "Save Labour Charge"}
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
        <button
          onClick={handleCompleteOrder}
          disabled={saving || order.completed}
          className="px-4 py-2 rounded-md bg-green-600 text-white cursor-pointer"
        >
          {order.completed ? "Order Completed" : "Mark Order Completed"}
        </button>
      </div>
    </div>
  );
};

export default LabourBill;