import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const OrderAdd = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [karigarList, setKarigarList] = useState([]);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [alternatePhone, setalternatePhone] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [productName, setProductName] = useState("");
  const [length, setLength] = useState("");
  const [size, setSize] = useState("");
  const [goldType, setGoldType] = useState("");
  const [diamondType, setDiamondType] = useState("");
  const [assignedKarigar, setAssignedKarigar] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [advanceReceived, setAdvanceReceived] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState("");
  const [actualDeliveryDate, setActualDeliveryDate] = useState("");
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [goldColour, setGoldColour] = useState("");
  const [gemStoneType, setGemStoneType] = useState("");
  const [description, setDescription] = useState("");
  const [state, setState] = useState("");
  const [phoneLookupDone, setPhoneLookupDone] = useState(false);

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
        setState(c.state || "");
      }
    } catch (err) {
      console.log(err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/order/offline`,
        {
          customer: {
            name,
            phone,
            alternatePhone,
            panNumber,
            deliveryAddress,
            state,
          },
          product: {
            productName,
            length,
            size,
            goldType,
            diamondType,
            goldColour,
            gemStoneType,
            description,
          },
          assignedKarigar,
          totalAmount: Number(totalAmount),
          advanceReceived: Number(advanceReceived),
          expectedDeliveryDate,
          actualDeliveryDate,
          additionalNotes,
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
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            <div>
              <label className="label">Customer Name *</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Phone Number *</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onBlur={handlePhoneBlur}
                required
              />
            </div>

            <div>
              <label className="label">Alternate Phone Number </label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={alternatePhone}
                onChange={(e) => setalternatePhone(e.target.value)}
              />
            </div>
            <div>
              <label className="label">PAN Number</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={panNumber}
                onChange={(e) => setPanNumber(e.target.value)}
              />
            </div>
            <div>
              <label className="label">State</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={state}
                onChange={(e) => setState(e.target.value)}
              />
            </div>
            <div className="col-span-1 md:col-span-2 xl:col-span-3">
              <label className="label">Delivery Address *</label>
              <textarea
                className="textarea textarea-bordered w-full min-h-28"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                required
              />
            </div>
          </div>
        </fieldset>
        {/* Product Details */}
        <fieldset className="fieldset bg-base-100 border border-base-300 rounded-box shadow-lg p-6 mb-6">
          <legend className="fieldset-legend text-2xl font-bold">
            Product Details
          </legend>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            <div>
              <label className="label">Product Description</label>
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
                <option value="Synthetic Cut & Polished Stone">
                  Synthetic Cut & Polished Stone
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
                <option value="SEMI PRECIOUS STONES">
                  SEMI PRECIOUS STONES
                </option>
                <option value="IMITATION JEWELLERY (IMITATION PEARL OR SYN STN)">
                  IMITATION JEWELLERY (IMITATION PEARL OR SYN STN)
                </option>
                <option value="LABOUR">LABOUR</option>
              </select>
            </div>
            <div>
              <label className="label">Product Name *</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Length</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={length}
                onChange={(e) => setLength(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Size</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={size}
                onChange={(e) => setSize(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Gold Type</label>
              <select
                className="select select-bordered w-full"
                value={goldType}
                onChange={(e) => setGoldType(e.target.value)}
              >
                <option value="">Select</option>
                <option value="14K">14K</option>
                <option value="18K">18K</option>
                <option value="10K">10K</option>
                <option value="9K">9K</option>
              </select>
            </div>
            <div>
              <label className="label">Gold Colour</label>
              <select
                className="select select-bordered w-full"
                value={goldColour}
                onChange={(e) => setGoldColour(e.target.value)}
              >
                <option value="">Select</option>
                <option value="Yellow">Yellow</option>
                <option value="White">White</option>
                <option value="RoseGold">Rose</option>
              </select>
            </div>
            <div>
              <label className="label">Diamond Type</label>
              <select
                className="select select-bordered w-full"
                value={diamondType}
                onChange={(e) => setDiamondType(e.target.value)}
              >
                <option value="">Select</option>
                <option value="Natural">Natural</option>
                <option value="Lab">Lab</option>
              </select>
            </div>
            <div>
              <label className="label">GemStone Type</label>
              <select
                className="select select-bordered w-full"
                value={gemStoneType}
                onChange={(e) => setGemStoneType(e.target.value)}
              >
                <option value="">Select</option>
                <option value="Natural">Natural</option>
                <option value="Lab">Lab</option>
              </select>
            </div>
          </div>
        </fieldset>
        {/* Order Details */}
        <fieldset className="fieldset bg-base-100 border border-base-300 rounded-box shadow-lg p-6 mb-6">
          <legend className="fieldset-legend text-2xl font-bold">
            Order Details
          </legend>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            <div>
              <label className="label">Assign Karigar</label>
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
            </div>
            <div>
              <label className="label">Total Amount *</label>
              <input
                type="number"
                className="input input-bordered w-full"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Advance Received</label>
              <input
                type="number"
                className="input input-bordered w-full"
                value={advanceReceived}
                onChange={(e) => setAdvanceReceived(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Payment Status</label>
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
            </div>
            <div>
              <label className="label">Expected Delivery Date</label>
              <input
                type="date"
                className="input input-bordered w-full"
                value={expectedDeliveryDate}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Actual Delivery Date</label>
              <input
                type="date"
                className="input input-bordered w-full"
                value={actualDeliveryDate}
                onChange={(e) => setActualDeliveryDate(e.target.value)}
              />
            </div>
            <div className="col-span-1 md:col-span-2 xl:col-span-3">
              <label className="label">Additional Notes</label>
              <textarea
                className="textarea textarea-bordered w-full min-h-32"
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
              />
            </div>
          </div>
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

export default OrderAdd;
