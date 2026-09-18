import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

/* -------------------------------------------------------------------------
 * CALCULATION CONSTANTS (same as the Invoice page, so numbers match
 * exactly once the order reaches the invoice screen)
 * ---------------------------------------------------------------------- */

// 1 carat = 0.2 grams. Gem weights are entered in carats, element weight
// is entered/derived in grams, so every gem weight must be converted
// before it can be subtracted from the gross weight.
const CARAT_TO_GRAM = 0.2;

// Value factor applied to the (24K) element rate depending on the karat
// of the item. Business-defined factor (covers purity + margin).
const GOLD_VALUE_FACTOR = {
  "18K": 0.76,
  "14K": 0.6,
  "10K": 0.42,
  "9K": 0.38,
};

// GST state codes — used to auto-fill "State Code" from "State".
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

// HSN codes keyed by the exact `product.description` enum values.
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
};

const getHsnCode = (description) => {
  if (!description) return "";
  const normalized = description.trim().toUpperCase();
  const match = Object.keys(HSN_CODE_MAP).find(
    (d) => d.toUpperCase() === normalized,
  );
  return match ? HSN_CODE_MAP[match] : "";
};

// Reusable row: label on the left, input on the right
const FormRow = ({ label, children }) => (
  <div className="flex items-center gap-3">
    <label className="label w-48 shrink-0 font-medium">{label}</label>
    {children}
  </div>
);

const readOnlyInputClass =
  "input input-bordered w-full bg-base-200 cursor-not-allowed";

const AddMisslaneousOrder = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [karigarList, setKarigarList] = useState([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [alternatePhone, setalternatePhone] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [productName, setProductName] = useState("");
  const [goldType, setGoldType] = useState(""); // Karat: 18K / 14K / 10K / 9K
  const [diamondType, setDiamondType] = useState("");
  const [assignedKarigar, setAssignedKarigar] = useState("");
  const [advanceReceived, setAdvanceReceived] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState("");
  const [actualDeliveryDate, setActualDeliveryDate] = useState("");
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [gemStoneType, setGemStoneType] = useState("");
  const [description, setDescription] = useState("");

  const [invoice, setInvoice] = useState({
    invoiceNumber: "",
    modeOfTransport: "",
    vechicleNumber: "",
    placeOfSupply: "",
    customerState: "",
    customerStateCode: "",
    customerGSTIN: "",
    labGrownDiamondWeight: "",
    naturalDiamondWeight: "",
    preciousStoneWeight: "",
    semiPreciousStoneWeight: "",
    pearlWeight: "",
    makingLabour: "",
    goldRate: "",
    hsnCode: "",
    quantity: 1,
    invoiceDate: "",
    labGrownDiamondRate: "",
    naturalDiamondRate: "",
    preciousStoneRate: "",
    semiPreciousStoneRate: "",
    pearlRate: "",
    grossWeight: "",
    billRate: "",
    billAfterTaxRate: "",
    labourRate: "",
    netGoldWt: "",
    element: "",
  });

  const handleInvoiceChange = (field, value) => {
    setInvoice((prev) => ({ ...prev, [field]: value }));
  };

  const invoiceNumberFields = [
    "invoiceNumber",
    "labGrownDiamondWeight",
    "naturalDiamondWeight",
    "preciousStoneWeight",
    "semiPreciousStoneWeight",
    "pearlWeight",
    "makingLabour",
    "goldRate",
    "quantity",
    "labGrownDiamondRate",
    "naturalDiamondRate",
    "preciousStoneRate",
    "semiPreciousStoneRate",
    "pearlRate",
    "grossWeight",
    "billRate",
    "billAfterTaxRate",
    "labourRate",
    "netGoldWt",
  ];

  useEffect(() => {
    fetchKarigar();
  }, []);

  const fetchKarigar = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/karigar`, {
        withCredentials: true,
      });
      setKarigarList(res.data.karigars);
    } catch (err) {
      console.log(err);
      alert("Unable to load karigars");
    }
  };

  const handlePhoneBlur = async () => {
  if (!phone) return;
  try {
    const res = await axios.get(
      `${import.meta.env.VITE_API_URL}/customer/search`,
      { params: { phone }, withCredentials: true },
    );
    if (res.data.found) {
      const c = res.data.customer;
      setName(c.name || "");
      setalternatePhone(c.alternatePhone || "");
      setPanNumber(c.panNumber || "");
      setDeliveryAddress(c.deliveryAddress || "");
      if (c.state) handleStateChange(c.state); // customerState + stateCode dono auto set ho jayenge
    }
  } catch (err) {
    console.log(err);
  }
};

  /* -----------------------------------------------------------------------
   * AUTO-DETECT: HSN Code from Product Description
   * ------------------------------------------------------------------- */
  useEffect(() => {
    const code = getHsnCode(description);
    if (code) {
      handleInvoiceChange("hsnCode", code);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [description]);

  /* -----------------------------------------------------------------------
   * AUTO-DETECT: State Code from State (typed/selected via datalist)
   * ------------------------------------------------------------------- */
  const handleStateChange = (value) => {
    handleInvoiceChange("customerState", value);
    const code = getStateCode(value);
    if (code) handleInvoiceChange("customerStateCode", code);
  };

  /* -----------------------------------------------------------------------
   * CALCULATION PIPELINE (mirrors the Invoice page exactly)
   *
   * 1. Gross weight (g)           -> entered by user
   * 2. Gem weights (ct)           -> entered by user, one per gem type
   * 3. Total gem weight (ct -> g) -> converted using CARAT_TO_GRAM
   * 4. Net element weight (g)     -> gross weight − total gem weight (g)
   * 5. Element value              -> net element weight × element rate
   *                                   × karat value factor
   * 6. Gem values                 -> each gem's weight (ct) × its own
   *                                   rate (₹/ct), then summed
   * 7. Making/Labour value        -> labour rate (₹/g) × net element weight
   * 8. Taxable value              -> element value + gem value + labour value
   * 9. GST + rounding             -> intra-state (Maharashtra) = CGST+SGST,
   *                                   otherwise IGST
   * ------------------------------------------------------------------- */

  const karatLabel = goldType || "-";
  const purityFactor = GOLD_VALUE_FACTOR[goldType] ?? 1;

  const totalGemWeightCt =
    (Number(invoice.labGrownDiamondWeight) || 0) +
    (Number(invoice.naturalDiamondWeight) || 0) +
    (Number(invoice.preciousStoneWeight) || 0) +
    (Number(invoice.semiPreciousStoneWeight) || 0) +
    (Number(invoice.pearlWeight) || 0);

  const totalGemWeightGrams = totalGemWeightCt * CARAT_TO_GRAM;
  const netElementWeightGrams = Math.max(
    (Number(invoice.grossWeight) || 0) - totalGemWeightGrams,
    0,
  );

  const elementValue =
    netElementWeightGrams * (Number(invoice.goldRate) || 0) * purityFactor;
  const labGrownDiamondValue =
    (Number(invoice.labGrownDiamondWeight) || 0) *
    (Number(invoice.labGrownDiamondRate) || 0);
  const naturalDiamondValue =
    (Number(invoice.naturalDiamondWeight) || 0) *
    (Number(invoice.naturalDiamondRate) || 0);
  const preciousStoneValue =
    (Number(invoice.preciousStoneWeight) || 0) *
    (Number(invoice.preciousStoneRate) || 0);
  const semiPreciousStoneValue =
    (Number(invoice.semiPreciousStoneWeight) || 0) *
    (Number(invoice.semiPreciousStoneRate) || 0);
  const pearlValue =
    (Number(invoice.pearlWeight) || 0) * (Number(invoice.pearlRate) || 0);

  const gemstoneValueTotal =
    labGrownDiamondValue +
    naturalDiamondValue +
    preciousStoneValue +
    semiPreciousStoneValue +
    pearlValue;

  const makingLabourValue =
    (Number(invoice.makingLabour) || 0) * netElementWeightGrams;

  const taxableValue = elementValue + gemstoneValueTotal + makingLabourValue;

  const isIntraState =
    (invoice.customerState || "").trim().toLowerCase() === "maharashtra";
  const cgstRate = isIntraState ? 1.5 : 0;
  const sgstRate = isIntraState ? 1.5 : 0;
  const igstRate = isIntraState ? 0 : 3;
  const cgstAmount = (taxableValue * cgstRate) / 100;
  const sgstAmount = (taxableValue * sgstRate) / 100;
  const igstAmount = (taxableValue * igstRate) / 100;
  const invoiceTotalRaw = taxableValue + cgstAmount + sgstAmount + igstAmount;
  const invoiceTotalRounded = Math.round(invoiceTotalRaw);
  const roundOff = invoiceTotalRounded - invoiceTotalRaw;

  // Keep the read-only computed invoice fields in sync automatically,
  // so whatever the user submits already carries the right numbers —
  // no manual re-entry needed.
  useEffect(() => {
    setInvoice((prev) => ({
      ...prev,
      netGoldWt: netElementWeightGrams.toFixed(3),
      billRate: taxableValue.toFixed(2),
      billAfterTaxRate: invoiceTotalRounded.toFixed(2),
      labourRate: prev.makingLabour === "" ? "" : prev.makingLabour,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [netElementWeightGrams, taxableValue, invoiceTotalRounded]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const invoicePayload = Object.fromEntries(
        Object.entries(invoice).map(([key, val]) => {
          if (invoiceNumberFields.includes(key)) {
            return [key, val === "" ? 0 : Number(val)];
          }
          return [key, val];
        }),
      );

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/order/offline`,
        {
          customer: {
            name,
            phone,
            alternatePhone,
            panNumber,
            deliveryAddress,
            state: invoice.customerState, 
          },
          product: {
            productName,
            goldType,
            diamondType,
            gemStoneType,
            description,
          },
          assignedKarigar,
          advanceReceived: Number(advanceReceived),
          paymentStatus,
          expectedDeliveryDate,
          actualDeliveryDate,
          additionalNotes,
          totalAmount: Math.round(taxableValue),
          invoice: [invoicePayload],
          misslaneous: true,
        },
        {
          withCredentials: true,
        },
      );
      alert(res.data.message);
      navigate("/orders");
    } catch (err) {
      alert(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6">
      <form onSubmit={handleSubmit}>
        {/* Customer Details */}
        <fieldset className="fieldset bg-base-100 border border-base-300 rounded-box shadow-lg p-6 mb-6">
          <legend className="fieldset-legend text-2xl font-bold">
            Customer Details
          </legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormRow label="Customer Name *">
              <input
                type="text"
                className="input input-bordered w-full"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </FormRow>
            <FormRow label="Phone Number *">
              <input
                type="text"
                className="input input-bordered w-full"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onBlur={handlePhoneBlur}
                required
              />
            </FormRow>
            <FormRow label="Alternate Phone Number">
              <input
                type="text"
                className="input input-bordered w-full"
                value={alternatePhone}
                onChange={(e) => setalternatePhone(e.target.value)}
              />
            </FormRow>
            <FormRow label="PAN Number">
              <input
                type="text"
                className="input input-bordered w-full"
                value={panNumber}
                onChange={(e) => setPanNumber(e.target.value)}
              />
            </FormRow>
            <div className="col-span-1 md:col-span-2">
              <FormRow label="Delivery Address *">
                <textarea
                  className="textarea textarea-bordered w-full min-h-24"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  required
                />
              </FormRow>
            </div>
          </div>
        </fieldset>

        {/* Product Details */}
        <fieldset className="fieldset bg-base-100 border border-base-300 rounded-box shadow-lg p-6 mb-6">
          <legend className="fieldset-legend text-2xl font-bold">
            Product Details
          </legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormRow label="Element Type">
              <input
                type="text"
                className="input input-bordered w-full"
                value={invoice.element}
                onChange={(e) => handleInvoiceChange("element", e.target.value)}
              />
            </FormRow>
            <FormRow label="Karat">
              <select
                className="select select-bordered w-full"
                value={goldType}
                onChange={(e) => setGoldType(e.target.value)}
              >
                <option value="">Select</option>
                <option value="18K">18K</option>
                <option value="14K">14K</option>
                <option value="10K">10K</option>
                <option value="9K">9K</option>
              </select>
            </FormRow>
            <FormRow label="Product Description">
              <select
                className="select select-bordered w-full"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              >
                <option value="">Select</option>

                {/* Diamond */}
                <option value="CUT & POLISHED DIAMOND">
                  CUT &amp; POLISHED DIAMOND
                </option>
                <option value="CUT & POLISHED LAB GROWN DIAMOND">
                  CUT &amp; POLISHED LAB GROWN DIAMOND
                </option>
                <option value="ROUGH DIAMOND (UNWORKED OR SIMPLY SAWN INDUSTRIAL DIAMOND)">
                  ROUGH DIAMOND (UNWORKED OR SIMPLY SAWN INDUSTRIAL DIAMOND)
                </option>
                <option value="NON INDUSTRIAL ROUGH DIAMOND">
                  NON INDUSTRIAL ROUGH DIAMOND
                </option>
                <option value="LAB GROWN ROUGH DIAMOND">
                  LAB GROWN ROUGH DIAMOND
                </option>

                {/* Silver */}
                <option value="JEWELLERY WITH FILIGREE WORK">
                  JEWELLERY WITH FILIGREE WORK
                </option>
                <option value="PLAIN SILVER JEWELLERY">
                  PLAIN SILVER JEWELLERY
                </option>
                <option value="SILVER JEWELLERY STUDDED WITH PEARL">
                  SILVER JEWELLERY STUDDED WITH PEARL
                </option>
                <option value="SILVER JEWELLERY STUDDED WITH NATURAL DIAMOND">
                  SILVER JEWELLERY STUDDED WITH NATURAL DIAMOND
                </option>
                <option value="SILVER JEWELLERY STUDDED WITH LAB GROWN DIAMOND">
                  SILVER JEWELLERY STUDDED WITH LAB GROWN DIAMOND
                </option>
                <option value="SILVER JEWELLERY PARTS">
                  SILVER JEWELLERY PARTS
                </option>

                {/* Gold */}
                <option value="PLAIN GOLD JEWELLERY">
                  PLAIN GOLD JEWELLERY
                </option>
                <option value="GOLD JEWELLERY STUDDED WITH NATURAL DIAMOND">
                  GOLD JEWELLERY STUDDED WITH NATURAL DIAMOND
                </option>
                <option value="GOLD JEWELLERY STUDDED WITH PEARLS">
                  GOLD JEWELLERY STUDDED WITH PEARLS
                </option>
                <option value="GOLD JEWELLERY STUDDED WITH LAB GROWN DIAMOND">
                  GOLD JEWELLERY STUDDED WITH LAB GROWN DIAMOND
                </option>
                <option value="GOLD JEWELLERY STUDDED WITH PRECIOUS AND SEMI PRECIOUS STONES">
                  GOLD JEWELLERY STUDDED WITH PRECIOUS AND SEMI PRECIOUS STONES
                </option>
                <option value="OTHERS">OTHERS</option>

                {/* Platinum */}
                <option value="PLATINUM JEWELLERY PLAIN">
                  PLATINUM JEWELLERY PLAIN
                </option>
                <option value="PLATINUM JEWELLERY STUDDED WITH PEARLS">
                  PLATINUM JEWELLERY STUDDED WITH PEARLS
                </option>
                <option value="PLATINUM JEWELLERY STUDDED WITH NATURAL DIAMOND">
                  PLATINUM JEWELLERY STUDDED WITH NATURAL DIAMOND
                </option>
                <option value="PLATINUM JEWELLERY STUDDED WITH LAB GROWN DIAMOND">
                  PLATINUM JEWELLERY STUDDED WITH LAB GROWN DIAMOND
                </option>
                <option value="PARTS">PARTS</option>
                <option value="TANZANITE">TANZANITE</option>
                <option value="RUBY">RUBY</option>
                <option value="SAPPHIRE">SAPPHIRE</option>
                <option value="EMERALDS">EMERALDS</option>
                <option value="IMITATION JEWELLERY (IMITATION PEARL OR SYN STN)">
                  IMITATION JEWELLERY (IMITATION PEARL OR SYN STN)
                </option>
              </select>
            </FormRow>
            <FormRow label="Product Name *">
              <input
                type="text"
                className="input input-bordered w-full"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                required
              />
            </FormRow>
            <FormRow label="Diamond Type">
              <select
                className="select select-bordered w-full"
                value={diamondType}
                onChange={(e) => setDiamondType(e.target.value)}
              >
                <option value="">Select</option>
                <option value="Natural">Natural</option>
                <option value="Lab">Lab</option>
              </select>
            </FormRow>
            <FormRow label="GemStone Type">
              <select
                className="select select-bordered w-full"
                value={gemStoneType}
                onChange={(e) => setGemStoneType(e.target.value)}
              >
                <option value="">Select</option>
                <option value="Natural">Natural</option>
                <option value="Lab">Lab</option>
              </select>
            </FormRow>
          </div>
        </fieldset>

        {/* Order Details */}
        <fieldset className="fieldset bg-base-100 border border-base-300 rounded-box shadow-lg p-6 mb-6">
          <legend className="fieldset-legend text-2xl font-bold">
            Order Details
          </legend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormRow label="Assign Karigar">
              <select
                className="select select-bordered w-full"
                value={assignedKarigar}
                onChange={(e) => setAssignedKarigar(e.target.value)}
              >
                <option value="">Select Karigar</option>
                {karigarList.map((karigar) => (
                  <option key={karigar.karigarId} value={karigar.karigarId}>
                    {karigar.name} ({karigar.karigarId})
                  </option>
                ))}
              </select>
            </FormRow>
            <FormRow label="Advance Received">
              <input
                type="number"
                className="input input-bordered w-full"
                value={advanceReceived}
                onChange={(e) => setAdvanceReceived(e.target.value)}
              />
            </FormRow>
            <FormRow label="Payment Status">
              <select
                className="select select-bordered w-full"
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
              >
                <option value="">Select</option>
                <option value="Pending">Pending</option>
                <option value="Partial">Partial</option>
                <option value="Paid">Paid</option>
              </select>
            </FormRow>
            <FormRow label="Expected Delivery Date">
              <input
                type="date"
                className="input input-bordered w-full"
                value={expectedDeliveryDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
              />
            </FormRow>
            <FormRow label="Actual Delivery Date">
              <input
                type="date"
                className="input input-bordered w-full"
                value={actualDeliveryDate}
                onChange={(e) => setActualDeliveryDate(e.target.value)}
              />
            </FormRow>
            <div className="col-span-1 md:col-span-2">
              <FormRow label="Additional Notes">
                <textarea
                  className="textarea textarea-bordered w-full min-h-28"
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                />
              </FormRow>
            </div>
          </div>
        </fieldset>

        {/* Invoice Details */}
        <fieldset className="fieldset bg-base-100 border border-base-300 rounded-box shadow-lg p-6 mb-6">
          <legend className="fieldset-legend text-2xl font-bold">
            Invoice Details
          </legend>

          {/* Identifiers */}
          <h3 className="font-semibold text-lg mt-2 mb-3">General</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <FormRow label="Invoice Number">
              <input
                type="number"
                className="input input-bordered w-full"
                value={invoice.invoiceNumber}
                onChange={(e) =>
                  handleInvoiceChange("invoiceNumber", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Invoice Date">
              <input
                type="date"
                className="input input-bordered w-full"
                value={invoice.invoiceDate}
                onChange={(e) =>
                  handleInvoiceChange("invoiceDate", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Mode Of Transport">
              <input
                type="text"
                className="input input-bordered w-full"
                value={invoice.modeOfTransport}
                onChange={(e) =>
                  handleInvoiceChange("modeOfTransport", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Vehicle Number">
              <input
                type="text"
                className="input input-bordered w-full"
                value={invoice.vechicleNumber}
                onChange={(e) =>
                  handleInvoiceChange("vechicleNumber", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Place Of Supply">
              <input
                type="text"
                className="input input-bordered w-full"
                value={invoice.placeOfSupply}
                onChange={(e) =>
                  handleInvoiceChange("placeOfSupply", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Customer State">
              <input
                type="text"
                list="state-options"
                className="input input-bordered w-full"
                value={invoice.customerState}
                onChange={(e) => handleStateChange(e.target.value)}
                placeholder="Start typing e.g. Maharashtra"
              />
              <datalist id="state-options">
                {Object.keys(STATE_GST_CODES).map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </FormRow>
            <FormRow label="Customer State Code (auto)">
              <input
                type="text"
                className={readOnlyInputClass}
                value={invoice.customerStateCode}
                readOnly
              />
            </FormRow>
            <FormRow label="Customer GSTIN">
              <input
                type="text"
                className="input input-bordered w-full"
                value={invoice.customerGSTIN}
                onChange={(e) =>
                  handleInvoiceChange("customerGSTIN", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="HSN Code (auto)">
              <input
                type="text"
                className="input input-bordered w-full"
                value={invoice.hsnCode}
                onChange={(e) => handleInvoiceChange("hsnCode", e.target.value)}
                placeholder="Auto-filled from Product Description"
              />
            </FormRow>
            <FormRow label="Quantity">
              <input
                type="number"
                className="input input-bordered w-full"
                value={invoice.quantity}
                onChange={(e) =>
                  handleInvoiceChange("quantity", e.target.value)
                }
              />
            </FormRow>
          </div>

          {/* Calculation: Weights & Rates */}
          <h3 className="font-semibold text-lg mb-3">
            Weights & Rates (Net weight auto-calculates)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <FormRow label="Gross Weight (g) *">
              <input
                type="number"
                className="input input-bordered w-full"
                value={invoice.grossWeight}
                onChange={(e) =>
                  handleInvoiceChange("grossWeight", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Net Element Weight (g, auto)">
              <input
                type="text"
                className={readOnlyInputClass}
                value={invoice.netGoldWt}
                readOnly
              />
            </FormRow>
            <FormRow label="Lab Grown Diamond Weight (ct)">
              <input
                type="number"
                className="input input-bordered w-full"
                value={invoice.labGrownDiamondWeight}
                onChange={(e) =>
                  handleInvoiceChange("labGrownDiamondWeight", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Lab Grown Diamond Rate (₹/ct)">
              <input
                type="number"
                className="input input-bordered w-full"
                value={invoice.labGrownDiamondRate}
                onChange={(e) =>
                  handleInvoiceChange("labGrownDiamondRate", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Natural Diamond Weight (ct)">
              <input
                type="number"
                className="input input-bordered w-full"
                value={invoice.naturalDiamondWeight}
                onChange={(e) =>
                  handleInvoiceChange("naturalDiamondWeight", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Natural Diamond Rate (₹/ct)">
              <input
                type="number"
                className="input input-bordered w-full"
                value={invoice.naturalDiamondRate}
                onChange={(e) =>
                  handleInvoiceChange("naturalDiamondRate", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Precious Stone Weight (ct)">
              <input
                type="number"
                className="input input-bordered w-full"
                value={invoice.preciousStoneWeight}
                onChange={(e) =>
                  handleInvoiceChange("preciousStoneWeight", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Precious Stone Rate (₹/ct)">
              <input
                type="number"
                className="input input-bordered w-full"
                value={invoice.preciousStoneRate}
                onChange={(e) =>
                  handleInvoiceChange("preciousStoneRate", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Semi Precious Stone Weight (ct)">
              <input
                type="number"
                className="input input-bordered w-full"
                value={invoice.semiPreciousStoneWeight}
                onChange={(e) =>
                  handleInvoiceChange("semiPreciousStoneWeight", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Semi Precious Stone Rate (₹/ct)">
              <input
                type="number"
                className="input input-bordered w-full"
                value={invoice.semiPreciousStoneRate}
                onChange={(e) =>
                  handleInvoiceChange("semiPreciousStoneRate", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Pearl Weight (ct)">
              <input
                type="number"
                className="input input-bordered w-full"
                value={invoice.pearlWeight}
                onChange={(e) =>
                  handleInvoiceChange("pearlWeight", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Pearl Rate (₹/ct)">
              <input
                type="number"
                className="input input-bordered w-full"
                value={invoice.pearlRate}
                onChange={(e) =>
                  handleInvoiceChange("pearlRate", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Element Rate (₹/g)">
              <input
                type="number"
                className="input input-bordered w-full"
                value={invoice.goldRate}
                onChange={(e) =>
                  handleInvoiceChange("goldRate", e.target.value)
                }
              />
            </FormRow>
            <FormRow label="Making / Labour (₹/g)">
              <input
                type="number"
                className="input input-bordered w-full"
                value={invoice.makingLabour}
                onChange={(e) =>
                  handleInvoiceChange("makingLabour", e.target.value)
                }
              />
            </FormRow>
          </div>

          {/* Auto-calculated Summary */}
          <h3 className="font-semibold text-lg mb-3">
            Summary (auto-calculated)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-2">
            <FormRow label="Taxable Value (₹)">
              <input
                type="text"
                className={readOnlyInputClass}
                value={taxableValue.toFixed(2)}
                readOnly
              />
            </FormRow>
            <FormRow
              label={
                isIntraState
                  ? `CGST + SGST (${cgstRate}% + ${sgstRate}%)`
                  : `IGST (${igstRate}%)`
              }
            >
              <input
                type="text"
                className={readOnlyInputClass}
                value={
                  isIntraState
                    ? (cgstAmount + sgstAmount).toFixed(2)
                    : igstAmount.toFixed(2)
                }
                readOnly
              />
            </FormRow>
            <FormRow label="Round Off (₹)">
              <input
                type="text"
                className={readOnlyInputClass}
                value={roundOff.toFixed(2)}
                readOnly
              />
            </FormRow>
            <FormRow label="Invoice Total (₹, auto)">
              <input
                type="text"
                className={`${readOnlyInputClass} font-semibold`}
                value={invoice.billAfterTaxRate}
                readOnly
              />
            </FormRow>
          </div>
          <p className="text-xs text-base-content/60">
            Karat: <span className="font-medium">{karatLabel}</span> · GST is
            calculated as intra-state (CGST+SGST) only when Customer State is
            "Maharashtra", otherwise IGST is applied — same rule used on the
            Invoice page.
          </p>
        </fieldset>

        <div className="flex justify-end">
          <button
            type="submit"
            className="btn btn-primary px-10"
            disabled={loading}
          >
            {loading ? (
              <span className="loading loading-spinner"></span>
            ) : (
              "Create Order"
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddMisslaneousOrder;
