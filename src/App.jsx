import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Provider } from "react-redux";
import appStore from "./utils/appStore";
import Login from "./components/Login";
import Body from "./components/Body";
import Dashboard from "./components/Dashboard";
import Profile from "./components/Profile";
import ChangePassword from "./components/ChangePassword";
import Karigar from "./components/Karigar";
import KarigarProfile from "./components/KarigarProfile";
import AddKarigar from "./components/AddKarigar";
import Orders from "./components/Orders";
import AddOrder from "./components/AddOrder";
import OrderProfile from "./components/OrderProfile";
import Invoice from "./components/Invoice";
import Inventory from "./components/Inventory";
import AddInventory from "./components/AddInventory";
import InventoryProfile from "./components/InventoryProfile";
import InventoryDisplay from "./components/InventoryDisplay";
import AddMisslaneousOrder from "./components/AddMisslaneousOrder";
import MisslaneousInvoice from "./components/MisslaneousInvoice";
import LabourBill from "./components/LabourBill";
import MaterialIssueChallan from "./components/MaterialIssueChallan";
import KarigarChitthi from "./components/KarigarChitthi";
import CustomerStats from "./components/CustomerStats";
import KarigarStats from "./components/KarigarStats";
import LabourBillAndMemo from "./components/Labourbillandmemo";
import HsnManager from "./components/HsnManager";
import AddUser from "./components/AddUser";

function App() {
  return (
    <Provider store={appStore}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route element={<Body />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/password" element={<ChangePassword />} />
            <Route path="/karigar" element={<Karigar />} />
            <Route path="/karigar/:karigarId" element={<KarigarProfile />} />
            <Route path="/karigar/add" element={<AddKarigar />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/orders/add" element={<AddOrder />} />
            <Route path="/orders/:orderId" element={<OrderProfile />} />
            <Route path="/invoice/:orderId" element={<Invoice />} />
            <Route
              path="/invoiceMisslaneous/:orderId"
              element={<MisslaneousInvoice />}
            />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/inventory/add" element={<AddInventory />} />
            <Route
              path="/inventory/:inventoryId"
              element={<InventoryProfile />}
            />
            <Route path="/inventory-display" element={<InventoryDisplay />} />
            <Route
              path="/orders/add/misslaneous"
              element={<AddMisslaneousOrder />}
            />
            <Route path="/labourBill/:orderId" element={<LabourBill />} />
            <Route
              path="/materialIssue/:orderId"
              element={<MaterialIssueChallan />}
            />
            <Route path="/karigarChitthi/:orderId" element={<KarigarChitthi />} />
            <Route path="/customer-stats" element={<CustomerStats />} />
            <Route path="/karigar-stats" element={<KarigarStats />} />
            <Route path="/labourBillAndMemo/:orderId" element={<LabourBillAndMemo />} />
            <Route path="/hsn" element={<HsnManager />} />
            <Route path="/add-user" element={<AddUser />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </Provider>
  );
}

export default App;
