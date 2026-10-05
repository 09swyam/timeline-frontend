// utils/useHsnList.js
import axios from "axios";
import { useEffect, useState } from "react";

// includeInactive=false -> dropdowns (active only)
// includeInactive=true  -> invoice (so old invoices still resolve GST)
export const useHsnList = (includeInactive = false) => {
  const [hsnList, setHsnList] = useState([]);
  useEffect(() => {
    axios
      .get(
        `${import.meta.env.VITE_API_URL}/hsn${includeInactive ? "?all=true" : ""}`,
        { withCredentials: true },
      )
      .then((res) => setHsnList(res.data.hsnCodes))
      .catch((err) => console.log(err));
  }, [includeInactive]);
  return hsnList;
};

// case-insensitive lookups
export const findHsnByName = (list, name) =>
  list.find((h) => h.name.toUpperCase() === (name || "").trim().toUpperCase());
export const findHsnByCode = (list, code) =>
  list.find((h) => h.code === String(code || "").trim());