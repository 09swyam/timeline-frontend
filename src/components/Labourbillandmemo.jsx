import axios from "axios";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import html2canvas from "html2canvas-pro";
import jsPDF from "jspdf";

// ───────────────────────── constants & helpers ─────────────────────────

const GOLD_VALUE_FACTOR = {
  "18K": 76 / 99.5,
  "14K": 58.5 / 99.5,
  "10K": 41.7 / 99.5,
  "9K": 38 / 99.5,
};

const GEM_HSN_CODES = {
  labGrown: "71049120",
  natural: "71023910",
  precious: "7103",
  semiPrecious: "7103",
  pearl: "7101",
};

// Bill date = invoice date - 4 days. Challan date = invoice date - 10 days.
// (Same values as the two separate pages used before.)
const LABOUR_BILL_DATE_OFFSET_DAYS = 4;
const CHALLAN_DATE_OFFSET_DAYS = 10;

// Page geometry (mm). A4 = 210 x 297, split into two equal halves.
// Padding keeps content inside the printable area of most printers.
const HALF_HEIGHT_MM = 148.5;
const HALF_PAD_TOP_MM = 7;
const HALF_PAD_BOTTOM_MM = 6;
const HALF_PAD_X_MM = 8;
const CONTENT_HEIGHT_MM = HALF_HEIGHT_MM - HALF_PAD_TOP_MM - HALF_PAD_BOTTOM_MM - 0.5;

const MM_TO_PX = 96 / 25.4;

const formatDate = (date) => {
  if (!date) return "-";
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const y = date.getFullYear();
  return `${d}-${m}-${y}`;
};

const shiftDate = (raw, days) => {
  if (!raw) return null;
  const d = new Date(raw);
  if (isNaN(d)) return null;
  d.setDate(d.getDate() - days);
  return d;
};

const numberToWords = (num) => {
  if (num === null || num === undefined || isNaN(num)) return "-";
  num = Math.round(num);
  if (num === 0) return "Zero Rupees Only";

  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight",
    "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen",
    "Sixteen", "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy",
    "Eighty", "Ninety",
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

// ───────────────────────── FitToBox ─────────────────────────
// Each bill lives in half an A4 sheet. If a bill's natural height is taller
// than its half (e.g. many gem rows on the memo), it's scaled down just
// enough to fit, so the two bills can never spill onto a second page.

const FitToBox = ({ heightMm, children }) => {
  const innerRef = useRef(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) return;

    const measure = () => {
      // offsetHeight is not affected by CSS transforms, so this is always
      // the un-scaled natural height.
      const natural = el.offsetHeight;
      const target = heightMm * MM_TO_PX;
      const next = natural > target ? target / natural : 1;
      setScale((prev) => (Math.abs(prev - next) < 0.001 ? prev : next));
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [heightMm]);

  return (
    <div style={{ height: `${heightMm}mm`, overflow: "hidden" }}>
      <div
        ref={innerRef}
        style={{ transform: `scale(${scale})`, transformOrigin: "top center" }}
      >
        {children}
      </div>
    </div>
  );
};

// ───────────────────────── Labour Bill (top half) ─────────────────────────

const LabourBillSection = ({
  karigar,
  inv,
  billDateFormatted,
  grossWeight,
  netGoldWt,
  diamondWeightTotal,
  pureGoldWeight,
  karatLabel,
  productName,
  labourRate,
  setLabourRate,
  labourTotal,
}) => {
  const cell = "border border-black px-1.5 py-0.5";

  return (
    <div className="text-[10px] leading-[13px] text-black">
      <div className="text-center">
        <h1 className="text-[15px] leading-5 font-bold tracking-wide">
          {karigar?.name || ""}
        </h1>
        <p className="text-[10px]">{karigar?.address || ""}</p>
        <h2 className="text-[11px] font-bold mt-1.5">Labour Bill</h2>
      </div>

      <div className="flex justify-between items-start mt-2">
        <div className="leading-[13px]">
          <p className="font-bold">For</p>
          <p>Soni and Co.,</p>
          <p>B55/536, 11th Road, Gandhi Nagar,</p>
          <p>M.I.G Group 6 Premises, Bandra (East),</p>
          <p>Mumbai - 400051</p>
          <p className="mt-1">Pan no: AEIFS8563G</p>
          <p>GST: 27AEIFS8563G1ZI</p>
        </div>
        <div className="text-[11px]">
          <p className="font-bold">Bill No : {inv.invoiceNumber}</p>
          <p className="font-bold">Date : {billDateFormatted}</p>
        </div>
      </div>

      <p className="mt-2 mb-2">
        Please receive herewith finished gold jewelry, materials provided by
        you and jewelry made as per your instructions.
      </p>

      <table className="w-full border-collapse text-[10px] mb-2">
        <thead>
          <tr>
            <th className={`${cell} w-[10%]`}>Sr. no.</th>
            <th className={cell}>Description</th>
            <th className={`${cell} w-[16%]`}>
              Weight
              <br />
              grms/cts
            </th>
            <th className={`${cell} w-[14%]`}>
              Gold
              <br />
              charges
            </th>
            <th className={`${cell} w-[14%]`}>
              Labour
              <br />
              charges
            </th>
            <th className={`${cell} w-[16%]`}>Remarks</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className={`${cell} text-center`}>1</td>
            <td className={cell}>
              {productName || "-"}
              {karatLabel !== "-" ? ` ${karatLabel}` : ""}
            </td>
            <td className={cell}></td>
            <td className={cell}></td>
            <td className={cell}></td>
            <td className={cell}></td>
          </tr>
          <tr>
            <td className={cell}></td>
            <td className={cell}>Gross weight</td>
            <td className={`${cell} text-right`}>{grossWeight.toFixed(3)}</td>
            <td className={cell}></td>
            <td className={cell}></td>
            <td className={cell}></td>
          </tr>
          {diamondWeightTotal > 0 && (
            <tr>
              <td className={cell}></td>
              <td className={cell}>Lab/Natural diamonds</td>
              <td className={`${cell} text-right`}>
                {diamondWeightTotal.toFixed(3)}
              </td>
              <td className={cell}></td>
              <td className={cell}></td>
              <td className={cell}></td>
            </tr>
          )}
          <tr>
            <td className={cell}></td>
            <td className={cell}>Net weight</td>
            <td className={`${cell} text-right`}>{netGoldWt.toFixed(3)}</td>
            <td className={cell}></td>
            {/* Labour charge (₹/g) — the only editable field on the sheet. */}
            <td className={cell}>
              <input
                type="number"
                inputMode="decimal"
                value={labourRate}
                onChange={(e) => setLabourRate(e.target.value)}
                placeholder="₹/g"
                className="w-full text-right outline-none bg-transparent focus:bg-yellow-50 print:focus:bg-transparent"
              />
            </td>
            <td className={cell}></td>
          </tr>
          <tr>
            <td className={cell}></td>
            <td className={cell}>PG</td>
            <td className={`${cell} text-right`}>
              {pureGoldWeight.toFixed(3)}
            </td>
            <td className={cell}></td>
            <td className={cell}></td>
            <td className={cell}></td>
          </tr>
        </tbody>
        <tfoot>
          <tr className="font-semibold">
            <td className={`${cell} text-right`} colSpan={4}>
              Total
            </td>
            <td className={`${cell} text-right`}>{labourTotal.toFixed(0)}</td>
            <td className={cell}></td>
          </tr>
        </tfoot>
      </table>

      <p className="mb-2">
        <span className="font-semibold">Description of goods :</span>{" "}
        {numberToWords(labourTotal)}
      </p>

      <div className="flex justify-between items-end mt-5">
        <div>
          <p>Reciever's signature: ____________________</p>
          <p className="mt-0.5">Name: Shrishti Soni</p>
          <p className="mt-0.5">Pan No.: DPIPS0006A</p>
        </div>
        <div className="text-right">
          <p>signature: ____________________</p>
          <p className="mt-0.5">Name : {karigar?.name || "-"}</p>
          <p className="mt-0.5">Pan no.: {karigar?.panNumber || "-"}</p>
        </div>
      </div>
    </div>
  );
};

// ───────────────────── Material Issue Memo (bottom half) ─────────────────────

const MaterialMemoSection = ({
  karigar,
  inv,
  karatLabel,
  grossWeight,
  netGoldWt,
  purityFactor,
  gemRows,
  challanDateFormatted,
}) => {
  const b = "border border-black";

  return (
    <div className="text-[7.5px] leading-[1.25] text-black">
      {/* Title */}
      <table className="w-full border-collapse">
        <tbody>
          <tr>
            <td className={`${b} text-center font-bold text-[12px] py-0.5`}>
              Material Issue For Jobwork
            </td>
          </tr>
          <tr>
            <td className={`${b} text-center text-[6.5px] py-0.5`}>
              Invoice issued under section 31 of the CGST Act, 2017 read with
              Rule 46 of Central Goods and Services Tax Rules,2017
            </td>
          </tr>
        </tbody>
      </table>

      {/* Supplier | Customer | Challan details — side by side to save height */}
      <table className="w-full border-collapse table-fixed">
        <tbody>
          <tr>
            <td className={`${b} align-top px-1.5 py-1 w-[40%]`}>
              <p className="font-semibold">Supplier Details:</p>
              <p>
                <span className="font-semibold">Name :</span> SONI AND CO.
              </p>
              <p>
                <span className="font-semibold">Address :</span> B55/536, 11th
                Road, Gandhi Nagar, M.I.G Group 6 Premises, Bandra (East),
                Mumbai - 400051
              </p>
              <p>
                <span className="font-semibold">GSTIN/UIN :</span>{" "}
                27AEIFS8563G1ZI
              </p>
              <p>
                <span className="font-semibold">PAN NO :</span> AEIFS8563G
              </p>
              <p>
                <span className="font-semibold">State Name / Code :</span>{" "}
                Maharashtra / 27
              </p>
            </td>
            <td className={`${b} align-top px-1.5 py-1 w-[40%]`}>
              <p className="font-semibold">Customer Details:</p>
              <p>
                <span className="font-semibold">Party Name :</span>{" "}
                {karigar?.name || "-"}
              </p>
              <p>
                <span className="font-semibold">Address :</span>{" "}
                {karigar?.address || "-"}
              </p>
              <p>
                <span className="font-semibold">GSTIN/UIN :</span>{" "}
                {karigar?.gstin || "-"}
              </p>
              <p>
                <span className="font-semibold">PAN NO :</span>{" "}
                {karigar?.panNumber || "-"}
              </p>
              <p>
                <span className="font-semibold">State Name / Code :</span>{" "}
                {karigar?.state || "-"} / {karigar?.stateCode || "-"}
              </p>
            </td>
            <td className={`${b} align-top px-1.5 py-1 w-[20%]`}>
              <p className="font-semibold">Material Issue Details:</p>
              <p className="mt-1">
                <span className="font-semibold">Challan No. :</span>{" "}
                {inv.invoiceNumber}
              </p>
              <p>
                <span className="font-semibold">Challan Date :</span>{" "}
                {challanDateFormatted}
              </p>
            </td>
          </tr>
        </tbody>
      </table>

      {/* Goods table */}
      <table className="w-full border-collapse table-fixed">
        <thead>
          <tr>
            <th className={`${b} px-1 py-0.5 w-[34px]`}>Sr.No</th>
            <th className={`${b} px-1 py-0.5`}>Description Of Goods</th>
            <th className={`${b} px-1 py-0.5 w-[64px]`}>HSN/SAC Code</th>
            <th className={`${b} px-1 py-0.5 w-[52px]`}>Quantity</th>
            <th className={`${b} px-1 py-0.5 w-[36px]`}>Units</th>
            <th className={`${b} px-1 py-0.5 w-[64px]`}>Amount INR</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className={`${b} text-center align-top px-1 py-0.5`}>1</td>
            <td className={`${b} align-top px-1 py-0.5`}>
              GOLD(99.5)
              <br />
              <span className="text-[7px]">
                (Clarity : {karatLabel} Gross Wts: {grossWeight.toFixed(3)} gm
                , Net Wts: {netGoldWt.toFixed(3)} gm)
              </span>
            </td>
            <td className={`${b} text-center align-top px-1 py-0.5`}>
              71081300
            </td>
            <td className={`${b} text-right align-top px-1 py-0.5`}>
              {(netGoldWt * purityFactor).toFixed(3)}
            </td>
            <td className={`${b} text-center align-top px-1 py-0.5`}>gm.</td>
            <td className={`${b} text-right align-top px-1 py-0.5`}>-</td>
          </tr>
          {gemRows.map((row, idx) => (
            <tr key={row.key}>
              <td className={`${b} text-center align-top px-1 py-0.5`}>
                {idx + 2}
              </td>
              <td className={`${b} align-top px-1 py-0.5`}>{row.label}</td>
              <td className={`${b} text-center align-top px-1 py-0.5`}>
                {row.hsn || "-"}
              </td>
              <td className={`${b} text-right align-top px-1 py-0.5`}>
                {row.weight.toFixed(3)}
              </td>
              <td className={`${b} text-center align-top px-1 py-0.5`}>cts.</td>
              <td className={`${b} text-right align-top px-1 py-0.5`}>-</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="font-semibold">
            <td className={`${b} text-center px-1 py-0.5`} colSpan={5}>
              Total
            </td>
            <td className={`${b} text-right px-1 py-0.5`}>-</td>
          </tr>
        </tfoot>
      </table>

      {/* Shipping / totals */}
      <table className="w-full border-collapse">
        <tbody>
          <tr>
            <td className={`${b} align-top px-1.5 py-1 w-1/2`} rowSpan={6}>
              <p className="font-semibold">Shipping Through :</p>
              <p className="mt-2 font-semibold">If GR/Vehicle/A.W No.:</p>
              <p className="mt-2 font-semibold">
                Advance Voucher No. if any:
              </p>
            </td>
            <td className={`${b} px-1.5 py-px font-semibold`}>
              Total Assessable Value
            </td>
            <td className={`${b} text-right px-1.5 py-px w-[80px]`}>-</td>
          </tr>
          {["CGST", "SGST", "IGST", "Rounding"].map((label) => (
            <tr key={label}>
              <td className={`${b} px-1.5 py-px font-semibold`}>{label}</td>
              <td className={`${b} text-right px-1.5 py-px`}>-</td>
            </tr>
          ))}
          <tr>
            <td className={`${b} px-1.5 py-px font-bold`}>Grand Total</td>
            <td className={`${b} text-right font-bold px-1.5 py-px`}>-</td>
          </tr>
        </tbody>
      </table>

      {/* Amount in words + terms + e-way note */}
      <table className="w-full border-collapse text-[6.5px]">
        <tbody>
          <tr>
            <td className={`${b} px-1.5 py-0.5 font-semibold text-[7.5px]`}>
              Total Amount In Words :-
            </td>
          </tr>
          <tr>
            <td className={`${b} px-1.5 py-1 align-top`}>
              <p className="font-semibold">Terms &amp; Conditions :</p>
              <p>
                1. Objection if any to this memo should be raised within 7 days
                of it's receipt or other wise it will be considered as accepted
                by you.
              </p>
              <p>
                2. No claim for damage,breakage and/or pilferage after delivery
                is given or bill is prepared and/or in transit shall be
                entertained.
              </p>
              <p>
                3. Interest of 2% per month will be charged on all accounts
                unpaid after due date.
              </p>
              <p>4. Any disputes subject to Mumbai jurisdiction only.</p>
              <p className="mt-1">
                The Diamonds herein invoiced have been purchased from
                legitimate sources not involved in funding conflict and in
                compliance with United Nations resolutions. The seller hereby
                guarantees that these Diamonds are conflict free, based on
                personal knowledge, and/or written guarantees provided by the
                supplier of these Diamonds.
              </p>
            </td>
          </tr>
          <tr>
            <td className={`${b} px-1.5 py-1`}>
              No E-way bill is required to be generated as the goods covered
              under this invoice/challan are exempted as per serial number 4/5
              of Annexure to rule 138 (14) of the CGST rules 2017
            </td>
          </tr>
        </tbody>
      </table>

      {/* Signatures */}
      <table className="w-full border-collapse">
        <tbody>
          <tr>
            <td className={`${b} align-top px-1.5 py-1.5 text-left`}>
              <p>For SONI AND CO.</p>
              <p className="mt-4">Authorised Signatory</p>
            </td>
            <td className={`${b} align-top px-1.5 py-1.5 w-1/2`}>
              Receiver Sign &amp; Seal
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

// ───────────────────────── Page ─────────────────────────

const LabourBillAndMemo = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [karigar, setKarigar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [generatingPdf, setGeneratingPdf] = useState(false);
  // Separate flag for "Mark Order Completed" so it doesn't interfere with
  // the PDF button's loading state.
  const [completing, setCompleting] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  // Labour charge (₹/g) is entered manually on the labour bill.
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

  // Print header / PDF tab title
  useEffect(() => {
    if (order) {
      document.title = `Labour Bill & Material Memo ${order?.invoice?.[0]?.invoiceNumber || order?._id || ""} - Nyamah Jewelry`;
    }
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

  // ── derived values (shared by both bills) ──
  const inv = order.invoice?.[0] || {};
  const grossWeight = Number(inv.grossWeight) || 0;
  const netGoldWt = Number(inv.netGoldWt) || 0;
  const labGrownDiamondWeight = Number(inv.labGrownDiamondWeight) || 0;
  const naturalDiamondWeight = Number(inv.naturalDiamondWeight) || 0;
  const preciousStoneWeight = Number(inv.preciousStoneWeight) || 0;
  const semiPreciousStoneWeight = Number(inv.semiPreciousStoneWeight) || 0;
  const pearlWeight = Number(inv.pearlWeight) || 0;
  const diamondWeightTotal = labGrownDiamondWeight + naturalDiamondWeight;

  const goldTypeRaw = (order.product?.goldType || "").toString().trim();
  const karatLabel = goldTypeRaw.toUpperCase() || "-";
  const purityFactor = GOLD_VALUE_FACTOR[karatLabel] ?? 1;
  const pureGoldWeight = netGoldWt * purityFactor;
  const labourTotal = (Number(labourRate) || 0) * netGoldWt;

  // Dates: derived from the invoice date (falls back to order creation
  // date for the labour bill only, as before).
  const billDate = shiftDate(
    inv.invoiceDate || order.createdAt,
    LABOUR_BILL_DATE_OFFSET_DAYS,
  );
  const billDateFormatted = formatDate(billDate);

  const challanDate = shiftDate(inv.invoiceDate, CHALLAN_DATE_OFFSET_DAYS);
  const challanDateFormatted = formatDate(challanDate);
  const challanDateIso = challanDate
    ? challanDate.toISOString().split("T")[0]
    : null;

  const gemRows = [
    { key: "labGrown", label: "LAB GROWN DIAMOND", weight: labGrownDiamondWeight, hsn: GEM_HSN_CODES.labGrown },
    { key: "natural", label: "NATURAL DIAMOND", weight: naturalDiamondWeight, hsn: GEM_HSN_CODES.natural },
    { key: "precious", label: "PRECIOUS STONE", weight: preciousStoneWeight, hsn: GEM_HSN_CODES.precious },
    { key: "semiPrecious", label: "SEMI-PRECIOUS STONE", weight: semiPreciousStoneWeight, hsn: GEM_HSN_CODES.semiPrecious },
    { key: "pearl", label: "PEARL", weight: pearlWeight, hsn: GEM_HSN_CODES.pearl },
  ].filter((row) => row.weight > 0);

  // ── actions ──
  // There's no separate "Save" button any more, so the labour charge is
  // saved quietly in the background whenever the user prints / downloads.
  // Failure here never blocks printing.
  const autoSaveLabourCharge = async () => {
    try {
      await axios.patch(
        `${import.meta.env.VITE_API_URL}/order/${orderId}`,
        {
          labourCharged: Number(labourRate) || 0,
          challanDate: challanDateIso,
        },
        { withCredentials: true },
      );
    } catch (err) {
      console.log(err);
    }
  };

  const handlePrint = async () => {
    await autoSaveLabourCharge();
    window.print();
  };

  const handleDownloadPdf = async () => {
    const element = document.getElementById("combined-print-area");
    if (!element) return;

    setGeneratingPdf(true);
    try {
      await autoSaveLabourCharge();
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
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      // The sheet is exactly A4-proportioned, so it fills the page.
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(
        `Labour-Bill-and-Material-Memo-${inv.invoiceNumber || order?._id || orderId}.pdf`,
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
      setCompleting(true);

      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/order/${orderId}`,
        { completed: true },
        { withCredentials: true },
      );
      setOrder(res.data.order);
      showMessage("Order marked as completed.", "success");
    } catch (err) {
      console.log(err);
      showMessage(
        err.response?.data?.message || "Something went wrong.",
        "error",
      );
    } finally {
      setCompleting(false);
    }
  };

  const halfStyle = {
    height: `${HALF_HEIGHT_MM}mm`,
    padding: `${HALF_PAD_TOP_MM}mm ${HALF_PAD_X_MM}mm ${HALF_PAD_BOTTOM_MM}mm`,
    boxSizing: "border-box",
  };

  return (
    <div
      id="combined-page-wrapper"
      className="min-h-screen bg-gray-200 py-8 print:bg-white print:py-0"
    >
      <style>{`
  @page { size: A4; margin: 0; }
  @media print {
    .no-print { display: none !important; }
    html, body { background: white !important; margin: 0 !important; padding: 0 !important; }

    #combined-page-wrapper {
      min-height: 0 !important;
      height: auto !important;
    }

    body * { visibility: hidden; }
    #combined-print-area, #combined-print-area * { visibility: visible; }
    #combined-print-area {
      position: absolute;
      top: 0;
      left: 0;
      width: 210mm;
      height: 297mm;
      margin: 0;
      box-shadow: none !important;
      border: none !important;
      overflow: hidden;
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

      {/* One A4 sheet: labour bill on top, material memo below */}
      <div
        id="combined-print-area"
        className="w-[210mm] h-[297mm] mx-auto bg-white shadow-lg text-black overflow-hidden print:shadow-none"
      >
        {/* Top half — Labour Bill (dashed line = cut / fold guide) */}
        <div
          style={{ ...halfStyle, borderBottom: "1px dashed #9ca3af" }}
        >
          <FitToBox heightMm={CONTENT_HEIGHT_MM}>
            <LabourBillSection
              karigar={karigar}
              inv={inv}
              billDateFormatted={billDateFormatted}
              grossWeight={grossWeight}
              netGoldWt={netGoldWt}
              diamondWeightTotal={diamondWeightTotal}
              pureGoldWeight={pureGoldWeight}
              karatLabel={karatLabel}
              productName={order.product?.productName}
              labourRate={labourRate}
              setLabourRate={setLabourRate}
              labourTotal={labourTotal}
            />
          </FitToBox>
        </div>

        {/* Bottom half — Material Issue Memo */}
        <div style={halfStyle}>
          <FitToBox heightMm={CONTENT_HEIGHT_MM}>
            <MaterialMemoSection
              karigar={karigar}
              inv={inv}
              karatLabel={karatLabel}
              grossWeight={grossWeight}
              netGoldWt={netGoldWt}
              purityFactor={purityFactor}
              gemRows={gemRows}
              challanDateFormatted={challanDateFormatted}
            />
          </FitToBox>
        </div>
      </div>

      {/* Action buttons (hidden on print) */}
      <div className="no-print max-w-[210mm] mx-auto mt-4 flex items-center justify-end gap-3 px-2">
        <button
          onClick={handlePrint}
          className="btn btn-primary px-4 py-2 rounded-md"
        >
          Print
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
          disabled={completing || order.completed}
          className="px-4 py-2 rounded-md bg-green-600 text-white cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {completing
            ? "Updating..."
            : order.completed
              ? "Order Completed"
              : "Mark Order Completed"}
        </button>
      </div>
    </div>
  );
};

export default LabourBillAndMemo;