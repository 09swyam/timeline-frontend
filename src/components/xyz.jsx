import axios from "axios";
import { useEffect, useState } from "react";
import * as XLSX from "xlsx";

const InventoryDisplay = () => {
  const currentYear = new Date().getFullYear();
  const [inventorylist, setInventorylist] = useState([]);

  // Financial year starts from 1 April
  const currentFinancialYear =
    new Date().getMonth() >= 3 ? currentYear : currentYear - 1;

  const [financialYear, setFinancialYear] = useState(currentFinancialYear);

  const [search, setSearch] = useState("");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [labourBill, setLabourBill] = useState("");
  const [labourStatus, setLabourStatus] = useState("");

  // Current financial year + previous 9 years
  const financialYears = Array.from(
    { length: 10 },
    (_, index) => currentFinancialYear - index,
  );

  // Format Financial Year
  const formatFinancialYear = (year) => {
    return `${year}-${String(year + 1).slice(-2)}`;
  };

  // Fetch Inventory
  const fetchInventory = async () => {
    try {
      setLoading(true);

      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/inventory/orders`,
        {
          params: {
            financialYear,
            search,
          },
          withCredentials: true,
        },
      );

      setOrders(res.data.orders || []);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  const getInventoryItems = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL}/inventory`, {
        withCredentials: true,
      });
      setInventorylist(res.data.inventoryItems);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch when financial year changes
  useEffect(() => {
    fetchInventory();
    getInventoryItems();
  }, [financialYear]);

  // Format Date
  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  // Format Weight
  const formatWeight = (value) => {
    if (value === undefined || value === null || value === "") {
      return "-";
    }

    const number = Number(value);

    if (Number.isNaN(number)) {
      return "-";
    }

    return number.toFixed(3);
  };

  // Get numeric weight for totals
  const getWeightValue = (value) => {
    if (value === undefined || value === null || value === "") {
      return 0;
    }

    const number = Number(value);

    return Number.isNaN(number) ? 0 : number;
  };

  // Format Amount
  const formatAmount = (value) => {
    const number = Number(value || 0);

    return `₹${number.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // Sort orders by invoice number (ascending). Orders without a valid
  // invoice number fall back to 0 so they sort to the front rather than
  // breaking the sort.
  const sortedOrders = [...orders].sort((a, b) => {
    const invA = Number(a.invoice?.[0]?.invoiceNumber) || 0;
    const invB = Number(b.invoice?.[0]?.invoiceNumber) || 0;
    return invA - invB;
  });

  // Calculate totals
  const totals = sortedOrders.reduce(
    (total, order) => {
      const invoice = order.invoice?.[0] || {};

      total.grossWeight += getWeightValue(invoice.grossWeight);

      total.gold18K += getWeightValue(invoice.goldWeight18K);

      total.gold14K += getWeightValue(invoice.goldWeight14K);
      total.gold10K += getWeightValue(invoice.goldWeight10K);
      total.gold9K += getWeightValue(invoice.goldWeight9K);

      total.labGrownDiamond += getWeightValue(invoice.labGrownDiamondWeight);

      total.naturalDiamond += getWeightValue(invoice.naturalDiamondWeight);

      total.preciousStone += getWeightValue(invoice.preciousStoneWeight);

      total.semiPreciousStone += getWeightValue(
        invoice.semiPreciousStoneWeight,
      );

      total.pearl += getWeightValue(invoice.pearlWeight);

      total.amount += Number(order.totalAmount || 0);

      return total;
    },
    {
      grossWeight: 0,
      gold18K: 0,
      gold14K: 0,
      gold10K: 0,
      gold9K: 0,
      labGrownDiamond: 0,
      naturalDiamond: 0,
      preciousStone: 0,
      semiPreciousStone: 0,
      pearl: 0,
      amount: 0,
    },
  );

  const getItemWeight = (itemName) => {
    const item = inventorylist.find(
      (item) => item.itemName.toLowerCase() === itemName.toLowerCase(),
    );

    if (!item) return 0;

    return (
      item.purchaseDetails?.reduce(
        (total, purchase) => total + Number(purchase.quantity || 0),
        0,
      ) || 0
    );
  };

  // ---------- EXCEL DOWNLOAD ----------
  const round3 = (n) => Math.round((Number(n) || 0) * 1000) / 1000;
  const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

  const pureGold = (g18, g14, g10, g9) =>
    (g18 || 0) * (76 / 99.5) +
    (g14 || 0) * (58.5 / 99.5) +
    (g10 || 0) * (41.7 / 99.5) +
    (g9 || 0) * (38 / 99.5);

  const handleDownloadExcel = () => {
    if (sortedOrders.length === 0) {
      alert("No data to download");
      return;
    }

    const headers = [
      "Invoice No.",
      "Date",
      "Customer",
      "PAN No.",
      "GSTIN",
      "Address",
      "Place Of Supply",
      "State Code",
      "Description",
      "HSN",
      "Q",
      "K",
      "Gross Wt",
      "Element Net Wt (Misslaneous)",
      "Gold (99.50)",
      "Gold 18K",
      "Gold 14K",
      "Gold 10K",
      "Gold 9K",
      "Lab Grown Diamonds",
      "Natural Diamonds",
      "Precious Gemstones",
      "Semi-Precious Gemstones",
      "Pearl",
      "Rate",
      "Amount",
    ];

    const rows = sortedOrders.map((order) => {
      const inv = order.invoice?.[0] || {};
      const misc = order.misslaneous;

      return [
        inv.invoiceNumber ?? "",
        formatDate(inv.invoiceDate),
        order.customer?.name || "",
        order.customer?.panNumber || "",
        inv.customerGSTIN || "Unregistered",
        order.customer?.deliveryAddress || "",
        inv.customerState || "",
        inv.customerStateCode || "",
        `${order.product?.description || ""} ( ${order.product?.productName || ""} )`,
        inv.hsnCode || "",
        inv.quantity ?? "",
        !misc ? order.product?.goldType || "" : "",
        round3(inv.grossWeight),
        misc ? `${inv.element || ""} (${inv.netGoldWt ?? ""})` : "",
        !misc
          ? round3(
              pureGold(
                inv.goldWeight18K,
                inv.goldWeight14K,
                inv.goldWeight10K,
                inv.goldWeight9K,
              ),
            )
          : "",
        !misc ? round3(inv.goldWeight18K) : "",
        !misc ? round3(inv.goldWeight14K) : "",
        !misc ? round3(inv.goldWeight10K) : "",
        !misc ? round3(inv.goldWeight9K) : "",
        round3(inv.labGrownDiamondWeight),
        round3(inv.naturalDiamondWeight),
        round3(inv.preciousStoneWeight),
        round3(inv.semiPreciousStoneWeight),
        round3(inv.pearlWeight),
        round2(order.totalAmount),
        round2(order.totalAmount * 1.03),
      ];
    });

    const totalPure = pureGold(
      totals.gold18K,
      totals.gold14K,
      totals.gold10K,
      totals.gold9K,
    );
    const blanks = (n) => Array(n).fill("");

    const totalRow = [
      "TOTAL",
      ...blanks(11),
      round3(totals.grossWeight),
      "",
      round3(totalPure),
      round3(totals.gold18K),
      round3(totals.gold14K),
      round3(totals.gold10K),
      round3(totals.gold9K),
      round3(totals.labGrownDiamond),
      round3(totals.naturalDiamond),
      round3(totals.preciousStone),
      round3(totals.semiPreciousStone),
      round3(totals.pearl),
      round2(totals.amount),
      round2(totals.amount * 1.03),
    ];

    const currentRow = [
      "CURRENT INVENTORY",
      ...blanks(13),
      round3(getItemWeight("Gold 99.50")),
      ...blanks(4),
      round3(getItemWeight("Lab Grown Diamonds")),
      round3(getItemWeight("Natural Diamonds")),
      round3(getItemWeight("Precious Gemstones")),
      round3(getItemWeight("Semi-Precious Gemstones")),
      round3(getItemWeight("Pearl")),
      "",
      "",
    ];

    const leftRow = [
      "INVENTORY LEFT",
      ...blanks(13),
      round3(getItemWeight("Gold 99.50") - totalPure),
      ...blanks(4),
      round3(getItemWeight("Lab Grown Diamonds") - totals.labGrownDiamond),
      round3(getItemWeight("Natural Diamonds") - totals.naturalDiamond),
      round3(getItemWeight("Precious Gemstones") - totals.preciousStone),
      round3(
        getItemWeight("Semi-Precious Gemstones") - totals.semiPreciousStone,
      ),
      round3(getItemWeight("Pearl") - totals.pearl),
      "",
      "",
    ];

    const sheet = XLSX.utils.aoa_to_sheet([
      headers,
      ...rows,
      totalRow,
      currentRow,
      leftRow,
    ]);

    // column widths
    sheet["!cols"] = headers.map((h, i) => ({
      wch: [2, 5, 8].includes(i) ? 30 : Math.max(12, h.length + 2),
    }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, sheet, "Inventory");
    XLSX.writeFile(wb, `Inventory_${formatFinancialYear(financialYear)}.xlsx`);
  };

  // Clear Search
  const handleClearSearch = () => {
    setSearch("");

    // Fetch all orders after clearing search
    setTimeout(() => {
      fetchInventory();
    }, 0);
  };

  // Shared classes for header cells: broader, wraps to a max of ~3 lines
  const thClass =
    "border border-gray-300 px-2 py-3 align-middle text-center font-semibold leading-snug whitespace-normal break-words";

  // Shared classes for body cells: broader, wraps instead of forcing one line
  const tdClass =
    "border border-gray-300 px-2 py-2 align-middle text-center leading-snug whitespace-normal break-words";

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3 mb-4">
        <div>
          <h1 className="text-xl font-bold">Inventory</h1>

          <p className="text-xs text-gray-500">Completed Orders</p>
        </div>

        {/* FINANCIAL YEAR */}
        <div className="flex items-center gap-2">
          <label className="text-sm font-semibold">Financial Year:</label>

          <select
            value={financialYear}
            onChange={(e) => setFinancialYear(Number(e.target.value))}
            className="select select-bordered select-sm"
          >
            {financialYears.map((year) => (
              <option key={year} value={year}>
                {formatFinancialYear(year)}
              </option>
            ))}
          </select>
        <button
          onClick={handleDownloadExcel}
          disabled={loading || sortedOrders.length === 0}
          className="btn btn-success btn-sm"
        >
          Download Excel
        </button>
        </div>

      </div>

      {/* SEARCH */}
      {/* <div className="bg-white rounded-lg shadow-sm p-3 mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            placeholder="Search customer name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                fetchInventory();
              }
            }}
            className="input input-bordered input-sm w-64"
          />

          <button onClick={fetchInventory} className="btn btn-primary btn-sm">
            Search
          </button>

          <button
            onClick={handleClearSearch}
            className="btn btn-outline btn-sm"
          >
            Clear
          </button>
        </div>
      </div> */}

      {/* SUMMARY */}
      <div className="bg-white rounded-lg shadow-sm p-3 mb-4">
        <div className="flex flex-wrap gap-8 text-sm">
          <div>
            <span className="text-gray-500">Financial Year:</span>{" "}
            <span className="font-semibold">
              {formatFinancialYear(financialYear)}
            </span>
          </div>

          <div>
            <span className="text-gray-500">Completed Orders:</span>{" "}
            <span className="font-semibold">{sortedOrders.length}</span>
          </div>
        </div>
      </div>

      {/* LOADING */}
      {loading ? (
        <div className="flex justify-center items-center py-16">
          <span className="loading loading-spinner loading-md"></span>
        </div>
      ) : (
        /* TABLE — horizontally scrollable wrapper, vertically scrollable body with sticky header */
        <div className="bg-white rounded-lg shadow-sm overflow-x-auto">
          <div className="max-h-[75vh] overflow-y-auto">
            <table
              className="w-full border-collapse text-xs"
              style={{ minWidth: "1600px" }}
            >
              {/* TABLE HEADER (sticky so it stays visible while scrolling vertically) */}
              <thead className="sticky top-0 z-10">
                <tr className="bg-gray-200">
                  <th className={`${thClass} min-w-[90px]`}>Invoice No.</th>
                  <th className={`${thClass} min-w-[90px]`}>Date</th>

                  <th className={`${thClass} min-w-[140px]`}>Customer</th>

                  <th className={`${thClass} min-w-[120px]`}>PAN No.</th>

                  <th className={`${thClass} min-w-[130px]`}>GSTIN</th>

                  <th className={`${thClass} min-w-[160px]`}>Address</th>

                  <th className={`${thClass} min-w-[120px]`}>
                    Place Of Supply
                  </th>

                  <th className={`${thClass} min-w-[80px]`}>State Code</th>

                  <th className={`${thClass} min-w-[140px]`}>Description</th>

                  <th className={`${thClass} min-w-[90px]`}>HSN</th>

                  <th className={`${thClass} min-w-[60px]`}>Q</th>

                  <th className={`${thClass} min-w-[60px]`}>K</th>

                  <th className={`${thClass} min-w-[90px]`}>Gross Wt</th>
                  <th className={`${thClass} min-w-[90px]`}>
                    Element Net Wt (Misslaneous)
                  </th>

                  <th className={`${thClass} min-w-[100px]`}>Gold (99.50)</th>

                  <th className={`${thClass} min-w-[90px]`}>Gold 18K</th>

                  <th className={`${thClass} min-w-[90px]`}>Gold 14K</th>
                  <th className={`${thClass} min-w-[90px]`}>Gold 10K</th>
                  <th className={`${thClass} min-w-[90px]`}>Gold 9K</th>

                  <th className={`${thClass} min-w-[100px]`}>
                    Lab Grown Diamonds
                  </th>

                  <th className={`${thClass} min-w-[110px]`}>
                    Natural Diamonds
                  </th>

                  <th className={`${thClass} min-w-[100px]`}>
                    Precious Gemstones
                  </th>

                  <th className={`${thClass} min-w-[110px]`}>
                    Semi-Precious Gemstones
                  </th>

                  <th className={`${thClass} min-w-[80px]`}>Pearl</th>

                  <th className={`${thClass} min-w-[110px]`}>Rate</th>

                  <th className={`${thClass} min-w-[110px]`}>Amount</th>
                </tr>
              </thead>

              {/* TABLE BODY */}
              <tbody>
                {sortedOrders.length === 0 ? (
                  <tr>
                    <td
                      colSpan={22}
                      className="border border-gray-300 text-center py-8 text-gray-500"
                    >
                      No completed orders found for{" "}
                      {formatFinancialYear(financialYear)}
                    </td>
                  </tr>
                ) : (
                  sortedOrders.map((order) => {
                    const invoice = order.invoice?.[0] || {};

                    return (
                      <tr key={order._id} className="hover:bg-gray-50">
                        <td className={`${tdClass} font-medium`}>
                          {order.invoice[0]?.invoiceNumber || "-"}
                        </td>
                        {/* DATE */}
                        <td className={`${tdClass} font-medium`}>
                          {formatDate(order.invoice[0]?.invoiceDate)}
                        </td>

                        {/* CUSTOMER */}
                        <td className={`${tdClass} font-medium`}>
                          {order.customer?.name || "-"}
                        </td>

                        <td className={`${tdClass} font-medium`}>
                          {order.customer?.panNumber || "-"}
                        </td>

                        <td className={`${tdClass} font-medium`}>
                          {order.invoice[0]?.customerGSTIN || "Unresgister"}
                        </td>

                        <td className={`${tdClass} font-medium`}>
                          {order.customer?.deliveryAddress || "-"}
                        </td>

                        <td className={`${tdClass} font-medium`}>
                          {order.invoice[0]?.customerState || "-"}
                        </td>

                        <td className={`${tdClass} font-medium`}>
                          {order.invoice[0]?.customerStateCode || "-"}
                        </td>

                        <td className={`${tdClass} font-medium`}>
                          {order.product?.description +
                            " ( " +
                            order.product?.productName +
                            " )" || "-"}
                        </td>

                        <td className={`${tdClass} font-medium`}>
                          {order.invoice[0]?.hsnCode || "-"}
                        </td>

                        <td className={`${tdClass} font-medium`}>
                          {order.invoice[0]?.quantity || "-"}
                        </td>

                        <td className={`${tdClass} font-medium`}>
                          {!order.misslaneous
                            ? order.product?.goldType || "-"
                            : /* whatever should show when misslaneous is true */ "-"}
                        </td>

                        {/* GROSS */}
                        <td className={tdClass}>{invoice.grossWeight}</td>

                        <td className={tdClass}>
                          {order.misslaneous
                            ? invoice?.element +
                                " (" +
                                invoice?.netGoldWt +
                                ") " || "-"
                            : "-"}
                        </td>

                        {/* GOLD PURE */}
                        <td className={tdClass}>
                          {!order.misslaneous
                            ? formatWeight(
                                invoice.goldWeight18K * (76 / 99.5) +
                                  invoice.goldWeight14K * (58.5 / 99.5) +
                                  invoice.goldWeight10K * (41.7 / 99.5) +
                                  invoice.goldWeight9K * (38 / 99.5),
                              )
                            : /* whatever should show when misslaneous is true */ "-"}
                        </td>

                        {/* GOLD 18K */}
                        <td className={tdClass}>
                          {!order.misslaneous
                            ? formatWeight(invoice.goldWeight18K)
                            : /* whatever should show when misslaneous is true */ "-"}
                        </td>

                        {/* GOLD 14K */}
                        <td className={tdClass}>
                          {!order.misslaneous
                            ? formatWeight(invoice.goldWeight14K)
                            : /* whatever should show when misslaneous is true */ "-"}
                        </td>
                        <td className={tdClass}>
                          {!order.misslaneous
                            ? formatWeight(invoice.goldWeight10K)
                            : /* whatever should show when misslaneous is true */ "-"}
                        </td>
                        <td className={tdClass}>
                          {!order.misslaneous
                            ? formatWeight(invoice.goldWeight9K)
                            : /* whatever should show when misslaneous is true */ "-"}
                        </td>

                        {/* LAB GROWN DIAMOND */}
                        <td className={tdClass}>
                          {formatWeight(invoice.labGrownDiamondWeight)}
                        </td>

                        {/* NATURAL DIAMOND */}
                        <td className={tdClass}>
                          {formatWeight(invoice.naturalDiamondWeight)}
                        </td>

                        {/* PRECIOUS STONE */}
                        <td className={tdClass}>
                          {formatWeight(invoice.preciousStoneWeight)}
                        </td>

                        {/* SEMI PRECIOUS STONE */}
                        <td className={tdClass}>
                          {formatWeight(invoice.semiPreciousStoneWeight)}
                        </td>

                        {/* PEARL */}
                        <td className={tdClass}>
                          {formatWeight(invoice.pearlWeight)}
                        </td>

                        {/* AMOUNT */}
                        <td className={`${tdClass} font-semibold`}>
                          {formatAmount(order.totalAmount)}
                        </td>

                        <td className={`${tdClass} font-semibold`}>
                          {formatAmount(order.totalAmount * 1.03)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>

              {/* TOTAL */}
              {sortedOrders.length > 0 && (
                <tfoot className="sticky bottom-0 z-10">
                  <tr className="font-bold bg-gray-200">
                    <td colSpan={3} className={tdClass}>
                      TOTAL
                    </td>

                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>

                    <td className={tdClass}>
                      {formatWeight(totals.grossWeight)}
                    </td>
                    <td className={tdClass}>-</td>

                    <td className={tdClass}>
                      {formatWeight(
                        totals.gold18K * (76 / 99.5) +
                          totals.gold14K * (58.5 / 99.5) +
                          totals.gold10K * (41.7 / 99.5) +
                          totals.gold9K * (38 / 99.5),
                      )}
                    </td>

                    <td className={tdClass}>{formatWeight(totals.gold18K)}</td>

                    <td className={tdClass}>{formatWeight(totals.gold14K)}</td>
                    <td className={tdClass}>{formatWeight(totals.gold10K)}</td>
                    <td className={tdClass}>{formatWeight(totals.gold9K)}</td>

                    <td className={tdClass}>
                      {formatWeight(totals.labGrownDiamond)}
                    </td>

                    <td className={tdClass}>
                      {formatWeight(totals.naturalDiamond)}
                    </td>

                    <td className={tdClass}>
                      {formatWeight(totals.preciousStone)}
                    </td>

                    <td className={tdClass}>
                      {formatWeight(totals.semiPreciousStone)}
                    </td>

                    <td className={tdClass}>{formatWeight(totals.pearl)}</td>

                    {/* AMOUNT TOTAL */}
                    <td className={tdClass}>{formatAmount(totals.amount)}</td>

                    <td className={tdClass}>
                      {formatAmount(totals.amount * 1.03)}
                    </td>
                  </tr>

                  <tr className="font-bold bg-gray-200">
                    <td colSpan={3} className={tdClass}>
                      CURRENT INVENTORY
                    </td>

                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>

                    <td className={tdClass}>-</td>

                    <td className={tdClass}>{getItemWeight("Gold 99.50")}</td>

                    <td className={tdClass}>-</td>

                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>

                    <td className={tdClass}>
                      {getItemWeight("Lab Grown Diamonds").toFixed(3)}
                    </td>

                    <td className={tdClass}>
                      {getItemWeight("Natural Diamonds").toFixed(3)}
                    </td>

                    <td className={tdClass}>
                      {getItemWeight("Precious Gemstones").toFixed(3)}
                    </td>

                    <td className={tdClass}>
                      {getItemWeight("Semi-Precious Gemstones").toFixed(3)}
                    </td>

                    <td className={tdClass}>
                      {getItemWeight("Pearl").toFixed(3)}
                    </td>

                    {/* AMOUNT TOTAL */}
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                  </tr>

                  <tr className="font-bold bg-gray-200">
                    <td colSpan={3} className={tdClass}>
                      INVENTORY LEFT
                    </td>

                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>

                    <td className={tdClass}>-</td>

                    <td className={tdClass}>
                      {(
                        getItemWeight("Gold 99.50") -
                        formatWeight(
                          totals.gold18K * (76 / 99.5) +
                            totals.gold14K * (58.5 / 99.5) +
                            totals.gold10K * (41.7 / 99.5) +
                            totals.gold9K * (38 / 99.5),
                        )
                      ).toFixed(3)}
                    </td>

                    <td className={tdClass}>-</td>

                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>

                    <td className={tdClass}>
                      {(
                        getItemWeight("Lab Grown Diamonds") -
                        formatWeight(totals.labGrownDiamond)
                      ).toFixed(3)}
                    </td>

                    <td className={tdClass}>
                      {(
                        getItemWeight("Natural Diamonds") -
                        formatWeight(totals.naturalDiamond)
                      ).toFixed(3)}
                    </td>

                    <td className={tdClass}>
                      {getItemWeight("Precious Gemstones") -
                        formatWeight(totals.preciousStone)}
                    </td>

                    <td className={tdClass}>
                      {getItemWeight("Semi-Precious Gemstones") -
                        formatWeight(totals.semiPreciousStone)}
                    </td>

                    <td className={tdClass}>
                      {getItemWeight("Pearl") - formatWeight(totals.pearl)}
                    </td>

                    {/* AMOUNT TOTAL */}
                    <td className={tdClass}>-</td>
                    <td className={tdClass}>-</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryDisplay;
