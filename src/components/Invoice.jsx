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

// 1 carat = 0.2 grams. Gem weights are entered in carats, gold weight is
// entered/derived in grams, so every gem weight must be converted before
// it can be subtracted from the gross weight.
const CARAT_TO_GRAM = 0.2;

// Value factor applied to the (24K) gold rate depending on the karat of
// the item, as declared on the order. This is a business-defined factor
// (covers purity + margin), not a strict 24K->18K/14K/10K/9K conversion
// ratio.
//
// NOTE: the 10K and 9K factors below are placeholders derived
// proportionally from the existing 18K/14K factors (24K -> factor ratio).
// Confirm the actual business-defined multipliers for 10K and 9K and
// update these two values before relying on them for real invoices.
const GOLD_VALUE_FACTOR = {
  "18K": 0.76,
  "14K": 0.6,
  "10K": 0.42,
  "9K": 0.38,
};

// GST state codes for the current 28 states + Union Territories.
// Used to auto-fill "State Code" when the "State" field is typed/selected.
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
  // Union Territories (not part of the 28-state list, kept for completeness)
  "Andaman and Nicobar Islands": "35",
  Chandigarh: "04",
  "Dadra and Nagar Haveli and Daman and Diu": "26",
  Delhi: "07",
  "Jammu and Kashmir": "01",
  Ladakh: "38",
  Lakshadweep: "31",
  Puducherry: "34",
};

// Case-insensitive / whitespace-tolerant lookup for the state code map.
const getStateCode = (stateName) => {
  if (!stateName) return "";
  const normalized = stateName.trim().toLowerCase();
  const match = Object.keys(STATE_GST_CODES).find(
    (s) => s.toLowerCase() === normalized,
  );
  return match ? STATE_GST_CODES[match] : "";
};

// HSN codes keyed by the exact `product.description` enum values used on
// the order schema. Used to auto-fill "HSN Code" from the order's product
// description.
const HSN_CODE_MAP = {
  // Diamond
  "CUT & POLISHED DIAMOND": "71023910",
  "CUT & POLISHED LAB GROWN DIAMOND": "71049120",
  "ROUGH DIAMOND (UNWORKED OR SIMPLY SAWN INDUSTRIAL DIAMOND)": "71042110",
  "NON INDUSTRIAL ROUGH DIAMOND": "71042120",
  "LAB GROWN ROUGH DIAMOND": "71042900",

  // Silver
  "JEWELLERY WITH FILIGREE WORK": "71131110",
  "PLAIN SILVER JEWELLERY": "71131141",
  "SILVER JEWELLERY STUDDED WITH PEARL": "71131142",
  "SILVER JEWELLERY STUDDED WITH NATURAL DIAMOND": "71131143",
  "SILVER JEWELLERY STUDDED WITH LAB GROWN DIAMOND": "71131144",
  "SILVER JEWELLERY PARTS": "71131190",

  // Gold
  "PLAIN GOLD JEWELLERY": "71131911",
  "GOLD JEWELLERY STUDDED WITH NATURAL DIAMOND": "71131913",
  "GOLD JEWELLERY STUDDED WITH PEARLS": "71131912",
  "GOLD JEWELLERY STUDDED WITH LAB GROWN DIAMOND": "71131914",
  "GOLD JEWELLERY STUDDED WITH PRECIOUS AND SEMI PRECIOUS STONES": "71131915",
  OTHERS: "71131919",

  // Platinum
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
  LABOUR: "998898"
};

// Case-insensitive / whitespace-tolerant lookup for the HSN code map.
const getHsnCode = (description) => {
  if (!description) return "";
  const normalized = description.trim().toUpperCase();
  const match = Object.keys(HSN_CODE_MAP).find(
    (d) => d.toUpperCase() === normalized,
  );
  return match ? HSN_CODE_MAP[match] : "";
};

// Descriptions that are "pure" diamonds/gemstones — i.e. loose stones sold
// as-is, NOT mounted into jewellery. These attract a lower GST rate
// (1.5% total) than finished/studded jewellery (3% total). Each of these
// already has its own distinct HSN code in HSN_CODE_MAP above.
const PURE_GEM_DIAMOND_DESCRIPTIONS = new Set([
  "CUT & POLISHED DIAMOND", // natural
  "CUT & POLISHED LAB GROWN DIAMOND", // lab grown
  "TANZANITE",
  "RUBY",
  "SAPPHIRE",
  "EMERALDS",
]);

// Case-insensitive / whitespace-tolerant check for the pure gem/diamond set.
const isPureGemOrDiamondDescription = (description) => {
  if (!description) return false;
  return PURE_GEM_DIAMOND_DESCRIPTIONS.has(description.trim().toUpperCase());
};

// Descriptions that get their own flat total-GST rate instead of the usual
// 1.5% (pure gem/diamond) or 3% (jewellery) slabs:
//   - LABOUR                 -> 5%   total GST (2.5% CGST + 2.5% SGST, or 5% IGST)
//   - SEMI_PRECIOUS_STONES   -> 0.25% total GST (0.125% CGST + 0.125% SGST, or 0.25% IGST)
// These take priority over the pure-gem/diamond and default jewellery rates.
const GST_RATE_BY_DESCRIPTION = {
  LABOUR: 5,
  "SEMI PRECIOUS STONES": 0.25,
};

// Case-insensitive / whitespace-tolerant lookup. Returns null when the
// description isn't one of the special flat-rate cases above, so the
// caller can fall back to the pure-gem/diamond or default jewellery rate.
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

// Side-by-side layout (label ... input) — used for the "Gold rate" line,
// which stays self-contained inside the Description column (the Gross
// Wt / Rate / Taxable value columns are blank on that line, same as the
// uploaded bill).
//
// `className` lets a caller pin this row to the same fixed height used
// elsewhere (HEADER_ROW_H so it lines up with sibling columns; when
// omitted (e.g. the standalone "Gold rate" line) it just sizes naturally.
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
    <span className="flex items-center gap-1 flex-1 max-w-[100px]">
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

/* -----------------------------------------------------------------------
 * Row-aligned breakdown helpers
 *
 * The product row's Description / Gross Wt / Rate / Taxable value cells
 * each render a stack of breakdown lines (net gold weight, each gem, and
 * making/labour). Every line across the four columns uses the SAME fixed
 * row height (ROW_H) so a label in the Description column lines up with
 * its weight in Gross Wt, its rate in Rate, and its amount in Taxable
 * value — exactly like the uploaded bill.
 *
 * The very first line of each column (product name / total gross weight /
 * total rate / total taxable value) is its own "header" row sitting above
 * the breakdown stack. It previously used a different height in each
 * column (a <p> with margin in Description, a LabeledInput in Gross Wt,
 * a plain div in Rate/Taxable value), which threw every row below it out
 * of alignment even though the breakdown rows themselves matched. HEADER_ROW_H
 * pins that first row to one shared height across all four columns so the
 * whole stack — header row included — lines up exactly.
 *
 * `EmptyRow` renders a blank slot of the SAME fixed height. Kept as a
 * spare helper in case a single line ever needs to be hidden while
 * others stay visible.
 * ------------------------------------------------------------------- */
const ROW_H = "h-[15px]";
// Tall enough for the product title to wrap onto three lines while still
// giving Gross Wt / Rate / Taxable value the same fixed height for their
// row-0 totals.
const HEADER_ROW_H = "h-[32px]";
// Caps the title at 3 lines with an ellipsis if it runs longer, using raw
// CSS (not Tailwind's line-clamp utility) so it works regardless of the
// project's Tailwind version/config.
const clampStyle = {
  display: "-webkit-box",
  WebkitLineClamp: 3,
  WebkitBoxOrient: "vertical",
  overflow: "hidden",
};

// Description column: label only, no input.
const BreakdownLabel = ({ children }) => (
  <div className={`${ROW_H} flex items-center text-[8px] whitespace-nowrap`}>
    {children}
  </div>
);

// Gross Wt / Rate columns: an editable (or read-only/computed) value.
const BreakdownInput = ({ value, onChange, unit, disabled = false }) => (
  <div className={`${ROW_H} flex items-center justify-end gap-1`}>
    <input
      type="text"
      inputMode="decimal"
      value={value}
      onChange={onChange}
      readOnly={disabled}
      disabled={disabled}
      className={`${disabled ? readOnlyInputClass : inputClass} text-right w-[45px] border-b border-dotted border-gray-400 print:border-0`}
    />
    {unit && <span className="text-gray-500 text-[7px]">{unit}</span>}
  </div>
);

// Taxable value column: a computed, read-only amount.
const BreakdownAmount = ({ value }) => (
  <div className={`${ROW_H} flex items-center justify-end`}>
    <span>{value}</span>
  </div>
);

// A blank placeholder that reserves exactly the same height as a
// BreakdownLabel / BreakdownInput / BreakdownAmount row, used to keep
// everything row-aligned when a particular breakdown line is hidden.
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
  // Separate loading flag for "Save as PDF" so it doesn't disable/relabel
  // the Update/Complete buttons (which use `saving`) while a PDF renders.
  const [generatingPdf, setGeneratingPdf] = useState(false);

  // Print-time toggle: when false, the ENTIRE line-item breakdown (net
  // gold weight, every gem weight, making/labour, and the gold rate line
  // — across the Description, Gross Wt, Rate, and Taxable value columns)
  // is hidden from the printed invoice. Only the row-0 totals (product
  // name, total gross weight, total rate, total taxable value) remain
  // visible, since they still drive the final numbers.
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
    // HSN code: prefer whatever was already saved on the invoice, otherwise
    // auto-detect it from the order's product description.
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
  };

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
    setTimeout(() => setMessage(""), 2500);
  };

  const fetchOrder = async () => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/order/${orderId}`,
        {
          withCredentials: true,
        },
      );
      applyOrderData(res.data.order);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The browser's print header shows document.title, which otherwise
  // defaults to "Vite + React". Give it a proper name so a stray title
  // doesn't show up if headers/footers are left on in the print dialog.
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

  /* -----------------------------------------------------------------------
   * CALCULATION PIPELINE
   *
   * 1. Gross weight (g)              -> entered by user (whole jewelry piece)
   * 2. Gem weights (ct)              -> entered by user, one per gem type
   * 3. Total gem weight (ct -> g)    -> converted using CARAT_TO_GRAM
   * 4. Net gold weight (g)           -> gross weight − total gem weight (g)
   * 5. Net gold weight bucketed      -> placed under 18K, 14K, 10K or 9K,
   *                                     whichever karat the order specifies
   * 6. Gold value                   -> net gold weight × gold rate (₹/g)
   *                                     × karat value factor
   * 7. Gem values                   -> each gem's weight (ct) × its own
   *                                     rate (₹/ct), then summed
   * 8. Taxable value                -> gold value + gem value + making/labour
   * 9. GST + rounding               -> the description drives the total GST
   *                                     rate:
   *                                       - LABOUR                -> 5%
   *                                       - SEMI_PRECIOUS_STONES  -> 0.25%
   *                                       - pure diamonds/gemstones (loose,
   *                                         not mounted into jewellery)
   *                                                               -> 1.5%
   *                                       - everything else (jewellery,
   *                                         studded pieces, etc.) -> 3%
   * ------------------------------------------------------------------- */

  const goldTypeRaw = (order.product?.goldType || "").toString().trim();
  // Normalize case so "9k" (as stored on the order schema) and "9K" both
  // resolve correctly, and match exactly against the known karat values
  // instead of doing loose substring checks.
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
  // Purity/value factor is looked up directly by karat label now that
  // there are four possible karats instead of two.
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
  // Pure diamonds/gemstones (loose cut & polished diamonds — natural or lab
  // grown — and precious gemstones like tanzanite, ruby, sapphire, emerald)
  // attract 1.5% total GST instead of the usual 3% charged on finished /
  // studded jewellery.
  const isPureGemOrDiamond = isPureGemOrDiamondDescription(
    order.product?.description,
  );
  // LABOUR and SEMI_PRECIOUS_STONES descriptions get their own flat GST
  // rate (5% and 0.25% respectively), overriding the pure-gem/diamond and
  // default jewellery rates above.
  const specialGstRate = getSpecialGstRate(order.product?.description);
  const totalGstRate =
    specialGstRate !== null ? specialGstRate : isPureGemOrDiamond ? 1.5 : 3;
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

  // Renders the invoice box to a canvas, then drops that image into a
  // single-page A4 PDF and triggers a direct file download — no browser
  // print dialog involved, so there's no "choose destination" step.
  const handleDownloadPdf = async () => {
    const element = document.getElementById("invoice-print-area");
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
        `Invoice-${invoiceNumber || order?._id || orderId}.pdf`,
      );
    } catch (err) {
      console.log(err);
      showMessage("Could not generate PDF", "error");
    } finally {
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

      {/* Toast / alert */}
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
        {/* Header */}
        <table className="w-full border-collapse border border-black text-[10px]">
          <tbody>
            <tr>
              {/* Logo */}
              <td className="border border-black w-[120px] h-[70px] text-center align-middle">
                <img
                  src={nyamahLogo}
                  alt="Nyamah"
                  className="w-full h-full mx-auto object-contain"
                />
              </td>
              {/* Company */}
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

        {/* Invoice meta row (Invoice No / Mode of Transport / Vehicle No) */}
        <table className="w-full border-collapse text-[10px]">
          <tbody>
            <tr>
              <td className="border border-black font-semibold px-2 py-1 w-1/4">
                Invoice No.
              </td>
              <td className="border border-black px-2 py-1 w-1/4">
                <input
                  type="text"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className={inputClass}
                />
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

        {/* Supplier + Invoice Details */}
        <table className="w-full border-collapse text-[10px]">
          <tbody>
            <tr>
              {/* Supplier */}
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

              {/* Invoice Details */}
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
                      {/* Bill To */}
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
                        <p>
                          <b>State :</b>{" "}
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
                            className={`${inputClass} inline w-auto`}
                          />
                          <datalist id="state-options">
                            {Object.keys(STATE_GST_CODES).map((s) => (
                              <option key={s} value={s} />
                            ))}
                          </datalist>
                        </p>
                        <p>
                          <b>State Code :</b>{" "}
                          <input
                            type="text"
                            value={customerStateCode}
                            onChange={(e) =>
                              setCustomerStateCode(e.target.value)
                            }
                            className={`${inputClass} inline w-auto`}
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
                      {/* Ship To */}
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

        {/* Product Table */}
        {/* table-fixed locks every column to its declared width (th
            widths below) so a long product description can never force
            the whole table wider than the page — it wraps inside its own
            cell instead of pushing HSN/Qty/Kt etc. off to the side. */}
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
              <th className="border border-black px-1 py-1 w-[55px]">
                Gross Wt
                <br />
                (grams)
              </th>
              <th className="border border-black px-1 py-1 w-[45px]">
                Dia. Wt
                <br />
                (carat)
              </th>
              <th className="border border-black px-1 py-1 w-[70px]">Rate</th>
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
                1
              </td>

              {/* Description: item name (row 0, pinned to HEADER_ROW_H so
                  it lines up with the row-0 totals in Gross Wt / Rate /
                  Taxable value), then the LABELS for each breakdown line
                  (the actual weight / rate / amount for each line live in
                  the Gross Wt / Rate / Taxable value columns below,
                  row-aligned via ROW_H). */}
              <td className="border border-black align-top px-1 py-1">
                <div>
                  <div
                    className={`${HEADER_ROW_H} flex items-center text-[8px] font-medium leading-tight overflow-hidden line-clamp-2 break-words`}
                    title={`${order.product?.description} (${order.product?.productName})`}
                  >
                    {`${order.product?.description} (${order.product?.productName})`}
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

                      {/* Gold rate stays a self-contained label+input line,
                          same as the uploaded bill (other columns blank here). */}
                      <div className="mt-1">
                        <LabeledInput
                          label="Gold rate (99.5)"
                          unit="₹/g"
                          value={goldRate}
                          onChange={(e) => setGoldRate(e.target.value)}
                        />
                      </div>
                    </>
                  )}
                </div>
              </td>

              <td className="border border-black text-center align-top px-1 py-1">
                <input
                  type="text"
                  value={hsnCode}
                  onChange={(e) => setHsnCode(e.target.value)}
                  className={`${inputClass} text-[8px]`}
                />
              </td>
              <td className="border border-black text-center align-top px-1 py-1">
                <input
                  type="text"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className={inputClass}
                />
              </td>
              <td className="border border-black text-center align-top px-1 py-1">
                {karatLabel}
              </td>

              {/* Gross Wt: total gross weight on top (row 0, pinned to
                  HEADER_ROW_H to match the Description title row), then
                  every breakdown weight (net gold wt, each gem wt in
                  carats, and the making/labour weight) row-aligned with
                  the Description labels. */}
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
                        onChange={(e) =>
                          setPreciousStoneWeight(e.target.value)
                        }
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

              <td className="border border-black text-center align-top px-1 py-1">
                {diamondWeightTotal.toFixed(3)}
              </td>

              {/* Rate: total (unrounded) taxable value on top (row 0,
                  pinned to HEADER_ROW_H), then the effective gold rate,
                  each gem's rate, and the making/labour rate —
                  row-aligned with the labels. */}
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
                        onChange={(e) =>
                          setLabGrownDiamondRate(e.target.value)
                        }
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

              {/* Taxable value: total on top (row 0, pinned to
                  HEADER_ROW_H), then each computed amount (gold value,
                  each gem value, making/labour value) row-aligned with
                  the labels. */}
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
                      <BreakdownAmount
                        value={naturalDiamondValue.toFixed(2)}
                      />
                      <BreakdownAmount
                        value={preciousStoneValue.toFixed(2)}
                      />
                      <BreakdownAmount
                        value={semiPreciousStoneValue.toFixed(2)}
                      />
                      <BreakdownAmount value={pearlValue.toFixed(2)} />
                      <BreakdownAmount
                        value={makingLabourValue.toFixed(2)}
                      />
                    </>
                  )}
                </div>
              </td>

              <td className="border border-black text-center align-top px-1 py-1">
                {cgstRate}%
              </td>
              <td className="border border-black text-right align-top px-1 py-1">
                {cgstAmount.toFixed(2)}
              </td>
              <td className="border border-black text-center align-top px-1 py-1">
                {sgstRate}%
              </td>
              <td className="border border-black text-right align-top px-1 py-1">
                {sgstAmount.toFixed(2)}
              </td>
              <td className="border border-black text-center align-top px-1 py-1">
                {igstRate}%
              </td>
              <td className="border border-black text-right align-top px-1 py-1">
                {igstRate ? igstAmount.toFixed(2) : "-"}
              </td>
            </tr>

            {/* Column totals row */}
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

        {/* GST Summary / Totals block */}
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

        {/* Footer */}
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

      {/* Action buttons (hidden on print) */}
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
        <button
          onClick={handleCompleteOrder}
          disabled={saving || order.completed}
          className="px-4 py-2 rounded-md bg-green-600 text-white"
        >
          {order.completed ? "Order Completed" : "Mark Order Completed"}
        </button>
      </div>
    </div>
  );
};

export default Invoice;