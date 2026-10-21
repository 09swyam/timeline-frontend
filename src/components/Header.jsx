import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import { removeUser } from "../utils/userSlice";
import NotificationBar from "./NotificationBar";
import nhyamahLogo from "../utils/nyamah-logo.png";

const Header = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((store) => store.user);
  const role = user?.role;

  const handleLogout = async () => {
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/logout`,
        {},
        { withCredentials: true },
      );
      dispatch(removeUser());
      navigate("/");
    } catch (err) {
      console.log(err.response);
    }
  };

  const closeDrawer = () => {
    document.getElementById("my-drawer").checked = false;
  };

  const closeDropdown = () => {
    document.activeElement?.blur();
  };

  return (
    <div className="navbar bg-base-100 shadow-md h-16 md:h-20 px-3 md:px-6">
      {/* Drawer */}
      <div className="flex-none">
        <div className="drawer">
          <input id="my-drawer" type="checkbox" className="drawer-toggle" />

          <div className="drawer-content">
            <label
              htmlFor="my-drawer"
              className="btn btn-circle btn-ghost drawer-button"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 md:h-6 md:w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </label>
          </div>

          <div className="drawer-side z-50">
            <label htmlFor="my-drawer" className="drawer-overlay"></label>

            <ul className="menu bg-base-100 min-h-full w-64 md:w-72 p-4 border-r border-base-300 shadow-xl">
              <li>
                <Link
                  to="/dashboard"
                  onClick={closeDrawer}
                  className="justify-between"
                >
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/orders" onClick={closeDrawer}>
                  Orders
                </Link>
              </li>
              <li>
                <Link to="/karigar" onClick={closeDrawer}>
                  Karigars
                </Link>
              </li>
              <li>
                <Link to="/hsn" onClick={closeDrawer}>
                  HSN Manager
                </Link>
              </li>
              <li>
                <Link to="/inventory" onClick={closeDrawer}>
                  Inventory
                </Link>
              </li>
              <li>
                <Link to="/inventory-display" onClick={closeDrawer}>
                  Database
                </Link>
              </li>
              <li>
                <Link to="/customer-stats" onClick={closeDrawer}>
                  Customer Stats
                </Link>
              </li>
              <li>
                <Link to="/karigar-stats" onClick={closeDrawer}>
                  Karigar Stats
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Logo */}
      <div className="flex-1 flex justify-center">
        <h1
          className="cursor-pointer text-xl md:text-3xl font-bold tracking-wide text-center"
          onClick={() => navigate("/dashboard")}
        >
          Nyamah Dashboard
        </h1>
      </div>

      {/* Notifications + Avatar */}
      <div className="flex-none flex items-center gap-2">
        <NotificationBar />
        <div className="dropdown dropdown-end">
          <div
            tabIndex={0}
            role="button"
            className="btn btn-ghost btn-circle avatar"
          >
            <div className="w-12 md:w-12 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2">
              <img src={nhyamahLogo} alt="Profile" />
            </div>
          </div>

          <ul
            tabIndex={0}
            className="menu menu-sm dropdown-content mt-3 w-52 rounded-box bg-base-100 p-2 shadow-xl border border-base-300 z-[999]"
          >
            <li>
              <Link to="/profile" onClick={closeDropdown}>
                PROFILE
              </Link>
            </li>
            {role === "Admin" && (
              <li>
                <Link to="/add-user" onClick={closeDropdown}>
                  ADD USER
                </Link>
              </li>
            )}
            <li>
              <Link to="/password" onClick={closeDropdown}>
                CHANGE PASSWORD
              </Link>
            </li>
            <li>
              <a onClick={handleLogout}>LOGOUT</a>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Header;