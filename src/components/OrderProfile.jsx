import axios from "axios";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";

const OrderProfile = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [phone, setPhone] = useState("");
  const [alternatePhone, setAlternatePhone] = useState("");
  const [panNumber, setPanNumber] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [customerMessage, setCustomerMessage] = useState("");
  const [productName, setProductName] = useState("");
  const [length, setLength] = useState("");
  const [size, setSize] = useState("");
  const [goldType, setGoldType] = useState("");
  const [diamondType, setDiamondType] = useState("");
  const [productMessage, setProductMessage] = useState("");
  const [karigarData, setKarigarData] = useState(null);
  const [karigarList, setKarigarList] = useState([]);
  const [selectedKarigar, setSelectedKarigar] = useState("");
  const [karigarMessage, setKarigarMessage] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [advanceReceived, setAdvanceReceived] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState("");
  const [actualDeliveryDate, setActualDeliveryDate] = useState("");
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [otherMessage, setOtherMessage] = useState("");
  const [timeline, setTimeline] = useState([]);
  const [description, setDescription] = useState("");
  const [goldColour, setGoldColour] = useState("");
  const [gemStoneType, setGemStoneType] = useState("");
  const [state, setState] = useState("");

  const fetchKarigarData = async (karigarId) => {
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/karigar/${karigarId}`,
        {
          withCredentials: true,
        },
      );
      setKarigarData(res.data.karigar);
    } catch (err) {
      console.log(err);
    }
  };

  const fetchKarigarList = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/karigar`, {
        withCredentials: true,
      });

      setKarigarList(res.data.karigars);
    } catch (err) {
      console.log(err);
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
      const orderData = res.data.order;
      setOrder(orderData);
      setPhone(orderData.customer?.phone || "");
      setAlternatePhone(orderData.customer?.alternatePhone || "");
      setPanNumber(orderData.customer?.panNumber || "");
      setDeliveryAddress(orderData.customer?.deliveryAddress || "");
      setState(orderData.customer?.state || "");
      setProductName(orderData.product?.productName || "");
      setLength(orderData.product?.length || "");
      setSize(orderData.product?.size || "");
      setGoldType(orderData.product?.goldType || "");
      setDiamondType(orderData.product?.diamondType || "");
      setTotalAmount(orderData.totalAmount || "");
      setAdvanceReceived(orderData.advanceReceived || "");
      setPaymentStatus(orderData.paymentStatus || "");
      setAdditionalNotes(orderData.additionalNotes || "");
      setDescription(orderData.product?.description || "");
      setGoldColour(orderData.product?.goldColour || "");
      setGemStoneType(orderData.product?.gemStoneType || "");
      setExpectedDeliveryDate(
        orderData.expectedDeliveryDate
          ? orderData.expectedDeliveryDate.split("T")[0]
          : "",
      );
      setActualDeliveryDate(
        orderData.actualDeliveryDate
          ? orderData.actualDeliveryDate.split("T")[0]
          : "",
      );
      setTimeline(orderData.timeline || []);
      if (orderData.assignedKarigar) {
        setSelectedKarigar(orderData.assignedKarigar);
        fetchKarigarData(orderData.assignedKarigar);
      }
      fetchKarigarList();
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, []);

  const handleCustomerUpdate = async () => {
    try {
      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/order/${orderId}`,
        {
          customer: {
            ...order.customer,
            phone,
            alternatePhone,
            panNumber,
            deliveryAddress,
            state,
          },
        },
        {
          withCredentials: true,
        },
      );
      setOrder(res.data.order);
      setPhone(res.data.order.customer.phone);
      setAlternatePhone(res.data.order.customer.alternatePhone);
      setPanNumber(res.data.order.customer.panNumber);
      setDeliveryAddress(res.data.order.customer.deliveryAddress);
      setState(res.data.order.customer.state || "");
      setCustomerMessage(res.data.message);
      setTimeout(() => {
        setCustomerMessage("");
      }, 2500);
    } catch (err) {
      console.log(err);
      setCustomerMessage(err.response?.data?.message || "Something went wrong");
    }
  };

  const handleProductUpdate = async () => {
    try {
      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/order/${orderId}`,
        {
          product: {
            ...order.product,
            productName,
            length,
            size,
            goldType,
            diamondType,
            goldColour,
            description,
            gemStoneType,
          },
        },
        {
          withCredentials: true,
        },
      );
      setOrder(res.data.order);
      setProductName(res.data.order.product.productName);
      setLength(res.data.order.product.length);
      setSize(res.data.order.product.size);
      setGoldType(res.data.order.product.goldType);
      setDiamondType(res.data.order.product.diamondType);
      setProductMessage(res.data.message);
      setDescription(res.data.order.product.description);
      setGoldColour(res.data.order.product.goldColour);
      setGemStoneType(res.data.order.product.gemStoneType);
      setTimeout(() => {
        setProductMessage("");
      }, 2500);
    } catch (err) {
      console.log(err);
      setProductMessage(err.response?.data?.message || "Something went wrong");
    }
  };

  const handleKarigarChange = (e) => {
    const id = e.target.value;

    setSelectedKarigar(id);

    if (id) {
      fetchKarigarData(id);
    } else {
      setKarigarData(null);
    }
  };

  const handleKarigarUpdate = async () => {
    try {
      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/order/${orderId}`,
        {
          assignedKarigar: selectedKarigar,
        },
        {
          withCredentials: true,
        },
      );

      setOrder(res.data.order);

      if (selectedKarigar) {
        fetchKarigarData(selectedKarigar);
      }

      setKarigarMessage(res.data.message);

      setTimeout(() => {
        setKarigarMessage("");
      }, 2500);
    } catch (err) {
      console.log(err);

      setKarigarMessage(err.response?.data?.message || "Something went wrong");
    }
  };

  const handleOtherUpdate = async () => {
    try {
      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/order/${orderId}`,
        {
          totalAmount,
          advanceReceived,
          paymentStatus,
          expectedDeliveryDate,
          actualDeliveryDate,
          additionalNotes,
        },
        {
          withCredentials: true,
        },
      );
      setOrder(res.data.order);
      setTotalAmount(res.data.order.totalAmount);
      setAdvanceReceived(res.data.order.advanceReceived);
      setPaymentStatus(res.data.order.paymentStatus);
      setExpectedDeliveryDate(
        res.data.order.expectedDeliveryDate
          ? res.data.order.expectedDeliveryDate.split("T")[0]
          : "",
      );
      setActualDeliveryDate(
        res.data.order.actualDeliveryDate
          ? res.data.order.actualDeliveryDate.split("T")[0]
          : "",
      );
      setOtherMessage(res.data.message);
      setTimeout(() => {
        setOtherMessage("");
      }, 2500);
    } catch (err) {
      console.log(err);
      setOtherMessage(err.response?.data?.message || "Something went wrong");
    }
  };

  const handleTimelineChange = (stageCode, field, value) => {
    setTimeline((prev) =>
      prev.map((stage) =>
        stage.stageCode === stageCode
          ? {
              ...stage,
              [field]: value,
            }
          : stage,
      ),
    );
  };

  const handleTimelineUpdate = async (stage) => {
    try {
      const res = await axios.patch(
        `${import.meta.env.VITE_API_URL}/order/${orderId}/timeline/${stage.stageCode}`,
        {
          status: stage.status,
          startDate: stage.startDate || null,
          completedDate: stage.completedDate || null,
          remarks: stage.remarks,
        },
        {
          withCredentials: true,
        },
      );
      setTimeline((prev) =>
        prev.map((s) =>
          s.stageCode === stage.stageCode
            ? {
                ...s,
                ...res.data.stage,
              }
            : s,
        ),
      );
      alert(res.data.message);
    } catch (err) {
      alert(err.response?.data?.message || "Something went wrong");
    }
  };

  if (!order) {
    return (
      <div className="flex justify-center items-center h-screen">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-200 p-6">
      {/* Header */}
      <div className="card bg-base-100 shadow-lg mb-6">
        <div className="card-body">
          <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold">{order.orderId}</h1>
              <div className="flex flex-wrap gap-3 mt-2 text-sm">
                <div className="badge badge-outline">{order.orderSource}</div>
              </div>
              <p className="text-sm text-gray-500 mt-3">
                Created :{" "}
                {order.createdAt
                  ? new Date(order.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })
                  : "-"}
              </p>
            </div>
          </div>
        </div>
      </div>
      {/* Cards */}
      <div className="space-y-6">
        {/* Customer */}
        <fieldset className="fieldset bg-base-100 border border-base-300 rounded-box w-full shadow-lg p-6">
          <legend className="fieldset-legend text-2xl font-bold">
            Customer Details
          </legend>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            <div>
              <label className="label">Customer Name</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={order.customer?.name || ""}
                disabled
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Alternate Phone</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={alternatePhone}
                onChange={(e) => setAlternatePhone(e.target.value)}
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
            <div>
              <label className="label">Delivery Address</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 mt-6">
            {customerMessage ? (
              <div
                className={`alert ${
                  customerMessage.toLowerCase().includes("success")
                    ? "alert-success"
                    : "alert-error"
                } flex-1`}
              >
                <span>{customerMessage}</span>
              </div>
            ) : (
              <div />
            )}
            <button className="btn btn-primary" onClick={handleCustomerUpdate}>
              Update Customer Details
            </button>
          </div>
        </fieldset>
        {/* Product */}
        <fieldset className="fieldset bg-base-100 border border-base-300 rounded-box w-full shadow-lg p-6">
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
            </div>
            <div>
              <label className="label">Product Name</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={productName || ""}
                onChange={(e) => setProductName(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Length</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={length || ""}
                onChange={(e) => setLength(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Size</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={size || ""}
                onChange={(e) => setSize(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Gold Purity</label>
              <select
                className="select select-bordered w-full"
                value={goldType}
                onChange={(e) => setGoldType(e.target.value)}
              >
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
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 mt-6">
            {productMessage ? (
              <div
                className={`alert ${
                  productMessage.toLowerCase().includes("success")
                    ? "alert-success"
                    : "alert-error"
                } flex-1`}
              >
                <span>{productMessage}</span>
              </div>
            ) : (
              <div />
            )}
            <button className="btn btn-primary" onClick={handleProductUpdate}>
              Update Product Details
            </button>
          </div>
        </fieldset>
        {/* Karigar */}
        <fieldset className="fieldset bg-base-100 border border-base-300 rounded-box w-full shadow-lg p-6">
          <legend className="fieldset-legend text-2xl font-bold">
            Karigar Details
          </legend>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            <div>
              <label className="label">Assigned Karigar</label>
              <select
                className="select select-bordered w-full"
                value={selectedKarigar}
                onChange={handleKarigarChange}
              >
                <option value="">Select Karigar</option>
                {karigarList.map((karigar) => (
                  <option key={karigar.karigarId} value={karigar.karigarId}>
                    {karigar.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Karigar ID</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={karigarData?.karigarId || "-"}
                disabled
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={karigarData?.phone || "-"}
                disabled
              />
            </div>
            <div>
              <label className="label">Status</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={karigarData?.isActive ? "Active" : "Inactive"}
                disabled
              />
            </div>
          </div>
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 mt-6">
            {karigarMessage ? (
              <div
                className={`alert ${
                  karigarMessage.toLowerCase().includes("success")
                    ? "alert-success"
                    : "alert-error"
                } flex-1`}
              >
                <span>{karigarMessage}</span>
              </div>
            ) : (
              <div />
            )}
            <button className="btn btn-primary" onClick={handleKarigarUpdate}>
              Update Karigar Details
            </button>
          </div>
        </fieldset>
        {/* OtherDetails */}
        <fieldset className="fieldset bg-base-100 border border-base-300 rounded-box w-full shadow-lg p-6">
          <legend className="fieldset-legend text-2xl font-bold">
            Other Details
          </legend>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            <div>
              <label className="label">Total Amount</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={totalAmount || ""}
                onChange={(e) => setTotalAmount(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Advance Received</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={advanceReceived || ""}
                onChange={(e) => setAdvanceReceived(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Remaining Amount</label>
              <input
                type="text"
                className="input input-bordered w-full"
                value={totalAmount - advanceReceived || ""}
                disabled
              />
            </div>
            <div>
              <label className="label">Payment Status</label>
              <select
                className="select select-bordered w-full"
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
              >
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
                value={expectedDeliveryDate || ""}
                onChange={(e) => setExpectedDeliveryDate(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Actual Delivery Date</label>
              <input
                type="date"
                className="input input-bordered w-full"
                value={actualDeliveryDate || ""}
                onChange={(e) => setActualDeliveryDate(e.target.value)}
              />
            </div>
            <div className="col-span-1 md:col-span-2 xl:col-span-3">
              <label className="label">
                <span className="label-text font-medium">Additional Notes</span>
              </label>
              <textarea
                className="textarea textarea-bordered w-full min-h-32 md:min-h-40 resize-y"
                placeholder="Enter additional notes..."
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 mt-6">
            {otherMessage ? (
              <div
                className={`alert ${
                  otherMessage.toLowerCase().includes("success")
                    ? "alert-success"
                    : "alert-error"
                } flex-1`}
              >
                <span>{otherMessage}</span>
              </div>
            ) : (
              <div />
            )}
            <button className="btn btn-primary" onClick={handleOtherUpdate}>
              Update Details
            </button>
          </div>
        </fieldset>
        {/*Timeline*/}
        <div className="mb-8">
          <ul className="steps steps-vertical lg:steps-horizontal w-full">
            {timeline.map((stage) => (
              <li
                key={stage.stageCode}
                className={`step ${
                  stage.status === "Completed"
                    ? "step-primary"
                    : stage.status === "In Progress"
                      ? "step-warning"
                      : ""
                }`}
              >
                <div className="flex flex-col items-center text-center">
                  <span className="font-semibold text-sm">
                    {stage.stageName}
                  </span>
                  <span className="text-xs text-gray-500 mt-1">
                    {stage.status}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <fieldset className="fieldset bg-base-100 border border-base-300 rounded-box w-full shadow-lg p-6">
          <legend className="fieldset-legend text-2xl font-bold">
            Timeline
          </legend>
          <div className="space-y-5">
            {timeline.map((stage) => (
              <div
                key={stage.stageCode}
                className="border rounded-xl p-5 bg-base-100"
              >
                <h2 className="text-lg font-semibold">{stage.stageName}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 mt-4">
                  <div>
                    <label className="label">Status</label>
                    <select
                      className="select select-bordered w-full"
                      value={stage.status}
                      onChange={(e) =>
                        handleTimelineChange(
                          stage.stageCode,
                          "status",
                          e.target.value,
                        )
                      }
                    >
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Completed">Completed</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Estimated Days</label>
                    <input
                      type="text"
                      className="input input-bordered w-full"
                      value={stage.estimatedDays}
                      disabled
                    />
                  </div>
                  <div>
                    <label className="label">Start Date</label>
                    <input
                      type="date"
                      className="input input-bordered w-full"
                      value={
                        stage.startDate ? stage.startDate.split("T")[0] : ""
                      }
                      onChange={(e) =>
                        handleTimelineChange(
                          stage.stageCode,
                          "startDate",
                          e.target.value,
                        )
                      }
                    />
                  </div>
                  <div>
                    <label className="label">Completed Date</label>
                    <input
                      type="date"
                      className="input input-bordered w-full"
                      value={
                        stage.completedDate
                          ? stage.completedDate.split("T")[0]
                          : ""
                      }
                      onChange={(e) =>
                        handleTimelineChange(
                          stage.stageCode,
                          "completedDate",
                          e.target.value,
                        )
                      }
                    />
                  </div>
                  <div className="md:col-span-2 xl:col-span-3">
                    <label className="label">Remarks</label>
                    <textarea
                      className="textarea textarea-bordered w-full"
                      value={stage.remarks || ""}
                      onChange={(e) =>
                        handleTimelineChange(
                          stage.stageCode,
                          "remarks",
                          e.target.value,
                        )
                      }
                    />
                  </div>
                  <div>
                    <button
                      className="btn btn-primary"
                      onClick={() => handleTimelineUpdate(stage)}
                    >
                      Update
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  );
};

export default OrderProfile;
