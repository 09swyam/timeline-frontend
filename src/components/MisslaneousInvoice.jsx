import axios from "axios";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import nyamahLogo from "../utils/nyamah-logo.png";
import sign from "../utils/sign.jpeg";

/* -------------------------------------------------------------------------
 * CONSTANTS
 * ---------------------------------------------------------------------- */

const CARAT_TO_GRAM = 0.2;

const GOLD_VALUE_FACTOR = {
  "18K": 0.76,
  "14K": 0.585,
  "10K": 0.42,
  "9K": 0.38,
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

/* -----------------------------------------------------------------------
 * READ-ONLY display helpers (no inputs, no onChange — everything here is
 * just rendering whatever came from the API)
 * ------------------------------------------------------------------- */

// Side-by-side "label ... value" line, mirrors LabeledInput but static.
const LabeledValue = ({ label, value, unit, className = "" }) => (
  <p className={`flex items-center justify-between gap-2 ${className}`}>
    <span className="whitespace-nowrap">{label}</span>
    <span className="flex items-center gap-1 flex-1 max-w-[100px] justify-end">
      <span className="text-right border-b border-dotted border-gray-400 print:border-0 px-1">
        {value ?? "-"}
      </span>
      {unit && <span className="text-gray-500">{unit}</span>}
    </span>
  </p>
);

const ROW_H = "h-[15px]";
const HEADER_ROW_H = "h-[32px]";

const BreakdownLabel = ({ children }) => (
  <div className={`${ROW_H} flex items-center text-[8px] whitespace-nowrap`}>
    {children}
  </div>
);

const BreakdownValue = ({ value, unit }) => (
  <div className={`${ROW_H} flex items-center justify-end gap-1`}>
    <span className="text-right w-[45px] border-b border-dotted border-gray-400 print:border-0 px-1">
      {value ?? "-"}
    </span>
    {unit && <span className="text-gray-500 text-[7px]">{unit}</span>}
  </div>
);

const BreakdownAmount = ({ value }) => (
  <div className={`${ROW_H} flex items-center justify-end`}>
    <span>{value}</span>
  </div>
);

const MisslaneousInvoice = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
    setTimeout(() => setMessage(""), 2500);
  };

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/order/${orderId}`,
        { withCredentials: true },
      );
      setOrder(res.data.order);
    } catch (err) {
      console.log(err);
      setErrorMsg(
        err.response?.data?.message || "Unable to load this order.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const handleCompleteOrder = async () => {
    try {
      setSaving(true);
      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/order/${orderId}`,
        { completed: true },
        { withCredentials: true },
      );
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

  // Everything below is READ from the invoice that already exists on the
  // order — nothing is editable and nothing gets saved back.
  const inv = order.invoice?.[0] || {};

  const invoiceNumber = inv.invoiceNumber ?? "-";
  const modeOfTransport = inv.modeOfTransport || "-";
  const invoiceDate = inv.invoiceDate
    ? String(inv.invoiceDate).split("T")[0]
    : "-";
  const vechicleNumber = inv.vechicleNumber || "-";
  const placeOfSupply = inv.placeOfSupply || "-";
  const customerState = inv.customerState || "-";
  const customerStateCode = inv.customerStateCode || "-";
  const customerGSTIN = inv.customerGSTIN || "-";
  const goldRate = Number(inv.goldRate) || 0;
  const hsnCode = inv.hsnCode || "-";
  const quantity = inv.quantity ?? 1;
  const grossWeight = Number(inv.grossWeight) || 0;
  const labGrownDiamondWeight = Number(inv.labGrownDiamondWeight) || 0;
  const naturalDiamondWeight = Number(inv.naturalDiamondWeight) || 0;
  const preciousStoneWeight = Number(inv.preciousStoneWeight) || 0;
  const semiPreciousStoneWeight = Number(inv.semiPreciousStoneWeight) || 0;
  const pearlWeight = Number(inv.pearlWeight) || 0;
  const labGrownDiamondRate = Number(inv.labGrownDiamondRate) || 0;
  const naturalDiamondRate = Number(inv.naturalDiamondRate) || 0;
  const preciousStoneRate = Number(inv.preciousStoneRate) || 0;
  const semiPreciousStoneRate = Number(inv.semiPreciousStoneRate) || 0;
  const pearlRate = Number(inv.pearlRate) || 0;
  const makingLabour = Number(inv.makingLabour) || 0;

  /* -----------------------------------------------------------------------
   * CALCULATION PIPELINE — same formulas as the editable invoice page, but
   * purely derived from the fetched invoice/order data (nothing editable).
   * ------------------------------------------------------------------- */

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
    labGrownDiamondWeight +
    naturalDiamondWeight +
    preciousStoneWeight +
    semiPreciousStoneWeight +
    pearlWeight;

  const totalGemWeightGrams = totalGemWeightCt * CARAT_TO_GRAM;
  const netGoldWeightGrams = Math.max(grossWeight - totalGemWeightGrams, 0);
  const diamondWeightTotal = labGrownDiamondWeight + naturalDiamondWeight;
  const purityFactor = GOLD_VALUE_FACTOR[karatLabel] ?? 1;
  const goldValue = netGoldWeightGrams * goldRate * purityFactor;
  const labGrownDiamondValue = labGrownDiamondWeight * labGrownDiamondRate;
  const naturalDiamondValue = naturalDiamondWeight * naturalDiamondRate;
  const preciousStoneValue = preciousStoneWeight * preciousStoneRate;
  const semiPreciousStoneValue =
    semiPreciousStoneWeight * semiPreciousStoneRate;
  const pearlValue = pearlWeight * pearlRate;
  const gemstoneValueTotal =
    labGrownDiamondValue +
    naturalDiamondValue +
    preciousStoneValue +
    semiPreciousStoneValue +
    pearlValue;
  const makingLabourValue = makingLabour * netGoldWeightGrams || 0;
  const taxableValue = goldValue + gemstoneValueTotal + makingLabourValue;
  const isIntraState =
    (customerState || "").trim().toLowerCase() === "maharashtra";
  const cgstRate = isIntraState ? 1.5 : 0;
  const sgstRate = isIntraState ? 1.5 : 0;
  const igstRate = isIntraState ? 0 : 3;
  const cgstAmount = (taxableValue * cgstRate) / 100;
  const sgstAmount = (taxableValue * sgstRate) / 100;
  const igstAmount = (taxableValue * igstRate) / 100;
  const invoiceTotalRaw = taxableValue + cgstAmount + sgstAmount + igstAmount;
  const invoiceTotalRounded = Math.round(invoiceTotalRaw);
  const roundOff = invoiceTotalRounded - invoiceTotalRaw;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-gray-200 py-8 print:bg-white print:py-0">
      <style>{`
  @page { size: A4; margin: 10mm; }
  @media print {
    .no-print { display: none !important; }
    body { background: white !important; }
    body * { visibility: hidden; }
    #invoice-print-area, #invoice-print-area * { visibility: visible; }
    #invoice-print-area {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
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
        {/* Header */}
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

        {/* Invoice meta row */}
        <table className="w-full border-collapse text-[10px]">
          <tbody>
            <tr>
              <td className="border border-black font-semibold px-2 py-1 w-1/4">
                Invoice No.
              </td>
              <td className="border border-black px-2 py-1 w-1/4">
                {invoiceNumber}
              </td>
              <td className="border border-black font-semibold px-2 py-1 w-1/4">
                Mode of Transport
              </td>
              <td className="border border-black px-2 py-1 w-1/4">
                {modeOfTransport}
              </td>
            </tr>
            <tr>
              <td className="border border-black font-semibold px-2 py-1">
                Invoice Date
              </td>
              <td className="border border-black px-2 py-1">
                {invoiceDate}
              </td>
              <td className="border border-black font-semibold px-2 py-1">
                Veh. No.
              </td>
              <td className="border border-black px-2 py-1">
                {vechicleNumber}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Supplier + Invoice Details */}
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
                        {placeOfSupply}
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
                        <p>
                          <b>State :</b> {customerState}
                        </p>
                        <p>
                          <b>State Code :</b> {customerStateCode}
                        </p>
                        <p>
                          <b>GSTIN :</b> {customerGSTIN}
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
                          <b>State :</b> {customerState}
                        </p>
                        <p>
                          <b>State Code :</b> {customerStateCode}
                        </p>
                        <p>
                          <b>GSTIN :</b> {customerGSTIN}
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

              <td className="border border-black align-top px-1 py-1">
                <div>
                  <div
                    className={`${HEADER_ROW_H} flex items-center text-[8px] font-medium leading-tight overflow-hidden line-clamp-2 break-words`}
                    title={`${order.product?.description} (${order.product?.productName})`}
                  >
                    {`${order.product?.description} (${order.product?.productName})`}
                  </div>

                  <BreakdownLabel>{`Net ${inv.element} weight`}</BreakdownLabel>
                  <BreakdownLabel>Lab grown diamond wt</BreakdownLabel>
                  <BreakdownLabel>Natural diamond wt</BreakdownLabel>
                  <BreakdownLabel>Precious stone wt</BreakdownLabel>
                  <BreakdownLabel>Semi-precious stone wt</BreakdownLabel>
                  <BreakdownLabel>Pearl wt</BreakdownLabel>
                  <BreakdownLabel>Making/Labour</BreakdownLabel>

                  <div className="mt-1">
                    <LabeledValue
                      label="Element rate "
                      unit="₹/g"
                      value={goldRate}
                    />
                  </div>
                </div>
              </td>

              <td className="border border-black text-center align-top px-1 py-1 text-[8px]">
                {hsnCode}
              </td>
              <td className="border border-black text-center align-top px-1 py-1">
                {quantity}
              </td>
              <td className="border border-black text-center align-top px-1 py-1">
                {karatLabel}
              </td>

              <td className="border border-black text-center align-top px-1 py-1">
                <div>
                  <div
                    className={`${HEADER_ROW_H} flex items-center justify-center`}
                  >
                    {grossWeight}
                  </div>
                  <BreakdownValue value={netGoldWeightGrams.toFixed(3)} />
                  <BreakdownValue value={labGrownDiamondWeight} unit="ct" />
                  <BreakdownValue value={naturalDiamondWeight} unit="ct" />
                  <BreakdownValue value={preciousStoneWeight} unit="ct" />
                  <BreakdownValue value={semiPreciousStoneWeight} unit="ct" />
                  <BreakdownValue value={pearlWeight} unit="ct" />
                  <BreakdownValue value={netGoldWeightGrams.toFixed(3)} />
                </div>
              </td>

              <td className="border border-black text-center align-top px-1 py-1">
                {diamondWeightTotal.toFixed(3)}
              </td>

              <td className="border border-black align-top px-1 py-1">
                <div className="flex flex-col items-end">
                  <div
                    className={`${HEADER_ROW_H} flex items-center justify-end px-1 w-full`}
                  >
                    {taxableValue.toFixed(2)}
                  </div>
                  <div className="flex gap-1.5">
                    <BreakdownAmount
                      value={(goldRate * purityFactor).toFixed(2)}
                    />
                    <p className="text-gray-500">₹/g</p>
                  </div>
                  <BreakdownValue value={labGrownDiamondRate} unit="₹/ct" />
                  <BreakdownValue value={naturalDiamondRate} unit="₹/ct" />
                  <BreakdownValue value={preciousStoneRate} unit="₹/ct" />
                  <BreakdownValue value={semiPreciousStoneRate} unit="₹/ct" />
                  <BreakdownValue value={pearlRate} unit="₹/ct" />
                  <BreakdownValue value={makingLabour} unit="₹/g" />
                </div>
              </td>

              <td className="border border-black text-right align-top px-1 py-1 font-semibold">
                <div className="flex flex-col items-end">
                  <div
                    className={`${HEADER_ROW_H} flex items-center justify-end px-1 w-full`}
                  >
                    {taxableValue.toFixed(2)}
                  </div>
                  <BreakdownAmount value={goldValue.toFixed(2)} />
                  <BreakdownAmount value={labGrownDiamondValue.toFixed(2)} />
                  <BreakdownAmount value={naturalDiamondValue.toFixed(2)} />
                  <BreakdownAmount value={preciousStoneValue.toFixed(2)} />
                  <BreakdownAmount value={semiPreciousStoneValue.toFixed(2)} />
                  <BreakdownAmount value={pearlValue.toFixed(2)} />
                  <BreakdownAmount value={makingLabourValue.toFixed(2)} />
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

      {/* Action buttons (hidden on print) — Print only, no edit/update */}
      <div className="no-print max-w-[210mm] mx-auto mt-4 flex items-center justify-end gap-3 px-2">
        <button
          onClick={handlePrint}
          className="btn btn-outline px-4 py-2 rounded-md border border-gray-400 font-medium hover:bg-gray-100 transition"
        >
          Print Invoice
        </button>
        <button
          onClick={handleCompleteOrder}
          disabled={saving || order.completed}
          className="px-4 py-2 rounded-md bg-green-600 text-white disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {order.completed
            ? "Order Completed"
            : saving
              ? "Saving..."
              : "Mark Order Completed"}
        </button>
      </div>
    </div>
  );
};

export default MisslaneousInvoice;