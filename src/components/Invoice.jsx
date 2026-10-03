import axios from "axios";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";
import nyamahLogo from "../utils/nyamah-logo.png";
import sign from "../utils/sign.jpeg";

/* -------------------------------------------------------------------------
 * CONSTANTS
 * ---------------------------------------------------------------------- */

const CARAT_TO_GRAM = 0.2;

const GOLD_VALUE_FACTOR = {
  "18K": 0.76,
  "14K": 0.6,
  "10K": 0.42,
  "9K": 0.38,
};

const STATE_GST_CODES = {
  "Andhra Pradesh": "37",
  "Arunachal Pradesh": "12",
  Assam: "18",
  Bihar: "10",
  Chhattisgarh: "22",
  Goa: "30",
  Gujarat: "24",
  Haryana: "06",
  "Himachal Pradesh": "02",
  Jharkhand: "20",
  Karnataka: "29",
  Kerala: "32",
  "Madhya Pradesh": "23",
  Maharashtra: "27",
  Manipur: "14",
  Meghalaya: "17",
  Mizoram: "15",
  Nagaland: "13",
  Odisha: "21",
  Punjab: "03",
  Rajasthan: "08",
  Sikkim: "11",
  "Tamil Nadu": "33",
  Telangana: "36",
  Tripura: "16",
  "Uttar Pradesh": "09",
  Uttarakhand: "05",
  "West Bengal": "19",
  "Andaman and Nicobar Islands": "35",
  Chandigarh: "04",
  "Dadra and Nagar Haveli and Daman and Diu": "26",
  Delhi: "07",
  "Jammu and Kashmir": "01",
  Ladakh: "38",
  Lakshadweep: "31",
  Puducherry: "34",
};

const getStateCode = (stateName) => {
  if (!stateName) return "";
  const normalized = stateName.trim().toLowerCase();
  const match = Object.keys(STATE_GST_CODES).find(
    (s) => s.toLowerCase() === normalized,
  );
  return match ? STATE_GST_CODES[match] : "";
};

const HSN_CODE_MAP = {
  "Synthetic Cut & Polished Stone": "7104",
  "CUT & POLISHED DIAMOND": "71023910",
  "CUT & POLISHED LAB GROWN DIAMOND": "71049120",
  "ROUGH DIAMOND (UNWORKED OR SIMPLY SAWN INDUSTRIAL DIAMOND)": "71042110",
  "NON INDUSTRIAL ROUGH DIAMOND": "71042120",
  "LAB GROWN ROUGH DIAMOND": "71042900",
  "JEWELLERY WITH FILIGREE WORK": "71131110",
  "PLAIN SILVER JEWELLERY": "71131141",
  "SILVER JEWELLERY STUDDED WITH PEARL": "71131142",
  "SILVER JEWELLERY STUDDED WITH NATURAL DIAMOND": "71131143",
  "SILVER JEWELLERY STUDDED WITH LAB GROWN DIAMOND": "71131144",
  "SILVER JEWELLERY PARTS": "71131190",
  "PLAIN GOLD JEWELLERY": "71131911",
  "GOLD JEWELLERY STUDDED WITH NATURAL DIAMOND": "71131913",
  "GOLD JEWELLERY STUDDED WITH PEARLS": "71131912",
  "GOLD JEWELLERY STUDDED WITH LAB GROWN DIAMOND": "71131914",
  "GOLD JEWELLERY STUDDED WITH PRECIOUS AND SEMI PRECIOUS STONES": "71131915",
  OTHERS: "71131919",
  "PLATINUM JEWELLERY PLAIN": "71131921",
  "PLATINUM JEWELLERY STUDDED WITH PEARLS": "71131922",
  "PLATINUM JEWELLERY STUDDED WITH NATURAL DIAMOND": "71131923",
  "PLATINUM JEWELLERY STUDDED WITH LAB GROWN DIAMOND": "71131924",
  PARTS: "71131960",
  TANZANITE: "71039952",
  RUBY: "71039110",
  SAPPHIRE: "71039120",
  EMERALDS: "71039130",
  "IMITATION JEWELLERY (IMITATION PEARL OR SYN STN)": "71179010",
  "SEMI PRECIOUS STONES": "71031029",
  LABOUR: "998898",
};

const getHsnCode = (description) => {
  if (!description) return "";
  const normalized = description.trim().toUpperCase();
  const match = Object.keys(HSN_CODE_MAP).find(
    (d) => d.toUpperCase() === normalized,
  );
  return match ? HSN_CODE_MAP[match] : "";
};

// NOTE: every entry must be UPPERCASE because the lookup below uppercases
// the input before checking.
const PURE_GEM_DIAMOND_DESCRIPTIONS = new Set([
  "SYNTHETIC CUT & POLISHED STONE",
  "CUT & POLISHED DIAMOND",
  "CUT & POLISHED LAB GROWN DIAMOND",
  "TANZANITE",
  "RUBY",
  "SAPPHIRE",
  "EMERALDS",
]);

const isPureGemOrDiamondDescription = (description) => {
  if (!description) return false;
  return PURE_GEM_DIAMOND_DESCRIPTIONS.has(description.trim().toUpperCase());
};

const GST_RATE_BY_DESCRIPTION = {
  LABOUR: 5,
  "SEMI PRECIOUS STONES": 0.25,
};

const getSpecialGstRate = (description) => {
  if (!description) return null;
  const normalized = description.trim().toUpperCase();
  return Object.prototype.hasOwnProperty.call(
    GST_RATE_BY_DESCRIPTION,
    normalized,
  )
    ? GST_RATE_BY_DESCRIPTION[normalized]
    : null;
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

const inputClass =
  "w-full border-none outline-none bg-transparent px-1 focus:outline-none focus:ring-0 focus:bg-yellow-50 print:focus:bg-transparent rounded-sm";

const readOnlyInputClass =
  "w-full border-none outline-none bg-gray-100 px-1 rounded-sm cursor-not-allowed print:bg-transparent";

const LabeledInput = ({
  label,
  value,
  onChange,
  unit,
  disabled = false,
  className = "",
}) => (
  <p className={`flex items-center justify-between gap-2 ${className}`}>
    <span className="whitespace-nowrap">{label}</span>
    <span className="flex items-center gap-1 flex-1 max-w-[112px]">
      <input
        type="text"
        inputMode="decimal"
        value={value}
        onChange={onChange}
        readOnly={disabled}
        disabled={disabled}
        className={`${disabled ? readOnlyInputClass : inputClass} text-right border-b border-dotted border-gray-400 print:border-0`}
      />
      {unit && <span className="text-gray-500">{unit}</span>}
    </span>
  </p>
);

const ROW_H = "h-[15px]";
const HEADER_ROW_H = "h-[32px]";
const clampStyle = {
  display: "-webkit-box",
  WebkitLineClamp: 3,
  WebkitBoxOrient: "vertical",
  overflow: "hidden",
};

const BreakdownLabel = ({ children }) => (
  <div className={`${ROW_H} flex items-center text-[8px] whitespace-nowrap`}>
    {children}
  </div>
);

// Widened from 45px -> 54px: html2canvas's manual CSS renderer was
// mis-measuring longer computed values (e.g. "10.954") and clipping them
// even though they fit fine on screen/print. Extra width + the
// foreignObjectRendering fix below together resolve it.
const BreakdownInput = ({ value, onChange, unit, disabled = false }) => (
  <div className={`${ROW_H} flex items-center justify-end gap-1`}>
    <input
      type="text"
      inputMode="decimal"
      value={value}
      onChange={onChange}
      readOnly={disabled}
      disabled={disabled}
      className={`${disabled ? readOnlyInputClass : inputClass} text-right w-[54px] border-b border-dotted border-gray-400 print:border-0`}
    />
    {unit && <span className="text-gray-500 text-[7px]">{unit}</span>}
  </div>
);

const BreakdownAmount = ({ value }) => (
  <div className={`${ROW_H} flex items-center justify-end`}>
    <span>{value}</span>
  </div>
);

const EmptyRow = () => <div className={ROW_H} />;

const Invoice = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [invoiceId, setInvoiceId] = useState(null);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [modeOfTransport, setModeOfTransport] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [vechicleNumber, setVechicleNumber] = useState("");
  const [placeOfSupply, setPlaceOfSupply] = useState("");
  const [customerState, setCustomerState] = useState("");
  const [customerStateCode, setCustomerStateCode] = useState("");
  const [customerGSTIN, setCustomerGSTIN] = useState("");
  const [goldRate, setGoldRate] = useState(0);
  const [hsnCode, setHsnCode] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [grossWeight, setGrossWeight] = useState(0);
  const [labGrownDiamondWeight, setLabGrownDiamondWeight] = useState(0);
  const [naturalDiamondWeight, setNaturalDiamondWeight] = useState(0);
  const [preciousStoneWeight, setPreciousStoneWeight] = useState(0);
  const [semiPreciousStoneWeight, setSemiPreciousStoneWeight] = useState(0);
  const [pearlWeight, setPearlWeight] = useState(0);
  const [labGrownDiamondRate, setLabGrownDiamondRate] = useState(0);
  const [naturalDiamondRate, setNaturalDiamondRate] = useState(0);
  const [preciousStoneRate, setPreciousStoneRate] = useState(0);
  const [semiPreciousStoneRate, setSemiPreciousStoneRate] = useState(0);
  const [pearlRate, setPearlRate] = useState(0);
  const [makingLabour, setMakingLabour] = useState(0);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [saving, setSaving] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);

  // tracks the auto/manual "next invoice number" fetch state
  const [fetchingInvoiceNo, setFetchingInvoiceNo] = useState(false);

  const [showBreakdown, setShowBreakdown] = useState(true);

  const applyOrderData = (orderData) => {
    setOrder(orderData);
    const inv = orderData.invoice?.[0] || {};
    setInvoiceId(inv._id || null);
    setInvoiceNumber(inv.invoiceNumber ?? "");
    setModeOfTransport(inv.modeOfTransport || "");
    setInvoiceDate(
      inv.invoiceDate ? String(inv.invoiceDate).split("T")[0] : "",
    );
    setVechicleNumber(inv.vechicleNumber || "");
    setPlaceOfSupply(inv.placeOfSupply || "");
    setCustomerState(inv.customerState || "");
    setCustomerStateCode(
      inv.customerStateCode || getStateCode(inv.customerState) || "",
    );
    setCustomerGSTIN(inv.customerGSTIN || "");
    setGoldRate(inv.goldRate || 0);
    setHsnCode(getHsnCode(orderData.product?.description) || inv.hsnCode || "");
    setQuantity(inv.quantity ?? 1);
    setGrossWeight(inv.grossWeight || 0);
    setLabGrownDiamondWeight(inv.labGrownDiamondWeight || 0);
    setNaturalDiamondWeight(inv.naturalDiamondWeight || 0);
    setPreciousStoneWeight(inv.preciousStoneWeight || 0);
    setSemiPreciousStoneWeight(inv.semiPreciousStoneWeight || 0);
    setPearlWeight(inv.pearlWeight || 0);
    setMakingLabour(inv.makingLabour || 0);
    setLabGrownDiamondRate(inv.labGrownDiamondRate || 0);
    setNaturalDiamondRate(inv.naturalDiamondRate || 0);
    setPreciousStoneRate(inv.preciousStoneRate || 0);
    setSemiPreciousStoneRate(inv.semiPreciousStoneRate || 0);
    setPearlRate(inv.pearlRate || 0);

    return inv;
  };

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
    setTimeout(() => setMessage(""), 2500);
  };

  // Fetch the max invoice number used so far (across all orders) and
  // set the field to max + 1. Field stays editable after this — user can
  // still change it manually, and can click the ⟳ button to re-fetch.
  const fetchNextInvoiceNumber = async ({ silent = false } = {}) => {
    setFetchingInvoiceNo(true);
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/invoice/last-number`,
        { withCredentials: true },
      );
      const next = res.data.nextInvoiceNumber;
      setInvoiceNumber(next);
      if (!silent) {
        showMessage(`Fetched next invoice no: ${next}`, "success");
      }
    } catch (err) {
      console.log(err);
      if (!silent) {
        showMessage("Could not fetch last invoice number", "error");
      }
    } finally {
      setFetchingInvoiceNo(false);
    }
  };

  const fetchOrder = async () => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/order/${orderId}`,
        {
          withCredentials: true,
        },
      );
      const inv = applyOrderData(res.data.order);

      // Auto-detect: if this order/invoice doesn't already have an invoice
      // number saved (i.e. it's a fresh invoice), auto-fetch the next one.
      // If it already has a number (existing/saved invoice), leave it as is.
      if (!inv?.invoiceNumber) {
        fetchNextInvoiceNumber({ silent: true });
      }
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (order) {
      document.title = `Invoice ${invoiceNumber || order?._id || ""} - Nyamah Jewelry`;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, invoiceNumber]);

  if (!order) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  const goldTypeRaw = (order.product?.goldType || "").toString().trim();
  const goldTypeNormalized = goldTypeRaw.toUpperCase();
  const is18K = goldTypeNormalized === "18K";
  const is14K = goldTypeNormalized === "14K";
  const is10K = goldTypeNormalized === "10K";
  const is9K = goldTypeNormalized === "9K";
  const karatLabel = is18K
    ? "18K"
    : is14K
      ? "14K"
      : is10K
        ? "10K"
        : is9K
          ? "9K"
          : goldTypeRaw || "-";

  const totalGemWeightCt =
    (Number(labGrownDiamondWeight) || 0) +
    (Number(naturalDiamondWeight) || 0) +
    (Number(preciousStoneWeight) || 0) +
    (Number(semiPreciousStoneWeight) || 0) +
    (Number(pearlWeight) || 0);

  const totalGemWeightGrams = totalGemWeightCt * CARAT_TO_GRAM;
  const netGoldWeightGrams = Math.max(
    (Number(grossWeight) || 0) - totalGemWeightGrams,
    0,
  );
  const goldWeight18K = is18K ? netGoldWeightGrams : 0;
  const goldWeight14K = is14K ? netGoldWeightGrams : 0;
  const goldWeight10K = is10K ? netGoldWeightGrams : 0;
  const goldWeight9K = is9K ? netGoldWeightGrams : 0;
  const diamondWeightTotal =
    (Number(labGrownDiamondWeight) || 0) + (Number(naturalDiamondWeight) || 0);
  const purityFactor = GOLD_VALUE_FACTOR[karatLabel] ?? 1;
  const goldValue = netGoldWeightGrams * (Number(goldRate) || 0) * purityFactor;
  const labGrownDiamondValue =
    (Number(labGrownDiamondWeight) || 0) * (Number(labGrownDiamondRate) || 0);
  const naturalDiamondValue =
    (Number(naturalDiamondWeight) || 0) * (Number(naturalDiamondRate) || 0);
  const preciousStoneValue =
    (Number(preciousStoneWeight) || 0) * (Number(preciousStoneRate) || 0);
  const semiPreciousStoneValue =
    (Number(semiPreciousStoneWeight) || 0) *
    (Number(semiPreciousStoneRate) || 0);
  const pearlValue = (Number(pearlWeight) || 0) * (Number(pearlRate) || 0);
  const gemstoneValueTotal =
    labGrownDiamondValue +
    naturalDiamondValue +
    preciousStoneValue +
    semiPreciousStoneValue +
    pearlValue;
  const makingLabourValue = Number(makingLabour) * netGoldWeightGrams || 0;
  const taxableValue = goldValue + gemstoneValueTotal + makingLabourValue;
  const isIntraState =
    (customerState || "").trim().toLowerCase() === "maharashtra";
  const isPureGemOrDiamond = isPureGemOrDiamondDescription(
    order.product?.description,
  );
  const specialGstRate = getSpecialGstRate(order.product?.description);

  // HSN-based override (highest priority):
  // HSN 7104 => 0.25% total
  //   - Maharashtra (intra-state): CGST 0.125% + SGST 0.125%
  //   - Other states (inter-state): IGST 0.25%
  const isHsn7104 = String(hsnCode || "").trim() === "7104";

  const totalGstRate = isHsn7104
    ? 0.25
    : specialGstRate !== null
      ? specialGstRate
      : isPureGemOrDiamond
        ? 1.5
        : 3;
  const cgstRate = isIntraState ? totalGstRate / 2 : 0;
  const sgstRate = isIntraState ? totalGstRate / 2 : 0;
  const igstRate = isIntraState ? 0 : totalGstRate;
  const cgstAmount = (taxableValue * cgstRate) / 100;
  const sgstAmount = (taxableValue * sgstRate) / 100;
  const igstAmount = (taxableValue * igstRate) / 100;
  const invoiceTotalRaw = taxableValue + cgstAmount + sgstAmount + igstAmount;
  const invoiceTotalRounded = Math.round(invoiceTotalRaw);
  const roundOff = invoiceTotalRounded - invoiceTotalRaw;

  const handleUpdate = async () => {
    setSaving(true);
    try {
      const invoicePayload = {
        ...(invoiceId ? { _id: invoiceId } : {}),
        invoiceNumber: invoiceNumber === "" ? undefined : Number(invoiceNumber),
        modeOfTransport,
        vechicleNumber,
        placeOfSupply,
        customerState,
        customerStateCode,
        customerGSTIN,
        grossWeight: Number(grossWeight) || 0,
        goldWeight18K,
        goldWeight14K,
        goldWeight10K,
        goldWeight9K,
        labGrownDiamondWeight: Number(labGrownDiamondWeight) || 0,
        naturalDiamondWeight: Number(naturalDiamondWeight) || 0,
        preciousStoneWeight: Number(preciousStoneWeight) || 0,
        semiPreciousStoneWeight: Number(semiPreciousStoneWeight) || 0,
        pearlWeight: Number(pearlWeight) || 0,
        makingLabour: Number(makingLabour) || 0,
        goldRate: Number(goldRate) || 0,
        hsnCode,
        quantity: Number(quantity) || 1,
        invoiceDate: invoiceDate || null,
        labGrownDiamondRate: Number(labGrownDiamondRate) || 0,
        naturalDiamondRate: Number(naturalDiamondRate) || 0,
        preciousStoneRate: Number(preciousStoneRate) || 0,
        semiPreciousStoneRate: Number(semiPreciousStoneRate) || 0,
        pearlRate: Number(pearlRate) || 0,
        billRate: Math.round(taxableValue) || 0,
        billAfterTaxRate: invoiceTotalRounded.toFixed(2) || 0,
        labourRate: makingLabour || 0,
        netGoldWt: netGoldWeightGrams.toFixed(3) || 0,
      };

      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/order/${orderId}`,
        {
          invoice: [invoicePayload],
          totalAmount: Math.round(taxableValue),
        },
        { withCredentials: true },
      );

      applyOrderData(res.data.order);
      showMessage(
        res.data.message || "Invoice updated successfully",
        "success",
      );
    } catch (err) {
      console.log(err);
      showMessage(
        err.response?.data?.message || "Something went wrong while saving",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // html2canvas has two known problems here:
  //   1. Its default renderer mis-measures <input> text (especially
  //      narrow, right-aligned numeric fields) and silently clips
  //      characters even though the value displays correctly on screen.
  //   2. foreignObjectRendering (an earlier attempted fix for #1) instead
  //      clips the WHOLE capture down to whatever fits in the current
  //      browser window width, cutting off most of a wide (210mm) page.
  //
  // The robust fix sidesteps both: clone the invoice off-screen, swap
  // every <input> in the clone for a plain <span> showing its current
  // value (spans have no measurement quirks), capture the clone with the
  // DEFAULT renderer (no foreignObjectRendering, so no window clipping),
  // then discard the clone. The visible page is never touched.
  const handleDownloadPdf = async () => {
    const original = document.getElementById("invoice-print-area");
    if (!original) return;

    setGeneratingPdf(true);
    let clone;
    try {
      clone = original.cloneNode(true);
      clone.querySelectorAll("input").forEach((input) => {
        const span = document.createElement("span");
        span.textContent = input.value;
        // keep layout/alignment classes, drop input-only styling that
        // doesn't apply to a span (borders, outline, cursor, etc.)
        span.className = input.className
          .split(" ")
          .filter(
            (c) =>
              ![
                "border-b",
                "border-dotted",
                "border-gray-400",
                "outline-none",
                "cursor-not-allowed",
              ].includes(c) &&
              !c.startsWith("print:") &&
              !c.startsWith("focus:"),
          )
          .join(" ");
        span.style.display = "inline-block";
        span.style.whiteSpace = "pre";
        input.replaceWith(span);
      });

      // render off-screen so it never disturbs the visible page
      clone.style.position = "fixed";
      clone.style.top = "0";
      clone.style.left = "-99999px";
      clone.style.margin = "0";
      document.body.appendChild(clone);

      const canvas = await html2canvas(clone, {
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
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${order.customer?.name}(${order.product?.productName}).pdf`);
    } catch (err) {
      console.log(err);
      showMessage("Could not generate PDF", "error");
    } finally {
      if (clone) document.body.removeChild(clone);
      setGeneratingPdf(false);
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

      applyOrderData(res.data.order);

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
      id="invoice-page-wrapper"
      className="min-h-screen bg-gray-200 py-8 print:bg-white print:py-0"
    >
      <style>{`
  @page { size: A4; margin: 0; }
  @media print {
    .no-print { display: none !important; }
    html, body { background: white !important; margin: 0 !important; padding: 0 !important; }

    #invoice-page-wrapper {
      min-height: 0 !important;
      height: auto !important;
    }

    body * { visibility: hidden; }

    #invoice-print-area, #invoice-print-area * { visibility: visible; }

    #invoice-print-area {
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
        id="invoice-print-area"
        className="w-[210mm] min-h-[297mm] mx-auto bg-white shadow-lg border border-black text-[10px] text-black print:shadow-none"
      >
        <table className="w-full border-collapse border border-black text-[10px]">
          <tbody>
            <tr>
              <td className="border border-black w-[120px] h-[70px] text-center align-middle">
                <img
                  src={nyamahLogo}
                  alt="Nyamah"
                  className="w-full h-full mx-auto object-contain"
                />
              </td>
              <td className="border border-black text-center align-middle">
                <h1 className="text-[24px] font-bold tracking-[2px] text-red-700 uppercase">
                  NYAMAH JEWELRY
                </h1>
              </td>
            </tr>
            <tr>
              <td
                colSpan={2}
                className="border border-black text-center font-bold text-[14px] py-1"
              >
                TAX INVOICE
              </td>
            </tr>
          </tbody>
        </table>

        <table className="w-full border-collapse text-[10px]">
          <tbody>
            <tr>
              <td className="border border-black font-semibold px-2 py-1 w-1/4">
                Invoice No.
              </td>
              <td className="border border-black px-2 py-1 w-1/4">
                <span className="flex items-center gap-1">
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className={`${inputClass} flex-1`}
                  />
                  <button
                    type="button"
                    onClick={() => fetchNextInvoiceNumber()}
                    disabled={fetchingInvoiceNo}
                    title="Fetch next invoice number (max used so far + 1)"
                    className="no-print shrink-0 text-[10px] leading-none px-1.5 py-1 border border-gray-400 rounded hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {fetchingInvoiceNo ? "..." : "⟳"}
                  </button>
                </span>
              </td>
              <td className="border border-black font-semibold px-2 py-1 w-1/4">
                Mode of Transport
              </td>
              <td className="border border-black px-2 py-1 w-1/4">
                <input
                  type="text"
                  value={modeOfTransport}
                  onChange={(e) => setModeOfTransport(e.target.value)}
                  className={inputClass}
                />
              </td>
            </tr>
            <tr>
              <td className="border border-black font-semibold px-2 py-1">
                Invoice Date
              </td>
              <td className="border border-black px-2 py-1">
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className={inputClass}
                />
              </td>
              <td className="border border-black font-semibold px-2 py-1">
                Veh. No.
              </td>
              <td className="border border-black px-2 py-1">
                <input
                  type="text"
                  value={vechicleNumber}
                  onChange={(e) => setVechicleNumber(e.target.value)}
                  className={inputClass}
                />
              </td>
            </tr>
          </tbody>
        </table>

        <table className="w-full border-collapse text-[10px]">
          <tbody>
            <tr>
              <td
                rowSpan={2}
                className="border border-black w-[42%] align-top p-2"
              >
                <h3 className="font-bold mb-2">Details of Supplier</h3>
                <div className="space-y-1 leading-4">
                  <p>
                    <span className="font-semibold">Name :</span> SONI & CO.
                  </p>
                  <p>
                    <span className="font-semibold">PAN :</span> AEIFS8563G
                  </p>
                  <p>
                    <span className="font-semibold">Address : </span>
                    B55/536, 11th Road, Gandhi Nagar, MIG Group 6 Premises,
                    Bandra East,
                    <br />
                    Mumbai - 400051
                  </p>
                  <p>
                    <span className="font-semibold">State :</span> Maharashtra
                  </p>
                  <p>
                    <span className="font-semibold">State Code :</span> 27
                  </p>
                  <p>
                    <span className="font-semibold">GSTIN :</span>{" "}
                    27AEIFS8563G1ZI
                  </p>
                </div>
              </td>

              <td className="border border-black p-0">
                <table className="w-full border-collapse">
                  <tbody>
                    <tr>
                      <td className="border border-black font-semibold px-2 py-1">
                        Place of Supply
                      </td>
                      <td className="border border-black px-2 py-1">
                        <input
                          type="text"
                          value={placeOfSupply}
                          onChange={(e) => setPlaceOfSupply(e.target.value)}
                          className={inputClass}
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
            <tr>
              <td className="border border-black p-0">
                <table className="w-full border-collapse">
                  <tbody>
                    <tr>
                      <td className="border border-black w-1/2 align-top p-2">
                        <h3 className="font-bold mb-2">
                          Details of Reciver (Bill to)
                        </h3>
                        <p>
                          <b>Name :</b> {order.customer?.name || "-"}
                        </p>
                        <p className="mt-1">
                          <b>Address : </b>
                          {order.customer?.deliveryAddress}
                        </p>
                        <p>
                          <b>PAN :</b> {order.customer?.panNumber || "-"}
                        </p>
                        <p className="flex items-center gap-1 whitespace-nowrap">
                          <b>State :</b>
                          <input
                            type="text"
                            list="state-options"
                            value={customerState}
                            onChange={(e) => {
                              const value = e.target.value;
                              setCustomerState(value);
                              const code = getStateCode(value);
                              if (code) setCustomerStateCode(code);
                            }}
                            className={`${inputClass} !w-28 shrink truncate`}
                          />
                          <datalist id="state-options">
                            {Object.keys(STATE_GST_CODES).map((s) => (
                              <option key={s} value={s} />
                            ))}
                          </datalist>
                        </p>
                        <p className="flex items-center gap-1 whitespace-nowrap">
                          <b>State Code :</b>
                          <input
                            type="text"
                            value={customerStateCode}
                            onChange={(e) =>
                              setCustomerStateCode(e.target.value)
                            }
                            className={`${inputClass} !w-12 shrink-0`}
                          />
                        </p>
                        <p>
                          <b>GSTIN :</b>{" "}
                          <input
                            type="text"
                            value={customerGSTIN}
                            onChange={(e) => setCustomerGSTIN(e.target.value)}
                            className={`${inputClass} inline w-auto`}
                          />
                        </p>
                      </td>
                      <td className="border border-black w-1/2 align-top p-2">
                        <h3 className="font-bold mb-2">
                          Details of Consignee (Ship to)
                        </h3>
                        <p>
                          <b>Name :</b> {order.customer?.name || "-"}
                        </p>
                        <p className="mt-1">
                          <b>Address : </b>
                          {order.customer?.deliveryAddress}
                        </p>
                        <p>
                          <b>PAN :</b> {order.customer?.panNumber || "-"}
                        </p>
                        <p>
                          <b>State :</b> {customerState || "-"}
                        </p>
                        <p>
                          <b>State Code :</b> {customerStateCode || "-"}
                        </p>
                        <p>
                          <b>GSTIN :</b> {customerGSTIN || "-"}
                        </p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>

        <table className="w-full border-collapse text-[9px] table-fixed">
          <thead>
            <tr>
              <th className="border border-black px-1 py-1 w-[24px]">S.No</th>
              <th className="border border-black px-1 py-1">
                Description of Goods
              </th>
              <th className="border border-black px-1 py-1 w-[54px]">
                HSN Code
              </th>
              <th className="border border-black px-1 py-1 w-[28px]">Qty</th>
              <th className="border border-black px-1 py-1 w-[24px]">Kt</th>
              <th className="border border-black px-1 py-1 w-[62px]">
                Gross Wt
                <br />
                (grams)
              </th>
              <th className="border border-black px-1 py-1 w-[45px]">
                Dia. Wt
                <br />
                (carat)
              </th>
              <th className="border border-black px-1 py-1 w-[78px]">Rate</th>
              <th className="border border-black px-1 py-1 w-[65px]">
                Taxable value
              </th>
              <th className="border border-black px-1 py-1 w-[36px]">
                CGST
                <br />
                Rate
              </th>
              <th className="border border-black px-1 py-1 w-[40px]">
                CGST
                <br />
                Amount
              </th>
              <th className="border border-black px-1 py-1 w-[36px]">
                SGST
                <br />
                Rate
              </th>
              <th className="border border-black px-1 py-1 w-[40px]">
                SGST
                <br />
                Amount
              </th>
              <th className="border border-black px-1 py-1 w-[30px]">
                IGST
                <br />
                Rate
              </th>
              <th className="border border-black px-1 py-1 w-[40px]">
                IGST
                <br />
                Amount
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-black text-center align-top px-1 py-1">
                <div
                  className={`${HEADER_ROW_H} flex items-center justify-center`}
                >
                  1
                </div>
              </td>

              <td className="border border-black align-top px-1 py-1">
                <div>
                  <div
                    className={`${HEADER_ROW_H} flex items-center text-[8px] font-medium leading-tight overflow-hidden line-clamp-2 break-words`}
                    title={`${order.product?.description} (${order.product?.productName})`}
                  >
                    {`${order.product?.description?.toUpperCase()} (${order.product?.productName})`}
                  </div>

                  {showBreakdown && (
                    <>
                      <BreakdownLabel>{`Net gold weight (${karatLabel})`}</BreakdownLabel>
                      <BreakdownLabel>Lab grown diamond wt</BreakdownLabel>
                      <BreakdownLabel>Natural diamond wt</BreakdownLabel>
                      <BreakdownLabel>Precious stone wt</BreakdownLabel>
                      <BreakdownLabel>Semi-precious stone wt</BreakdownLabel>
                      <BreakdownLabel>Pearl wt</BreakdownLabel>
                      <BreakdownLabel>Making/Labour</BreakdownLabel>

                      <div className="mt-1 ">
                        <LabeledInput
                          label="Gold rate (99.5)"
                          unit=""
                          value={goldRate}
                          onChange={(e) => setGoldRate(e.target.value)}
                        />
                      </div>
                    </>
                  )}
                </div>
              </td>

              {/* HSN Code — vertically centered against the description's
                  first line, matching the Rate/Taxable value columns */}
              <td className="border border-black text-center align-top px-1 py-1">
                <div
                  className={`${HEADER_ROW_H} flex items-center justify-center`}
                >
                  <input
                    type="text"
                    value={hsnCode}
                    onChange={(e) => setHsnCode(e.target.value)}
                    className={`${inputClass} text-[8px] text-center`}
                  />
                </div>
              </td>

              {/* Qty */}
              <td className="border border-black text-center align-top px-1 py-1">
                <div
                  className={`${HEADER_ROW_H} flex items-center justify-center`}
                >
                  <input
                    type="text"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className={`${inputClass} text-center`}
                  />
                </div>
              </td>

              {/* Kt */}
              <td className="border border-black text-center align-top px-1 py-1">
                <div
                  className={`${HEADER_ROW_H} flex items-center justify-center`}
                >
                  {karatLabel}
                </div>
              </td>

              <td className="border border-black text-center align-top px-1 py-1">
                <div>
                  <LabeledInput
                    className={HEADER_ROW_H}
                    value={grossWeight}
                    onChange={(e) => setGrossWeight(e.target.value)}
                  />
                  {showBreakdown && (
                    <>
                      <BreakdownInput
                        value={netGoldWeightGrams.toFixed(3)}
                        disabled
                      />
                      <BreakdownInput
                        value={labGrownDiamondWeight}
                        unit="ct"
                        onChange={(e) =>
                          setLabGrownDiamondWeight(e.target.value)
                        }
                      />
                      <BreakdownInput
                        value={naturalDiamondWeight}
                        unit="ct"
                        onChange={(e) =>
                          setNaturalDiamondWeight(e.target.value)
                        }
                      />
                      <BreakdownInput
                        value={preciousStoneWeight}
                        unit="ct"
                        onChange={(e) => setPreciousStoneWeight(e.target.value)}
                      />
                      <BreakdownInput
                        value={semiPreciousStoneWeight}
                        unit="ct"
                        onChange={(e) =>
                          setSemiPreciousStoneWeight(e.target.value)
                        }
                      />
                      <BreakdownInput
                        value={pearlWeight}
                        unit="ct"
                        onChange={(e) => setPearlWeight(e.target.value)}
                      />
                      <BreakdownInput
                        value={netGoldWeightGrams.toFixed(3)}
                        disabled
                      />
                    </>
                  )}
                </div>
              </td>

              {/* Dia. Wt */}
              <td className="border border-black text-center align-top px-1 py-1">
                <div
                  className={`${HEADER_ROW_H} flex items-center justify-center`}
                >
                  {diamondWeightTotal.toFixed(3)}
                </div>
              </td>

              <td className="border border-black align-top px-1 py-1">
                <div className="flex flex-col items-end">
                  <div
                    className={`${HEADER_ROW_H} flex items-center justify-end px-1 w-full`}
                  >
                    {taxableValue.toFixed(2)}
                  </div>
                  {showBreakdown && (
                    <>
                      <div className="flex gap-1.5">
                        <BreakdownAmount
                          value={(goldRate * purityFactor).toFixed(2)}
                        />
                        <p className="text-gray-500">₹/g</p>
                      </div>
                      <BreakdownInput
                        value={labGrownDiamondRate}
                        unit="₹/ct"
                        onChange={(e) => setLabGrownDiamondRate(e.target.value)}
                      />
                      <BreakdownInput
                        value={naturalDiamondRate}
                        unit="₹/ct"
                        onChange={(e) => setNaturalDiamondRate(e.target.value)}
                      />
                      <BreakdownInput
                        value={preciousStoneRate}
                        unit="₹/ct"
                        onChange={(e) => setPreciousStoneRate(e.target.value)}
                      />
                      <BreakdownInput
                        value={semiPreciousStoneRate}
                        unit="₹/ct"
                        onChange={(e) =>
                          setSemiPreciousStoneRate(e.target.value)
                        }
                      />
                      <BreakdownInput
                        value={pearlRate}
                        unit="₹/ct"
                        onChange={(e) => setPearlRate(e.target.value)}
                      />
                      <BreakdownInput
                        value={makingLabour}
                        unit="₹/g"
                        onChange={(e) => setMakingLabour(e.target.value)}
                      />
                    </>
                  )}
                </div>
              </td>

              <td className="border border-black text-right align-top px-1 py-1 font-semibold">
                <div className="flex flex-col items-end">
                  <div
                    className={`${HEADER_ROW_H} flex items-center justify-end px-1 w-full`}
                  >
                    {taxableValue.toFixed(2)}
                  </div>
                  {showBreakdown && (
                    <>
                      <BreakdownAmount value={goldValue.toFixed(2)} />
                      <BreakdownAmount
                        value={labGrownDiamondValue.toFixed(2)}
                      />
                      <BreakdownAmount value={naturalDiamondValue.toFixed(2)} />
                      <BreakdownAmount value={preciousStoneValue.toFixed(2)} />
                      <BreakdownAmount
                        value={semiPreciousStoneValue.toFixed(2)}
                      />
                      <BreakdownAmount value={pearlValue.toFixed(2)} />
                      <BreakdownAmount value={makingLabourValue.toFixed(2)} />
                    </>
                  )}
                </div>
              </td>

              {/* CGST Rate */}
              <td className="border border-black text-center align-top px-1 py-1">
                <div
                  className={`${HEADER_ROW_H} flex items-center justify-center`}
                >
                  {cgstRate}%
                </div>
              </td>
              {/* CGST Amount */}
              <td className="border border-black text-right align-top px-1 py-1">
                <div
                  className={`${HEADER_ROW_H} flex items-center justify-end`}
                >
                  {cgstAmount.toFixed(2)}
                </div>
              </td>
              {/* SGST Rate */}
              <td className="border border-black text-center align-top px-1 py-1">
                <div
                  className={`${HEADER_ROW_H} flex items-center justify-center`}
                >
                  {sgstRate}%
                </div>
              </td>
              {/* SGST Amount */}
              <td className="border border-black text-right align-top px-1 py-1">
                <div
                  className={`${HEADER_ROW_H} flex items-center justify-end`}
                >
                  {sgstAmount.toFixed(2)}
                </div>
              </td>
              {/* IGST Rate */}
              <td className="border border-black text-center align-top px-1 py-1">
                <div
                  className={`${HEADER_ROW_H} flex items-center justify-center`}
                >
                  {igstRate}%
                </div>
              </td>
              {/* IGST Amount */}
              <td className="border border-black text-right align-top px-1 py-1">
                <div
                  className={`${HEADER_ROW_H} flex items-center justify-end`}
                >
                  {igstRate ? igstAmount.toFixed(2) : "-"}
                </div>
              </td>
            </tr>

            <tr className="font-semibold">
              <td className="border border-black px-1 py-1" colSpan={8}></td>
              <td className="border border-black text-right px-1 py-1">
                {taxableValue.toFixed(2)}
              </td>
              <td className="border border-black px-1 py-1"></td>
              <td className="border border-black text-right px-1 py-1">
                {cgstAmount.toFixed(2)}
              </td>
              <td className="border border-black px-1 py-1"></td>
              <td className="border border-black text-right px-1 py-1">
                {sgstAmount.toFixed(2)}
              </td>
              <td className="border border-black px-1 py-1"></td>
              <td className="border border-black text-right px-1 py-1">
                {igstRate ? igstAmount.toFixed(2) : "-"}
              </td>
            </tr>
          </tbody>
        </table>

        <table className="w-full border-collapse text-[10px]">
          <tbody>
            <tr>
              <td className="border border-black w-1/2" rowSpan={3}></td>
              <td className="border border-black font-semibold px-2 py-1 w-1/4">
                Total
              </td>
              <td className="border border-black text-right px-2 py-1 w-1/4">
                {invoiceTotalRaw.toFixed(2)}
              </td>
            </tr>
            <tr>
              <td className="border border-black font-semibold px-2 py-1">
                Round Off
              </td>
              <td className="border border-black text-right px-2 py-1">
                {roundOff.toFixed(2)}
              </td>
            </tr>
            <tr>
              <td className="border border-black font-bold px-2 py-1">
                Invoice Total
              </td>
              <td className="border border-black text-right font-bold px-2 py-1">
                {invoiceTotalRounded.toFixed(2)}
              </td>
            </tr>

            <tr>
              <td
                className="border border-black px-2 py-2 align-top"
                colSpan={2}
              >
                <span className="font-semibold">
                  Invoice Total ( In Words) :-{" "}
                </span>
                {numberToWords(invoiceTotalRounded)}
              </td>
              <td className="border border-black px-2 py-2 align-top">
                <p className="font-semibold">NAME: SONI AND CO.</p>
                <p className="mt-1 font-semibold">ACCOUNT NO: 50200057651581</p>
                <p className="mt-1 font-semibold">IFSC: HDFC0000835</p>
                <p className="mt-1 font-semibold">
                  BRANCH: BANDRA EAST-KALANAGAR
                </p>
              </td>
            </tr>
          </tbody>
        </table>

        <table className="w-full border-collapse text-[9px]">
          <tbody>
            <tr>
              <td className="border border-black align-top px-2 py-2 w-1/2 font-bold">
                Certified that the Particulars given above are true and correct
                and the amount indicated represents the price actually charged
                and that there are no additional charges directly or indirectly
                from the buyer.
              </td>
              <td className="border border-black align-top px-2 py-2 text-center">
                <p className="font-semibold">For SONI & CO.</p>
                <div className="h-12 flex items-center justify-center italic text-gray-400">
                  <img
                    src={sign}
                    alt="Nyamah"
                    className="w-13 h-13 mx-auto object-contain"
                  />
                </div>
                <p className="font-semibold">Authorised Signatory</p>
              </td>
            </tr>
            <tr>
              <td
                className="border border-black align-top px-2 py-2"
                colSpan={2}
              >
                <p className="font-semibold">TERMS OF SALE</p>
                <p>1) Goods once sold will not be taken back or exchanged</p>
                <p>
                  2) Seller is not responsible for any loss or damage of goods
                  in transit
                </p>
                <p>
                  3) Buyer undertakes to submit prescribed ST declaration to
                  sender on demand. Disputes if any will be subject to seller
                  court jurisdiction.
                </p>
              </td>
            </tr>
            <tr>
              <td
                className="border border-black text-center px-2 py-2"
                colSpan={2}
              >
                ADDRESS: B55/536, 11TH ROAD, GANDHI NAGAR, M.I.G GROUP 6
                PREMISES, BANDRA (EAST)
                <br />
                MUMBAI - 400051 .TEL NO :-9152386480 EMAIL :-
                NYAMAHJEWELRY@GMAIL.COM
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="no-print max-w-[210mm] mx-auto mt-4 flex items-center justify-end gap-3 px-2">
        <label className="flex items-center gap-2 text-sm mr-2 select-none">
          <input
            type="checkbox"
            checked={showBreakdown}
            onChange={(e) => setShowBreakdown(e.target.checked)}
          />
          Show full breakdown
        </label>
        <button
          onClick={handlePrint}
          className="btn btn-outline px-4 py-2 rounded-md border border-gray-400 font-medium hover:bg-gray-100 transition"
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
          onClick={handleUpdate}
          disabled={saving}
          className="btn btn-primary px-4 py-2 rounded-md bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition"
        >
          {saving ? "Saving..." : "Update Details"}
        </button>
        {/* <button
          onClick={handleCompleteOrder}
          disabled={saving || order.completed}
          className="px-4 py-2 rounded-md bg-green-600 text-white"
        >
          {order.completed ? "Order Completed" : "Mark Order Completed"}
        </button> */}
      </div>
    </div>
  );
};

export default Invoice;