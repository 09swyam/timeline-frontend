import { Outlet, useNavigate } from "react-router-dom";
import Header from "./Header";
import axios from "axios";
import { useDispatch, useSelector } from "react-redux";
import { addUser } from "../utils/userSlice";
import { useEffect } from "react";

const Body = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((store) => store.user);

  const fetchUser = async () => {
    if (user) return;
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/profile/view`,
        {
          withCredentials: true,
        }
      );
      dispatch(addUser(res.data)); 
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/");
      } else {
        console.error(err);
      }
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  return (
    <div>
      <Header />
      <Outlet />
    </div>
  );
};

export default Body;