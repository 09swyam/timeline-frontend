import { useEffect, useState } from "react";

const KarigarSection = ({ order, setOrder, karigars }) => {
  const [selectedKarigar, setSelectedKarigar] = useState(null);

  useEffect(() => {
    if (!karigars?.length) return;

    const karigar = karigars.find(
      (k) => k.karigarId === order.assignedKarigar
    );

    setSelectedKarigar(karigar || null);
  }, [karigars, order.assignedKarigar]);

  const handleKarigarChange = (karigarId) => {
    const karigar = karigars.find(
      (k) => k.karigarId === karigarId
    );

    setSelectedKarigar(karigar);

    setOrder((prev) => ({
      ...prev,
      assignedKarigar: karigarId,
    }));
  };

  return (
    <div className="card bg-base-100 shadow-lg mb-6">

      <div className="card-body">

        <h2 className="card-title text-2xl mb-6">
          Assigned Karigar
        </h2>

        {/* Dropdown */}

        <div>

          <label className="label">
            <span className="label-text font-semibold">
              Select Karigar
            </span>
          </label>

          <select
            className="select select-bordered w-full"
            value={order.assignedKarigar || ""}
            onChange={(e) =>
              handleKarigarChange(e.target.value)
            }
          >
            <option value="">
              Select Karigar
            </option>

            {karigars.map((karigar) => (
              <option
                key={karigar.karigarId}
                value={karigar.karigarId}
              >
                {karigar.name}
              </option>
            ))}
          </select>

        </div>

        {/* Details Card */}

        {selectedKarigar && (

          <div className="border rounded-xl p-6 mt-6">

            <div className="flex justify-between items-center">

              <div>

                <h3 className="text-xl font-bold">
                  {selectedKarigar.name}
                </h3>

                <p className="text-sm opacity-70">
                  {selectedKarigar.karigarId}
                </p>

              </div>

              <div
                className={`badge badge-lg ${
                  selectedKarigar.isActive
                    ? "badge-success"
                    : "badge-error"
                }`}
              >
                {selectedKarigar.isActive
                  ? "Active"
                  : "Inactive"}
              </div>

            </div>

            <div className="divider"></div>

            <div className="grid md:grid-cols-2 gap-5">

              <div>

                <p className="text-sm opacity-70">
                  Phone
                </p>

                <p className="font-semibold">
                  {selectedKarigar.phone}
                </p>

              </div>

              <div>

                <p className="text-sm opacity-70">
                  Employee ID
                </p>

                <p className="font-semibold">
                  {selectedKarigar.karigarId}
                </p>

              </div>

              <div>

                <p className="text-sm opacity-70">
                  Role
                </p>

                <p className="font-semibold">
                  {selectedKarigar.role}
                </p>

              </div>

              <div>

                <p className="text-sm opacity-70">
                  Joined
                </p>

                <p className="font-semibold">
                  {new Date(
                    selectedKarigar.createdAt
                  ).toLocaleDateString()}
                </p>

              </div>

            </div>

          </div>

        )}

      </div>

    </div>
  );
};

export default KarigarSection;